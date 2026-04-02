'use client'

import { useState } from 'react'
import { Plus, Pencil, ToggleLeft, ToggleRight } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ServiceForm } from '@/components/services/ServiceForm'
import { toggleService } from '@/actions/services'
import { formatDuration } from '@/lib/utils'
import type { Service } from '@/types'

interface ServicesClientProps {
  services: Service[]
}

export function ServicesClient({ services: initial }: ServicesClientProps) {
  const [services, setServices] = useState(initial)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Service | undefined>()

  function openCreate() {
    setEditing(undefined)
    setOpen(true)
  }

  function openEdit(service: Service) {
    setEditing(service)
    setOpen(true)
  }

  async function handleToggle(service: Service) {
    const result = await toggleService(service.id, !service.isActive)
    if (!result.success) {
      toast.error(result.error)
      return
    }
    setServices((prev) =>
      prev.map((s) => (s.id === service.id ? { ...s, isActive: !s.isActive } : s))
    )
  }

  return (
    <>
      <div className="flex justify-end">
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" />
          New Service
        </Button>
      </div>

      {services.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-16 text-center">
            <p className="text-muted-foreground">No services yet.</p>
            <Button variant="outline" onClick={openCreate}>
              Add your first service
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <Card key={service.id} className={service.isActive ? '' : 'opacity-60'}>
              <CardContent className="flex items-start gap-3 p-4">
                <div
                  className="mt-1 h-4 w-4 shrink-0 rounded-full"
                  style={{ backgroundColor: service.color ?? '#3b82f6' }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium truncate">{service.name}</p>
                    {!service.isActive && (
                      <Badge variant="outline" className="text-xs">Inactive</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {formatDuration(service.durationMinutes)}
                  </p>
                  {service.description && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {service.description}
                    </p>
                  )}
                </div>
                <div className="flex gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    onClick={() => openEdit(service)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    onClick={() => handleToggle(service)}
                  >
                    {service.isActive ? (
                      <ToggleRight className="h-4 w-4 text-primary" />
                    ) : (
                      <ToggleLeft className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Service' : 'New Service'}</DialogTitle>
          </DialogHeader>
          <ServiceForm
            service={editing}
            onSuccess={() => {
              setOpen(false)
              // Optimistic: the Server Action runs revalidatePath so next load is fresh
              // For the current session we just close; user sees update on next navigation
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}
