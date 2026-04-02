'use server'

import { revalidatePath } from 'next/cache'
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { clients } from '@/db/schema'
import { clientSchema } from '@/lib/validations'
import type { ActionResult, Client } from '@/types'

async function requireAuth() {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')
  return userId
}

export async function createClient(
  input: unknown
): Promise<ActionResult<Client>> {
  await requireAuth()

  const parsed = clientSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }
  }

  const { firstName, lastName, email, phone, notes } = parsed.data
  const db = getDb()

  const [created] = await db
    .insert(clients)
    .values({
      firstName,
      lastName,
      email: email || null,
      phone: phone || null,
      notes: notes || null,
    })
    .returning()

  revalidatePath('/dashboard/clients')

  return { success: true, data: created }
}

export async function updateClient(
  id: string,
  input: unknown
): Promise<ActionResult<Client>> {
  await requireAuth()

  const parsed = clientSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }
  }

  const { firstName, lastName, email, phone, notes } = parsed.data
  const db = getDb()

  const [updated] = await db
    .update(clients)
    .set({
      firstName,
      lastName,
      email: email || null,
      phone: phone || null,
      notes: notes || null,
      updatedAt: new Date(),
    })
    .where(eq(clients.id, id))
    .returning()

  if (!updated) return { success: false, error: 'Client not found.' }

  revalidatePath('/dashboard/clients')
  revalidatePath(`/dashboard/clients/${id}`)

  return { success: true, data: updated }
}
