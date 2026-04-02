'use client'

import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AppointmentForm } from '@/components/appointments/AppointmentForm'
import type { AppointmentWithRelations, Client, Service } from '@/types'

interface EditAppointmentDialogProps {
  appointment: AppointmentWithRelations
  clients: Client[]
  services: Service[]
}

export function EditAppointmentDialog({
  appointment,
  clients,
  services,
}: EditAppointmentDialogProps) {
  const [open, setOpen] = useState(false)
  const router = useRouter()

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Pencil className="mr-2 h-3.5 w-3.5" />
        Edit
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Appointment</DialogTitle>
          </DialogHeader>
          <AppointmentForm
            clients={clients}
            services={services}
            appointment={appointment}
            onSuccess={() => {
              setOpen(false)
              router.refresh()
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}
