import { getDb } from '@/db'
import { services, clients } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { CalendarView } from '@/components/calendar/CalendarView'

export default async function CalendarPage() {
  const db = getDb()
  const [allClients, activeServices] = await Promise.all([
    db.query.clients.findMany({
      orderBy: (c, { asc }) => [asc(c.lastName), asc(c.firstName)],
    }),
    db.query.services.findMany({
      where: eq(services.isActive, true),
      orderBy: (s, { asc }) => [asc(s.name)],
    }),
  ])

  return (
    <div className="h-[calc(100vh-8rem)]">
      <CalendarView clients={allClients} services={activeServices} />
    </div>
  )
}
