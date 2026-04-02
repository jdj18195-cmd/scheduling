'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { saveBusinessHours } from '@/actions/settings'
import type { BusinessHours } from '@/types'

const DAYS = [
  'monday', 'tuesday', 'wednesday', 'thursday',
  'friday', 'saturday', 'sunday',
] as const

type Day = typeof DAYS[number]

const DAY_LABELS: Record<Day, string> = {
  monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday',
  thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday', sunday: 'Sunday',
}

type DayState = {
  dayOfWeek: Day
  isOpen: boolean
  openTime: string
  closeTime: string
}

function buildInitial(saved: BusinessHours[]): DayState[] {
  return DAYS.map((day) => {
    const existing = saved.find((h) => h.dayOfWeek === day)
    return {
      dayOfWeek: day,
      isOpen: existing?.isOpen ?? (day !== 'saturday' && day !== 'sunday'),
      openTime: existing?.openTime?.slice(0, 5) ?? '09:00',
      closeTime: existing?.closeTime?.slice(0, 5) ?? '17:00',
    }
  })
}

export function BusinessHoursForm({ savedHours }: { savedHours: BusinessHours[] }) {
  const [hours, setHours] = useState<DayState[]>(() => buildInitial(savedHours))
  const [loading, setLoading] = useState(false)

  function update(index: number, patch: Partial<DayState>) {
    setHours((prev) => prev.map((h, i) => (i === index ? { ...h, ...patch } : h)))
  }

  async function handleSave() {
    setLoading(true)
    const result = await saveBusinessHours(hours)
    setLoading(false)
    if (result.success) {
      toast.success('Business hours saved.')
    } else {
      toast.error(result.error)
    }
  }

  return (
    <div className="space-y-3">
      {hours.map((h, i) => (
        <div key={h.dayOfWeek} className="flex items-center gap-4">
          <div className="w-28 flex items-center gap-2">
            <Switch
              id={`open-${h.dayOfWeek}`}
              checked={h.isOpen}
              onCheckedChange={(v) => update(i, { isOpen: v })}
            />
            <Label htmlFor={`open-${h.dayOfWeek}`} className="text-sm">
              {DAY_LABELS[h.dayOfWeek]}
            </Label>
          </div>
          {h.isOpen ? (
            <div className="flex items-center gap-2 text-sm">
              <Input
                type="time"
                value={h.openTime}
                onChange={(e) => update(i, { openTime: e.target.value })}
                className="w-32"
              />
              <span className="text-muted-foreground">–</span>
              <Input
                type="time"
                value={h.closeTime}
                onChange={(e) => update(i, { closeTime: e.target.value })}
                className="w-32"
              />
            </div>
          ) : (
            <span className="text-sm text-muted-foreground">Closed</span>
          )}
        </div>
      ))}

      <Button onClick={handleSave} disabled={loading} className="mt-2">
        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Save Hours
      </Button>
    </div>
  )
}
