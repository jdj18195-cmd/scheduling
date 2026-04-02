import { z } from 'zod'

export const clientSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().max(30).optional().or(z.literal('')),
  notes: z.string().max(2000).optional().or(z.literal('')),
})

export const serviceSchema = z.object({
  name: z.string().min(1, 'Name is required').max(150),
  description: z.string().max(500).optional().or(z.literal('')),
  durationMinutes: z
    .number()
    .int()
    .min(5, 'Minimum 5 minutes')
    .max(480, 'Maximum 8 hours'),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Must be a valid hex color')
    .optional()
    .or(z.literal('')),
})

export const appointmentSchema = z.object({
  clientId: z.string().uuid('Invalid client'),
  serviceId: z.string().uuid('Invalid service'),
  startAt: z.string().datetime({ message: 'Invalid date/time' }),
  notes: z.string().max(2000).optional().or(z.literal('')),
})

export const businessHoursSchema = z.object({
  hours: z.array(
    z.object({
      dayOfWeek: z.enum([
        'monday',
        'tuesday',
        'wednesday',
        'thursday',
        'friday',
        'saturday',
        'sunday',
      ]),
      isOpen: z.boolean(),
      openTime: z
        .string()
        .regex(/^\d{2}:\d{2}$/, 'Must be HH:MM')
        .optional()
        .or(z.literal('')),
      closeTime: z
        .string()
        .regex(/^\d{2}:\d{2}$/, 'Must be HH:MM')
        .optional()
        .or(z.literal('')),
    })
  ),
})

export const blockedTimeSchema = z.object({
  startAt: z.string().datetime({ message: 'Invalid start date/time' }),
  endAt: z.string().datetime({ message: 'Invalid end date/time' }),
  reason: z.string().max(255).optional().or(z.literal('')),
  allDay: z.boolean().optional(),
})

export type ClientInput = z.infer<typeof clientSchema>
export type ServiceInput = z.infer<typeof serviceSchema>
export type AppointmentInput = z.infer<typeof appointmentSchema>
export type BusinessHoursInput = z.infer<typeof businessHoursSchema>
export type BlockedTimeInput = z.infer<typeof blockedTimeSchema>
