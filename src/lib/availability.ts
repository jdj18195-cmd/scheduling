import type { BusinessHours, BlockedTime, Appointment } from '@/db/schema'

const DAY_NAMES = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const

/**
 * Convert a JS Date's day-of-week index to our DayOfWeek enum value.
 */
export function getDayOfWeek(date: Date): string {
  return DAY_NAMES[date.getDay()]
}

/**
 * Parse a TIME string like "09:00" or "09:00:00" into hours and minutes.
 */
function parseTime(timeStr: string): { hours: number; minutes: number } {
  const [h, m] = timeStr.split(':').map(Number)
  return { hours: h, minutes: m }
}

/**
 * Build a Date object for a given date + time string (e.g. "09:00").
 */
function buildDateTime(date: Date, timeStr: string): Date {
  const { hours, minutes } = parseTime(timeStr)
  const result = new Date(date)
  result.setHours(hours, minutes, 0, 0)
  return result
}

/**
 * Check whether a proposed [startAt, endAt) range overlaps with any existing
 * appointment (excluding cancelled ones and optionally the appointment being edited).
 */
export function hasOverlap(
  startAt: Date,
  endAt: Date,
  existing: Appointment[],
  excludeId?: string
): boolean {
  return existing.some((appt) => {
    if (appt.status === 'cancelled') return false
    if (excludeId && appt.id === excludeId) return false
    const s = new Date(appt.startAt)
    const e = new Date(appt.endAt)
    // Overlap: start < existingEnd AND end > existingStart
    return startAt < e && endAt > s
  })
}

/**
 * Check whether a proposed range overlaps with any blocked time.
 */
export function isBlocked(
  startAt: Date,
  endAt: Date,
  blockedTimes: BlockedTime[]
): boolean {
  return blockedTimes.some((bt) => {
    const s = new Date(bt.startAt)
    const e = new Date(bt.endAt)
    return startAt < e && endAt > s
  })
}

/**
 * Check if a given date falls within business hours and is not blocked.
 * Returns an error string if unavailable, or null if available.
 */
export function checkAvailability(
  startAt: Date,
  endAt: Date,
  businessHoursList: BusinessHours[],
  blockedTimesList: BlockedTime[],
  existingAppointments: Appointment[],
  excludeId?: string
): string | null {
  const dayName = getDayOfWeek(startAt)
  const bh = businessHoursList.find((h) => h.dayOfWeek === dayName)

  if (!bh || !bh.isOpen) {
    return 'Business is closed on this day.'
  }

  const openTime = buildDateTime(startAt, bh.openTime)
  const closeTime = buildDateTime(startAt, bh.closeTime)

  if (startAt < openTime || endAt > closeTime) {
    return `Outside business hours (${formatTime(bh.openTime)} – ${formatTime(bh.closeTime)}).`
  }

  if (isBlocked(startAt, endAt, blockedTimesList)) {
    return 'This time is blocked (holiday or closure).'
  }

  if (hasOverlap(startAt, endAt, existingAppointments, excludeId)) {
    return 'This time slot is already booked.'
  }

  return null
}

/**
 * Generate available time slots for a given date, service duration,
 * business hours, blocked times, and existing appointments.
 *
 * Returns slots at every `intervalMinutes` increment within business hours
 * that don't conflict with existing appointments or blocked times.
 */
export function getAvailableSlots(
  date: Date,
  durationMinutes: number,
  businessHoursList: BusinessHours[],
  blockedTimesList: BlockedTime[],
  existingAppointments: Appointment[],
  intervalMinutes = 15
): Array<{ time: string; label: string; available: boolean }> {
  const dayName = getDayOfWeek(date)
  const bh = businessHoursList.find((h) => h.dayOfWeek === dayName)

  if (!bh || !bh.isOpen) return []

  const openTime = buildDateTime(date, bh.openTime)
  const closeTime = buildDateTime(date, bh.closeTime)
  const slots: Array<{ time: string; label: string; available: boolean }> = []

  let current = new Date(openTime)

  while (current < closeTime) {
    const slotEnd = new Date(current.getTime() + durationMinutes * 60_000)
    if (slotEnd > closeTime) break

    const available =
      !isBlocked(current, slotEnd, blockedTimesList) &&
      !hasOverlap(current, slotEnd, existingAppointments)

    slots.push({
      time: formatTime24(current),
      label: formatTimeAmPm(current),
      available,
    })

    current = new Date(current.getTime() + intervalMinutes * 60_000)
  }

  return slots
}

// ─── Formatting helpers ───────────────────────────────────────────────────────

function formatTime(timeStr: string): string {
  const { hours, minutes } = parseTime(timeStr)
  const d = new Date(2000, 0, 1, hours, minutes)
  return formatTimeAmPm(d)
}

function formatTime24(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function formatTimeAmPm(date: Date): string {
  const h = date.getHours()
  const m = date.getMinutes()
  const ampm = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 || 12
  return `${hour}:${String(m).padStart(2, '0')} ${ampm}`
}
