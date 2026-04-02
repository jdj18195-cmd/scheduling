import { notFound } from 'next/navigation'
import Link from 'next/link'
import { eq } from 'drizzle-orm'
import { ArrowLeft, User, Scissors, Clock } from 'lucide-react'
import { getDb } from '@/db'
import { appointments } from '@/db/schema'
import { buttonVariants } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { DeleteAppointmentButton } from '@/components/appointments/DeleteAppointmentButton'
import { EditAppointmentDialog } from './EditAppointmentDialog'
import { formatDateTime, formatDuration } from '@/lib/utils'

interface Props {
  params: Promise<{ id: string }>
}

const statusColors: Record<string, string> = {
  confirmed: 'bg-green-500/20 text-green-400',
  pending: 'bg-yellow-500/20 text-yellow-400',
  cancelled: 'bg-red-500/20 text-red-400',
  completed: 'bg-blue-500/20 text-blue-400',
  no_show: 'bg-zinc-500/20 text-zinc-400',
}

export default async function AppointmentDetailPage({ params }: Props) {
  const { id } = await params
  const db = getDb()

  const appointment = await db.query.appointments.findFirst({
    where: eq(appointments.id, id),
    with: { client: true, service: true },
  })

  if (!appointment) notFound()

  const allClients = await db.query.clients.findMany({
    orderBy: (c, { asc }) => [asc(c.lastName), asc(c.firstName)],
  })
  const activeServices = await db.query.services.findMany({
    orderBy: (s, { asc }) => [asc(s.name)],
  })

  return (
    <div className="max-w-xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/appointments" className={buttonVariants({ variant: 'ghost', size: 'icon' })}>
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h1 className="text-2xl font-semibold">Appointment Details</h1>
      </div>

      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <div
                className="h-4 w-4 rounded-full"
                style={{ backgroundColor: appointment.service.color ?? '#3b82f6' }}
              />
              <span className="font-semibold text-lg">{appointment.service.name}</span>
            </div>
            <Badge
              className={`capitalize ${statusColors[appointment.status] ?? ''}`}
              variant="outline"
            >
              {appointment.status.replace('_', ' ')}
            </Badge>
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-start gap-2">
              <User className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-muted-foreground text-xs">Client</p>
                <Link
                  href={`/dashboard/clients/${appointment.client.id}`}
                  className="font-medium hover:underline"
                >
                  {appointment.client.firstName} {appointment.client.lastName}
                </Link>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Clock className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-muted-foreground text-xs">Time</p>
                <p className="font-medium">{formatDateTime(appointment.startAt)}</p>
                <p className="text-muted-foreground text-xs">
                  {formatDuration(appointment.service.durationMinutes)}
                </p>
              </div>
            </div>
          </div>

          {appointment.notes && (
            <>
              <Separator />
              <div>
                <p className="text-xs text-muted-foreground mb-1">Notes</p>
                <p className="text-sm whitespace-pre-wrap">{appointment.notes}</p>
              </div>
            </>
          )}

          {appointment.status !== 'cancelled' && (
            <>
              <Separator />
              <div className="flex gap-2">
                <EditAppointmentDialog
                  appointment={appointment}
                  clients={allClients}
                  services={activeServices}
                />
                <DeleteAppointmentButton appointmentId={appointment.id} />
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
