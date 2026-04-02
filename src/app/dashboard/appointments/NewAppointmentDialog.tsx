'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AppointmentForm } from '@/components/appointments/AppointmentForm'
import type { Client, Service } from '@/types'

interface NewAppointmentDialogProps {
  clients: Client[]
  services: Service[]
  variant?: 'default' | 'outline'
}

export function NewAppointmentDialog({
  clients,
  services,
  variant = 'default',
}: NewAppointmentDialogProps) {
  const [open, setOpen] = useState(false)
  const router = useRouter()

  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <Plus className="mr-2 h-4 w-4" />
        New Appointment
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Appointment</DialogTitle>
          </DialogHeader>
          <AppointmentForm
            clients={clients}
            services={services}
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
