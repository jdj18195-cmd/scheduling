'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { format } from 'date-fns'
import { CalendarIcon, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { ClientSearch } from '@/components/clients/ClientSearch'
import { appointmentSchema, type AppointmentInput } from '@/lib/validations'
import { createAppointment, updateAppointment } from '@/actions/appointments'
import { cn } from '@/lib/utils'
import type { AppointmentWithRelations, Client, Service, TimeSlot } from '@/types'

interface AppointmentFormProps {
  clients: Client[]
  services: Service[]
  appointment?: AppointmentWithRelations
  defaultDate?: Date
  onSuccess?: () => void
}

export function AppointmentForm({
  clients,
  services,
  appointment,
  defaultDate,
  onSuccess,
}: AppointmentFormProps) {
  const [loading, setLoading] = useState(false)
  const [slots, setSlots] = useState<TimeSlot[]>([])
  const [loadingSlots, setLoadingSlots] = useState(false)

  const form = useForm<AppointmentInput>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      clientId: appointment?.clientId ?? '',
      serviceId: appointment?.serviceId ?? '',
      startAt: appointment?.startAt
        ? new Date(appointment.startAt).toISOString()
        : '',
      notes: appointment?.notes ?? '',
    },
  })

  const selectedServiceId = form.watch('serviceId')
  const selectedStartAt = form.watch('startAt')

  // Parse the selected date from the startAt ISO string (or defaultDate)
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(() => {
    if (appointment?.startAt) return new Date(appointment.startAt)
    if (defaultDate) return defaultDate
    return undefined
  })

  // Fetch available slots when date or service changes
  useEffect(() => {
    if (!selectedDate || !selectedServiceId) {
      setSlots([])
      return
    }
    setLoadingSlots(true)
    const dateStr = format(selectedDate, 'yyyy-MM-dd')
    fetch(`/api/availability?date=${dateStr}&serviceId=${selectedServiceId}`)
      .then((r) => r.json())
      .then((data) => setSlots(Array.isArray(data) ? data : []))
      .catch(() => setSlots([]))
      .finally(() => setLoadingSlots(false))
  }, [selectedDate, selectedServiceId])

  function handleDateSelect(date: Date | undefined) {
    setSelectedDate(date)
    // Clear the time selection when date changes
    if (date) {
      const currentTime = selectedStartAt
        ? new Date(selectedStartAt)
        : null
      if (currentTime) {
        const newDt = new Date(date)
        newDt.setHours(currentTime.getHours(), currentTime.getMinutes(), 0, 0)
        form.setValue('startAt', newDt.toISOString())
      } else {
        form.setValue('startAt', '')
      }
    }
  }

  function handleSlotSelect(slot: TimeSlot) {
    if (!selectedDate || !slot.available) return
    const [h, m] = slot.time.split(':').map(Number)
    const dt = new Date(selectedDate)
    dt.setHours(h, m, 0, 0)
    form.setValue('startAt', dt.toISOString(), { shouldValidate: true })
  }

  async function onSubmit(values: AppointmentInput) {
    setLoading(true)
    const result = appointment
      ? await updateAppointment(appointment.id, values)
      : await createAppointment(values)
    setLoading(false)

    if (!result.success) {
      toast.error(result.error)
      return
    }

    toast.success(appointment ? 'Appointment updated.' : 'Appointment booked.')
    onSuccess?.()
  }

  const activeServices = services.filter((s) => s.isActive)

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="clientId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Client</FormLabel>
              <FormControl>
                <ClientSearch
                  clients={clients}
                  value={field.value}
                  onChange={field.onChange}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="serviceId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Service</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select service…" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {activeServices.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      <div className="flex items-center gap-2">
                        <div
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: s.color ?? '#3b82f6' }}
                        />
                        {s.name} ({s.durationMinutes < 60
                          ? `${s.durationMinutes}m`
                          : `${s.durationMinutes / 60}h`})
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Date picker */}
        <FormItem>
          <FormLabel>Date</FormLabel>
          <Popover>
            <PopoverTrigger
              render={
                <button
                  type="button"
                  className={cn(
                    buttonVariants({ variant: 'outline' }),
                    'w-full justify-start text-left font-normal',
                    !selectedDate && 'text-muted-foreground'
                  )}
                />
              }
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {selectedDate ? format(selectedDate, 'PPP') : 'Pick a date'}
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={handleDateSelect}
                disabled={{ before: new Date() }}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </FormItem>

        {/* Time slots */}
        <FormField
          control={form.control}
          name="startAt"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Time</FormLabel>
              {!selectedDate || !selectedServiceId ? (
                <p className="text-sm text-muted-foreground">
                  Select a service and date first.
                </p>
              ) : loadingSlots ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading slots…
                </div>
              ) : slots.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No available slots on this day.
                </p>
              ) : (
                <div className="grid grid-cols-4 gap-1.5 max-h-48 overflow-y-auto pr-1">
                  {slots.map((slot) => {
                    const isSelected = field.value
                      ? new Date(field.value).getHours() ===
                          parseInt(slot.time.split(':')[0]) &&
                        new Date(field.value).getMinutes() ===
                          parseInt(slot.time.split(':')[1])
                      : false

                    return (
                      <Button
                        key={slot.time}
                        type="button"
                        size="sm"
                        variant={isSelected ? 'default' : 'outline'}
                        disabled={!slot.available}
                        onClick={() => handleSlotSelect(slot)}
                        className={cn(
                          'text-xs h-8',
                          !slot.available && 'opacity-40 cursor-not-allowed line-through'
                        )}
                      >
                        {slot.label}
                      </Button>
                    )
                  })}
                </div>
              )}
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes (optional)</FormLabel>
              <FormControl>
                <Textarea rows={2} placeholder="Any special notes…" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" disabled={loading} className="w-full">
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {appointment ? 'Update Appointment' : 'Book Appointment'}
        </Button>
      </form>
    </Form>
  )
}
