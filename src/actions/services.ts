'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { services } from '@/db/schema'
import { serviceSchema } from '@/lib/validations'
import type { ActionResult, Service } from '@/types'

async function requireAuth() {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')
  return userId
}

export async function createService(
  input: unknown
): Promise<ActionResult<Service>> {
  await requireAuth()

  const parsed = serviceSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }
  }

  const { name, description, durationMinutes, color } = parsed.data
  const db = getDb()

  const [created] = await db
    .insert(services)
    .values({
      name,
      description: description || null,
      durationMinutes,
      color: color || '#3b82f6',
    })
    .returning()

  revalidatePath('/dashboard/services')

  return { success: true, data: created }
}

export async function updateService(
  id: string,
  input: unknown
): Promise<ActionResult<Service>> {
  await requireAuth()

  const parsed = serviceSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }
  }

  const { name, description, durationMinutes, color } = parsed.data
  const db = getDb()

  const [updated] = await db
    .update(services)
    .set({
      name,
      description: description || null,
      durationMinutes,
      color: color || '#3b82f6',
      updatedAt: new Date(),
    })
    .where(eq(services.id, id))
    .returning()

  if (!updated) return { success: false, error: 'Service not found.' }

  revalidatePath('/dashboard/services')

  return { success: true, data: updated }
}

export async function toggleService(
  id: string,
  isActive: boolean
): Promise<ActionResult> {
  await requireAuth()

  const db = getDb()

  await db
    .update(services)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(services.id, id))

  revalidatePath('/dashboard/services')

  return { success: true, data: undefined }
}
