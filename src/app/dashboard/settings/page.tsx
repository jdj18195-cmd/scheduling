import { getDb } from '@/db'
import { businessHours, blockedTimes } from '@/db/schema'
import { desc } from 'drizzle-orm'
import { BusinessHoursForm } from './BusinessHoursForm'
import { BlockedTimesManager } from './BlockedTimesManager'
import { Separator } from '@/components/ui/separator'

export default async function SettingsPage() {
  const db = getDb()
  const [hours, blocked] = await Promise.all([
    db.query.businessHours.findMany(),
    db.query.blockedTimes.findMany({
      orderBy: (bt, { desc: d }) => [d(bt.startAt)],
    }),
  ])

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Configure your business hours and closures.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-medium">Business Hours</h2>
        <BusinessHoursForm savedHours={hours} />
      </section>

      <Separator />

      <section className="space-y-4">
        <h2 className="text-lg font-medium">Blocked Times</h2>
        <p className="text-sm text-muted-foreground">
          Block off holidays, closures, or any unavailable periods.
        </p>
        <BlockedTimesManager blockedTimes={blocked} />
      </section>
    </div>
  )
}
