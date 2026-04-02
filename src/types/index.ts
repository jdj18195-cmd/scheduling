import type { Client, Service, Appointment, BusinessHours, BlockedTime } from '@/db/schema'

export type AppointmentWithRelations = Appointment & {
  client: Client
  service: Service
}

export type CalendarEvent = {
  id: string
  title: string
  start: Date
  end: Date
  resource: AppointmentWithRelations
  color: string
}

export type TimeSlot = {
  time: string      // "09:00"
  label: string     // "9:00 AM"
  available: boolean
}

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string }

export type { Client, Service, Appointment, BusinessHours, BlockedTime }
