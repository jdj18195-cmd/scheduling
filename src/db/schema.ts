import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  time,
  index,
  uniqueIndex,
  check,
} from 'drizzle-orm/pg-core'
import { sql, relations } from 'drizzle-orm'

// ─── Enums ────────────────────────────────────────────────────────────────────

export const appointmentStatusEnum = pgEnum('appointment_status', [
  'pending',
  'confirmed',
  'cancelled',
  'completed',
  'no_show',
])

export const dayOfWeekEnum = pgEnum('day_of_week', [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
])

// ─── clients ──────────────────────────────────────────────────────────────────

export const clients = pgTable(
  'clients',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    firstName: varchar('first_name', { length: 100 }).notNull(),
    lastName: varchar('last_name', { length: 100 }).notNull(),
    email: varchar('email', { length: 255 }),
    phone: varchar('phone', { length: 30 }),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('clients_email_unique').on(t.email),
    index('clients_name_idx').on(t.lastName, t.firstName),
  ]
)

// ─── services ─────────────────────────────────────────────────────────────────

export const services = pgTable(
  'services',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 150 }).notNull(),
    description: text('description'),
    durationMinutes: integer('duration_minutes').notNull(),
    color: varchar('color', { length: 7 }).default('#3b82f6'),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [index('services_active_idx').on(t.isActive)]
)

// ─── business_hours ───────────────────────────────────────────────────────────

export const businessHours = pgTable(
  'business_hours',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    dayOfWeek: dayOfWeekEnum('day_of_week').notNull(),
    openTime: time('open_time').notNull(),
    closeTime: time('close_time').notNull(),
    isOpen: boolean('is_open').default(true).notNull(),
  },
  (t) => [
    uniqueIndex('business_hours_day_unique').on(t.dayOfWeek),
    check('bh_open_before_close', sql`${t.openTime} < ${t.closeTime}`),
  ]
)

// ─── blocked_times ────────────────────────────────────────────────────────────

export const blockedTimes = pgTable(
  'blocked_times',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    startAt: timestamp('start_at', { withTimezone: true }).notNull(),
    endAt: timestamp('end_at', { withTimezone: true }).notNull(),
    reason: varchar('reason', { length: 255 }),
    allDay: boolean('all_day').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    index('blocked_times_range_idx').on(t.startAt, t.endAt),
    check('bt_start_before_end', sql`${t.startAt} < ${t.endAt}`),
  ]
)

// ─── appointments ─────────────────────────────────────────────────────────────

export const appointments = pgTable(
  'appointments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: uuid('client_id')
      .references(() => clients.id, { onDelete: 'restrict' })
      .notNull(),
    serviceId: uuid('service_id')
      .references(() => services.id, { onDelete: 'restrict' })
      .notNull(),
    // Phase 2: will add FK to staff table via migration
    staffId: uuid('staff_id'),
    startAt: timestamp('start_at', { withTimezone: true }).notNull(),
    endAt: timestamp('end_at', { withTimezone: true }).notNull(),
    status: appointmentStatusEnum('status').default('confirmed').notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    index('appointments_start_at_idx').on(t.startAt),
    index('appointments_end_at_idx').on(t.endAt),
    index('appointments_range_idx').on(t.startAt, t.endAt),
    index('appointments_client_idx').on(t.clientId),
    index('appointments_service_idx').on(t.serviceId),
    index('appointments_staff_idx').on(t.staffId),
    check('appt_start_before_end', sql`${t.startAt} < ${t.endAt}`),
  ]
)

// ─── Phase 2: staff tables (scaffold only) ────────────────────────────────────

export const staff = pgTable(
  'staff',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    firstName: varchar('first_name', { length: 100 }).notNull(),
    lastName: varchar('last_name', { length: 100 }).notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    phone: varchar('phone', { length: 30 }),
    color: varchar('color', { length: 7 }).default('#8b5cf6'),
    isActive: boolean('is_active').default(true).notNull(),
    clerkUserId: varchar('clerk_user_id', { length: 255 }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('staff_email_unique').on(t.email)]
)

export const staffAvailability = pgTable(
  'staff_availability',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    staffId: uuid('staff_id')
      .references(() => staff.id, { onDelete: 'cascade' })
      .notNull(),
    dayOfWeek: dayOfWeekEnum('day_of_week').notNull(),
    startTime: time('start_time').notNull(),
    endTime: time('end_time').notNull(),
    isAvailable: boolean('is_available').default(true).notNull(),
  },
  (t) => [
    uniqueIndex('staff_avail_unique').on(t.staffId, t.dayOfWeek),
    check('sa_start_before_end', sql`${t.startTime} < ${t.endTime}`),
  ]
)

// ─── Relations ────────────────────────────────────────────────────────────────

export const appointmentsRelations = relations(appointments, ({ one }) => ({
  client: one(clients, {
    fields: [appointments.clientId],
    references: [clients.id],
  }),
  service: one(services, {
    fields: [appointments.serviceId],
    references: [services.id],
  }),
}))

export const clientsRelations = relations(clients, ({ many }) => ({
  appointments: many(appointments),
}))

export const servicesRelations = relations(services, ({ many }) => ({
  appointments: many(appointments),
}))

export const staffAvailabilityRelations = relations(staffAvailability, ({ one }) => ({
  staff: one(staff, {
    fields: [staffAvailability.staffId],
    references: [staff.id],
  }),
}))

// ─── Inferred types ───────────────────────────────────────────────────────────

export type Client = typeof clients.$inferSelect
export type NewClient = typeof clients.$inferInsert

export type Service = typeof services.$inferSelect
export type NewService = typeof services.$inferInsert

export type BusinessHours = typeof businessHours.$inferSelect
export type NewBusinessHours = typeof businessHours.$inferInsert

export type BlockedTime = typeof blockedTimes.$inferSelect
export type NewBlockedTime = typeof blockedTimes.$inferInsert

export type Appointment = typeof appointments.$inferSelect
export type NewAppointment = typeof appointments.$inferInsert

export type AppointmentStatus = typeof appointmentStatusEnum.enumValues[number]
export type DayOfWeek = typeof dayOfWeekEnum.enumValues[number]
