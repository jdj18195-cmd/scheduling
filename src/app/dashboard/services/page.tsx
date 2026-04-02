import { getDb } from '@/db'
import { services } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { ServicesClient } from './ServicesClient'

export default async function ServicesPage() {
  const db = getDb()
  const allServices = await db.query.services.findMany({
    orderBy: (s, { asc }) => [asc(s.createdAt)],
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Services</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Manage your appointment types and durations.
        </p>
      </div>
      <ServicesClient services={allServices} />
    </div>
  )
}
