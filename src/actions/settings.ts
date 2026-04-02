'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { businessHours, blockedTimes } from '@/db/schema'
import { blockedTimeSchema } from '@/lib/validations'
import type { ActionResult } from '@/types'

async function requireAuth() {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')
  return userId
}

type DayHoursInput = {
  dayOfWeek:
    | 'monday'
    | 'tuesday'
    | 'wednesday'
    | 'thursday'
    | 'friday'
    | 'saturday'
    | 'sunday'
  isOpen: boolean
  openTime: string
  closeTime: string
}

export async function saveBusinessHours(
  hours: DayHoursInput[]
): Promise<ActionResult> {
  await requireAuth()

  const db = getDb()

  for (const h of hours) {
    const existing = await db.query.businessHours.findFirst({
      where: eq(businessHours.dayOfWeek, h.dayOfWeek),
    })

    if (existing) {
      await db
        .update(businessHours)
        .set({
          isOpen: h.isOpen,
          openTime: h.openTime || '09:00',
          closeTime: h.closeTime || '17:00',
        })
        .where(eq(businessHours.id, existing.id))
    } else {
      await db.insert(businessHours).values({
        dayOfWeek: h.dayOfWeek,
        isOpen: h.isOpen,
        openTime: h.openTime || '09:00',
        closeTime: h.closeTime || '17:00',
      })
    }
  }

  revalidatePath('/dashboard/settings')
  revalidatePath('/dashboard/calendar')

  return { success: true, data: undefined }
}

export async function addBlockedTime(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  await requireAuth()

  const parsed = blockedTimeSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }
  }

  const { startAt, endAt, reason, allDay } = parsed.data
  const db = getDb()

  const startDate = new Date(startAt)
  const endDate = new Date(endAt)

  if (endDate <= startDate) {
    return { success: false, error: 'End time must be after start time.' }
  }

  const [created] = await db
    .insert(blockedTimes)
    .values({
      startAt: startDate,
      endAt: endDate,
      reason: reason || null,
      allDay: allDay ?? false,
    })
    .returning({ id: blockedTimes.id })

  revalidatePath('/dashboard/settings')
  revalidatePath('/dashboard/calendar')

  return { success: true, data: { id: created.id } }
}

export async function removeBlockedTime(id: string): Promise<ActionResult> {
  await requireAuth()

  const db = getDb()

  await db.delete(blockedTimes).where(eq(blockedTimes.id, id))

  revalidatePath('/dashboard/settings')
  revalidatePath('/dashboard/calendar')

  return { success: true, data: undefined }
}
