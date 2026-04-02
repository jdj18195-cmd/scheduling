'use client'

import { useState, useCallback } from 'react'
import {
  Calendar,
  dateFnsLocalizer,
  type View,
  type SlotInfo,
} from 'react-big-calendar'
import { format, parse, startOfWeek, getDay } from 'date-fns'
import { enUS } from 'date-fns/locale'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AppointmentForm } from '@/components/appointments/AppointmentForm'
import { DeleteAppointmentButton } from '@/components/appointments/DeleteAppointmentButton'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { formatDateTime, formatDuration } from '@/lib/utils'
import type { CalendarEvent, Client, Service, AppointmentWithRelations } from '@/types'

import 'react-big-calendar/lib/css/react-big-calendar.css'

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 0 }),
  getDay,
  locales: { 'en-US': enUS },
})

interface CalendarViewProps {
  clients: Client[]
  services: Service[]
}

type DialogState =
  | { type: 'create'; defaultDate?: Date }
  | { type: 'view'; appointment: AppointmentWithRelations }
  | { type: 'edit'; appointment: AppointmentWithRelations }
  | null

export function CalendarView({ clients, services }: CalendarViewProps) {
  const [view, setView] = useState<View>('week')
  const [date, setDate] = useState(new Date())
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [dialog, setDialog] = useState<DialogState>(null)

  const fetchEvents = useCallback(
    async (start: Date, end: Date) => {
      try {
        const res = await fetch(
          `/api/appointments?from=${start.toISOString()}&to=${end.toISOString()}`
        )
        if (!res.ok) throw new Error('Failed to fetch')
        const data: CalendarEvent[] = await res.json()
        // Dates come back as strings; rehydrate them
        setEvents(
          data.map((e) => ({
            ...e,
            start: new Date(e.start),
            end: new Date(e.end),
          }))
        )
      } catch {
        toast.error('Could not load appointments.')
      }
    },
    []
  )

  const handleRangeChange = useCallback(
    (range: Date[] | { start: Date; end: Date }) => {
      if (Array.isArray(range)) {
        fetchEvents(range[0], range[range.length - 1])
      } else {
        fetchEvents(range.start, range.end)
      }
    },
    [fetchEvents]
  )

  const handleSelectSlot = useCallback(({ start }: SlotInfo) => {
    setDialog({ type: 'create', defaultDate: start })
  }, [])

  const handleSelectEvent = useCallback((event: CalendarEvent) => {
    setDialog({ type: 'view', appointment: event.resource })
  }, [])

  function handleSuccess() {
    setDialog(null)
    // Re-fetch the current range
    const now = new Date()
    fetchEvents(
      new Date(now.getFullYear(), now.getMonth(), 1),
      new Date(now.getFullYear(), now.getMonth() + 2, 0)
    )
  }

  const eventPropGetter = useCallback((event: CalendarEvent) => ({
    style: {
      backgroundColor: event.color,
      borderColor: event.color,
      color: '#fff',
      borderRadius: '4px',
    },
  }), [])

  const viewedAppt = dialog?.type === 'view' ? dialog.appointment : null
  const editingAppt = dialog?.type === 'edit' ? dialog.appointment : null

  return (
    <>
      <div className="rbc-dark h-full">
        <Calendar
          localizer={localizer}
          events={events}
          view={view}
          date={date}
          onView={setView}
          onNavigate={setDate}
          onRangeChange={handleRangeChange}
          onSelectEvent={handleSelectEvent}
          onSelectSlot={handleSelectSlot}
          selectable
          eventPropGetter={eventPropGetter}
          views={['day', 'week', 'month']}
          step={15}
          timeslots={4}
          style={{ height: '100%' }}
          defaultDate={new Date()}
        />
      </div>

      {/* Create dialog */}
      <Dialog
        open={dialog?.type === 'create'}
        onOpenChange={(o) => !o && setDialog(null)}
      >
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Appointment</DialogTitle>
          </DialogHeader>
          <AppointmentForm
            clients={clients}
            services={services}
            defaultDate={dialog?.type === 'create' ? dialog.defaultDate : undefined}
            onSuccess={handleSuccess}
          />
        </DialogContent>
      </Dialog>

      {/* View dialog */}
      {viewedAppt && (
        <Dialog
          open={dialog?.type === 'view'}
          onOpenChange={(o) => !o && setDialog(null)}
        >
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>
                {viewedAppt.client.firstName} {viewedAppt.client.lastName}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2">
                <div
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: viewedAppt.service.color ?? '#3b82f6' }}
                />
                <span className="font-medium">{viewedAppt.service.name}</span>
                <Badge variant="outline" className="ml-auto">
                  {formatDuration(viewedAppt.service.durationMinutes)}
                </Badge>
              </div>
              <p className="text-muted-foreground">
                {formatDateTime(viewedAppt.startAt)}
              </p>
              {viewedAppt.notes && (
                <>
                  <Separator />
                  <p className="text-muted-foreground">{viewedAppt.notes}</p>
                </>
              )}
              <Separator />
              <div className="flex gap-2">
                <button
                  className="text-xs text-primary underline"
                  onClick={() =>
                    setDialog({ type: 'edit', appointment: viewedAppt })
                  }
                >
                  Edit
                </button>
                <DeleteAppointmentButton
                  appointmentId={viewedAppt.id}
                  onSuccess={() => {
                    setDialog(null)
                    handleSuccess()
                  }}
                />
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Edit dialog */}
      {editingAppt && (
        <Dialog
          open={dialog?.type === 'edit'}
          onOpenChange={(o) => !o && setDialog(null)}
        >
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Appointment</DialogTitle>
            </DialogHeader>
            <AppointmentForm
              clients={clients}
              services={services}
              appointment={editingAppt}
              onSuccess={handleSuccess}
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
