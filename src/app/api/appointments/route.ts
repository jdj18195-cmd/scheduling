import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { and, gte, lte, not, inArray } from 'drizzle-orm'
import { getDb } from '@/db'
import { appointments } from '@/db/schema'
import { toCalendarEvents } from '@/lib/calendar-adapters'

export async function GET(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = req.nextUrl
  const from = searchParams.get('from')
  const to = searchParams.get('to')

  if (!from || !to) {
    return NextResponse.json({ error: 'from and to are required' }, { status: 400 })
  }

  const db = getDb()

  const rows = await db.query.appointments.findMany({
    where: and(
      gte(appointments.startAt, new Date(from)),
      lte(appointments.endAt, new Date(to)),
      not(inArray(appointments.status, ['cancelled']))
    ),
    with: {
      client: true,
      service: true,
    },
    orderBy: (a, { asc }) => [asc(a.startAt)],
  })

  return NextResponse.json(toCalendarEvents(rows))
}
