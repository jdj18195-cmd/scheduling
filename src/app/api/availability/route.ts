import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { and, gte, lte, eq } from 'drizzle-orm'
import { getDb } from '@/db'
import { appointments, businessHours, blockedTimes, services } from '@/db/schema'
import { getAvailableSlots } from '@/lib/availability'
import { startOfDay, endOfDay } from 'date-fns'

export async function GET(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = req.nextUrl
  const dateStr = searchParams.get('date')
  const serviceId = searchParams.get('serviceId')

  if (!dateStr || !serviceId) {
    return NextResponse.json({ error: 'date and serviceId are required' }, { status: 400 })
  }

  const date = new Date(dateStr)
  if (isNaN(date.getTime())) {
    return NextResponse.json({ error: 'Invalid date' }, { status: 400 })
  }

  const db = getDb()

  const [service, allBusinessHours, dayAppointments, dayBlockedTimes] =
    await Promise.all([
      db.query.services.findFirst({ where: eq(services.id, serviceId) }),
      db.query.businessHours.findMany(),
      db.query.appointments.findMany({
        where: and(
          gte(appointments.startAt, startOfDay(date)),
          lte(appointments.endAt, endOfDay(date))
        ),
      }),
      db.query.blockedTimes.findMany({
        where: and(
          gte(blockedTimes.startAt, startOfDay(date)),
          lte(blockedTimes.endAt, endOfDay(date))
        ),
      }),
    ])

  if (!service) {
    return NextResponse.json({ error: 'Service not found' }, { status: 404 })
  }

  const slots = getAvailableSlots(
    date,
    service.durationMinutes,
    allBusinessHours,
    dayBlockedTimes,
    dayAppointments
  )

  return NextResponse.json(slots)
}
