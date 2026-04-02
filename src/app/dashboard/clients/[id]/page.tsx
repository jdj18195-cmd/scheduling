import { notFound } from 'next/navigation'
import Link from 'next/link'
import { eq, desc } from 'drizzle-orm'
import { ArrowLeft, Mail, Phone, Clock } from 'lucide-react'
import { getDb } from '@/db'
import { clients, appointments } from '@/db/schema'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { EditClientDialog } from './EditClientDialog'
import { formatDateTime, formatDuration, getInitials } from '@/lib/utils'

interface Props {
  params: Promise<{ id: string }>
}

export default async function ClientDetailPage({ params }: Props) {
  const { id } = await params
  const db = getDb()

  const client = await db.query.clients.findFirst({
    where: eq(clients.id, id),
  })

  if (!client) notFound()

  const clientAppointments = await db.query.appointments.findMany({
    where: eq(appointments.clientId, id),
    with: { service: true },
    orderBy: (a, { desc: d }) => [d(a.startAt)],
  })

  const statusColors: Record<string, string> = {
    confirmed: 'bg-green-500/20 text-green-400',
    pending: 'bg-yellow-500/20 text-yellow-400',
    cancelled: 'bg-red-500/20 text-red-400',
    completed: 'bg-blue-500/20 text-blue-400',
    no_show: 'bg-zinc-500/20 text-zinc-400',
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/clients" className={buttonVariants({ variant: 'ghost', size: 'icon' })}>
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h1 className="text-2xl font-semibold">
          {client.firstName} {client.lastName}
        </h1>
        <EditClientDialog client={client} />
      </div>

      <Card>
        <CardContent className="p-6 flex gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-lg font-bold">
            {getInitials(client.firstName, client.lastName)}
          </div>
          <div className="space-y-1">
            {client.email && (
              <p className="text-sm flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                {client.email}
              </p>
            )}
            {client.phone && (
              <p className="text-sm flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground" />
                {client.phone}
              </p>
            )}
            {client.notes && (
              <>
                <Separator className="my-2" />
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {client.notes}
                </p>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Appointment History ({clientAppointments.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {clientAppointments.length === 0 ? (
            <p className="px-6 pb-6 text-sm text-muted-foreground">
              No appointments yet.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {clientAppointments.map((appt) => (
                <Link
                  key={appt.id}
                  href={`/dashboard/appointments/${appt.id}`}
                  className="flex items-center justify-between px-6 py-3 hover:bg-accent transition-colors"
                >
                  <div>
                    <p className="text-sm font-medium">{appt.service.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(appt.startAt)} · {formatDuration(appt.service.durationMinutes)}
                    </p>
                  </div>
                  <Badge
                    className={`text-xs capitalize ${statusColors[appt.status] ?? ''}`}
                    variant="outline"
                  >
                    {appt.status.replace('_', ' ')}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
