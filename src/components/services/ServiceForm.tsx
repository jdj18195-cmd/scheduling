'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { serviceSchema, type ServiceInput } from '@/lib/validations'
import { createService, updateService } from '@/actions/services'
import type { Service } from '@/types'

const DURATION_PRESETS = [15, 30, 45, 60, 90, 120]
const COLOR_PRESETS = [
  '#3b82f6', '#8b5cf6', '#10b981', '#f59e0b',
  '#ef4444', '#ec4899', '#06b6d4', '#84cc16',
]

interface ServiceFormProps {
  service?: Service
  onSuccess?: () => void
}

export function ServiceForm({ service, onSuccess }: ServiceFormProps) {
  const [loading, setLoading] = useState(false)

  const form = useForm<ServiceInput>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      name: service?.name ?? '',
      description: service?.description ?? '',
      durationMinutes: service?.durationMinutes ?? 60,
      color: service?.color ?? '#3b82f6',
    },
  })

  async function onSubmit(values: ServiceInput) {
    setLoading(true)
    const result = service
      ? await updateService(service.id, values)
      : await createService(values)
    setLoading(false)

    if (!result.success) {
      toast.error(result.error)
      return
    }

    toast.success(service ? 'Service updated.' : 'Service created.')
    onSuccess?.()
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Haircut, 60-Min Massage" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description (optional)</FormLabel>
              <FormControl>
                <Textarea rows={2} placeholder="Brief description…" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="durationMinutes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Duration</FormLabel>
              <div className="flex flex-wrap gap-2">
                {DURATION_PRESETS.map((d) => (
                  <Button
                    key={d}
                    type="button"
                    size="sm"
                    variant={field.value === d ? 'default' : 'outline'}
                    onClick={() => field.onChange(d)}
                  >
                    {d < 60 ? `${d} min` : `${d / 60}h`}
                  </Button>
                ))}
                <Input
                  type="number"
                  min={5}
                  max={480}
                  className="w-24"
                  value={field.value}
                  onChange={(e) => field.onChange(parseInt(e.target.value, 10))}
                />
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="color"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Color</FormLabel>
              <div className="flex flex-wrap gap-2 items-center">
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => field.onChange(c)}
                    className="h-7 w-7 rounded-full border-2 transition-all"
                    style={{
                      backgroundColor: c,
                      borderColor: field.value === c ? 'white' : 'transparent',
                    }}
                  />
                ))}
                <input
                  type="color"
                  value={field.value ?? '#3b82f6'}
                  onChange={(e) => field.onChange(e.target.value)}
                  className="h-7 w-7 rounded cursor-pointer"
                />
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" disabled={loading} className="w-full">
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {service ? 'Update Service' : 'Create Service'}
        </Button>
      </form>
    </Form>
  )
}
