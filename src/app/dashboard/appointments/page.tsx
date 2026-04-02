import Link from 'next/link'
import { desc, not, inArray } from 'drizzle-orm'
import { getDb } from '@/db'
import { appointments } from '@/db/schema'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { NewAppointmentDialog } from './NewAppointmentDialog'
import { formatDateTime, formatDuration } from '@/lib/utils'

export default async function AppointmentsPage() {
  const db = getDb()

  const [allAppointments, allClients, activeServices] = await Promise.all([
    db.query.appointments.findMany({
      with: { client: true, service: true },
      orderBy: (a, { desc: d }) => [d(a.startAt)],
    }),
    db.query.clients.findMany({
      orderBy: (c, { asc }) => [asc(c.lastName), asc(c.firstName)],
    }),
    db.query.services.findMany({
      orderBy: (s, { asc }) => [asc(s.name)],
    }),
  ])

  const statusColors: Record<string, string> = {
    confirmed: 'bg-green-500/20 text-green-400 border-green-500/30',
    pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    cancelled: 'bg-red-500/20 text-red-400 border-red-500/30',
    completed: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    no_show: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30',
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Appointments</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {allAppointments.filter((a) => a.status !== 'cancelled').length} active
          </p>
        </div>
        <NewAppointmentDialog clients={allClients} services={activeServices} />
      </div>

      {allAppointments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-16 text-center">
            <p className="text-muted-foreground">No appointments yet.</p>
            <NewAppointmentDialog
              clients={allClients}
              services={activeServices}
              variant="outline"
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {allAppointments.map((appt) => (
            <Link key={appt.id} href={`/dashboard/appointments/${appt.id}`}>
              <Card className="hover:bg-accent transition-colors cursor-pointer">
                <CardContent className="flex items-center gap-4 p-4">
                  <div
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: appt.service.color ?? '#3b82f6' }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">
                      {appt.client.firstName} {appt.client.lastName}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {appt.service.name} · {formatDateTime(appt.startAt)}
                    </p>
                  </div>
                  <Badge
                    className={`text-xs capitalize shrink-0 ${statusColors[appt.status] ?? ''}`}
                    variant="outline"
                  >
                    {appt.status.replace('_', ' ')}
                  </Badge>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
