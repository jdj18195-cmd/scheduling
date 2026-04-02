'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { and, lt, gt, not, inArray, eq, ne } from 'drizzle-orm'
import { getDb } from '@/db'
import { appointments, services, blockedTimes } from '@/db/schema'
import { appointmentSchema } from '@/lib/validations'
import type { ActionResult } from '@/types'

async function requireAuth() {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')
  return userId
}

export async function createAppointment(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  await requireAuth()

  const parsed = appointmentSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }
  }

  const { clientId, serviceId, startAt: startAtStr, notes } = parsed.data
  const db = getDb()

  // Fetch service to compute endAt server-side — never trust client-provided endAt
  const service = await db.query.services.findFirst({
    where: eq(services.id, serviceId),
  })
  if (!service) return { success: false, error: 'Service not found.' }

  const startAt = new Date(startAtStr)
  const endAt = new Date(startAt.getTime() + service.durationMinutes * 60_000)

  const conflictError = await checkForConflicts(db, startAt, endAt)
  if (conflictError) return { success: false, error: conflictError }

  const [created] = await db
    .insert(appointments)
    .values({
      clientId,
      serviceId,
      startAt,
      endAt,
      notes: notes || null,
      status: 'confirmed',
    })
    .returning({ id: appointments.id })

  revalidatePath('/dashboard/calendar')
  revalidatePath('/dashboard/appointments')

  return { success: true, data: { id: created.id } }
}

export async function updateAppointment(
  id: string,
  input: unknown
): Promise<ActionResult> {
  await requireAuth()

  const parsed = appointmentSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }
  }

  const { clientId, serviceId, startAt: startAtStr, notes } = parsed.data
  const db = getDb()

  const existing = await db.query.appointments.findFirst({
    where: eq(appointments.id, id),
  })
  if (!existing) return { success: false, error: 'Appointment not found.' }

  const service = await db.query.services.findFirst({
    where: eq(services.id, serviceId),
  })
  if (!service) return { success: false, error: 'Service not found.' }

  const startAt = new Date(startAtStr)
  const endAt = new Date(startAt.getTime() + service.durationMinutes * 60_000)

  // Check conflicts excluding this appointment itself
  const conflictError = await checkForConflicts(db, startAt, endAt, id)
  if (conflictError) return { success: false, error: conflictError }

  await db
    .update(appointments)
    .set({
      clientId,
      serviceId,
      startAt,
      endAt,
      notes: notes || null,
      updatedAt: new Date(),
    })
    .where(eq(appointments.id, id))

  revalidatePath('/dashboard/calendar')
  revalidatePath('/dashboard/appointments')
  revalidatePath(`/dashboard/appointments/${id}`)

  return { success: true, data: undefined }
}

export async function cancelAppointment(id: string): Promise<ActionResult> {
  await requireAuth()

  const db = getDb()

  const existing = await db.query.appointments.findFirst({
    where: eq(appointments.id, id),
  })
  if (!existing) return { success: false, error: 'Appointment not found.' }

  await db
    .update(appointments)
    .set({ status: 'cancelled', updatedAt: new Date() })
    .where(eq(appointments.id, id))

  revalidatePath('/dashboard/calendar')
  revalidatePath('/dashboard/appointments')
  revalidatePath(`/dashboard/appointments/${id}`)

  return { success: true, data: undefined }
}

// ─── Double-booking prevention ────────────────────────────────────────────────

async function checkForConflicts(
  db: ReturnType<typeof getDb>,
  startAt: Date,
  endAt: Date,
  excludeId?: string
): Promise<string | null> {
  // Check against existing active appointments
  // Overlap: existing.startAt < newEndAt AND existing.endAt > newStartAt
  const baseConditions = and(
    lt(appointments.startAt, endAt),
    gt(appointments.endAt, startAt),
    not(inArray(appointments.status, ['cancelled']))
  )

  const conflictQuery = excludeId
    ? and(baseConditions, ne(appointments.id, excludeId))
    : baseConditions

  const overlapping = await db
    .select({ id: appointments.id })
    .from(appointments)
    .where(conflictQuery)

  if (overlapping.length > 0) {
    return 'This time slot is already booked.'
  }

  // Check against blocked times
  const blocked = await db
    .select({ id: blockedTimes.id })
    .from(blockedTimes)
    .where(
      and(
        lt(blockedTimes.startAt, endAt),
        gt(blockedTimes.endAt, startAt)
      )
    )

  if (blocked.length > 0) {
    return 'This time falls within a blocked period (holiday or closure).'
  }

  return null
}
