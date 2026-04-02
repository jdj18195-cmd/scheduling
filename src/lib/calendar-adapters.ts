import type { AppointmentWithRelations, CalendarEvent } from '@/types'

export function toCalendarEvent(appt: AppointmentWithRelations): CalendarEvent {
  return {
    id: appt.id,
    title: `${appt.client.firstName} ${appt.client.lastName} — ${appt.service.name}`,
    start: new Date(appt.startAt),
    end: new Date(appt.endAt),
    resource: appt,
    color: appt.service.color ?? '#3b82f6',
  }
}

export function toCalendarEvents(
  appointments: AppointmentWithRelations[]
): CalendarEvent[] {
  return appointments
    .filter((a) => a.status !== 'cancelled')
    .map(toCalendarEvent)
}
