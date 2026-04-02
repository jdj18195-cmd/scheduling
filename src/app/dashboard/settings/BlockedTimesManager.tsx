'use client'

import { useState } from 'react'
import { format } from 'date-fns'
import { Plus, Trash2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { addBlockedTime, removeBlockedTime } from '@/actions/settings'
import type { BlockedTime } from '@/types'

export function BlockedTimesManager({
  blockedTimes: initial,
}: {
  blockedTimes: BlockedTime[]
}) {
  const [list, setList] = useState(initial)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [reason, setReason] = useState('')
  const [startAt, setStartAt] = useState('')
  const [endAt, setEndAt] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  async function handleAdd() {
    if (!startAt || !endAt) {
      toast.error('Start and end are required.')
      return
    }
    setLoading(true)
    const result = await addBlockedTime({
      startAt: new Date(startAt).toISOString(),
      endAt: new Date(endAt).toISOString(),
      reason,
    })
    setLoading(false)

    if (!result.success) {
      toast.error(result.error)
      return
    }

    toast.success('Blocked time added.')
    setOpen(false)
    setReason('')
    setStartAt('')
    setEndAt('')
  }

  async function handleRemove(id: string) {
    setDeletingId(id)
    const result = await removeBlockedTime(id)
    setDeletingId(null)

    if (!result.success) {
      toast.error(result.error)
      return
    }

    setList((prev) => prev.filter((bt) => bt.id !== id))
    toast.success('Removed.')
  }

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Plus className="mr-2 h-4 w-4" />
        Block Time
      </Button>

      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">No blocked times.</p>
      ) : (
        <div className="space-y-2">
          {list.map((bt) => (
            <Card key={bt.id}>
              <CardContent className="flex items-center justify-between p-3">
                <div>
                  <p className="text-sm font-medium">
                    {bt.reason ?? 'Blocked'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(bt.startAt), 'MMM d, yyyy h:mm a')} –{' '}
                    {format(new Date(bt.endAt), 'MMM d, yyyy h:mm a')}
                  </p>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  disabled={deletingId === bt.id}
                  onClick={() => handleRemove(bt.id)}
                >
                  {deletingId === bt.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4 text-destructive" />
                  )}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Block Time</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Reason (optional)</Label>
              <Input
                placeholder="e.g. Holiday, Staff training"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Start</Label>
              <Input
                type="datetime-local"
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>End</Label>
              <Input
                type="datetime-local"
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
              />
            </div>
            <Button onClick={handleAdd} disabled={loading} className="w-full">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add Block
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
