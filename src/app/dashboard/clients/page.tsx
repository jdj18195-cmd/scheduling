import Link from 'next/link'
import { Plus, Mail, Phone } from 'lucide-react'
import { getDb } from '@/db'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { NewClientDialog } from './NewClientDialog'
import { getInitials } from '@/lib/utils'

export default async function ClientsPage() {
  const db = getDb()
  const allClients = await db.query.clients.findMany({
    orderBy: (c, { asc }) => [asc(c.lastName), asc(c.firstName)],
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Clients</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {allClients.length} client{allClients.length !== 1 ? 's' : ''}
          </p>
        </div>
        <NewClientDialog />
      </div>

      {allClients.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-16 text-center">
            <p className="text-muted-foreground">No clients yet.</p>
            <NewClientDialog variant="outline" />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {allClients.map((client) => (
            <Link key={client.id} href={`/dashboard/clients/${client.id}`}>
              <Card className="hover:bg-accent transition-colors cursor-pointer h-full">
                <CardContent className="flex items-center gap-3 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-semibold">
                    {getInitials(client.firstName, client.lastName)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium truncate">
                      {client.firstName} {client.lastName}
                    </p>
                    {client.email && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                        <Mail className="h-3 w-3 shrink-0" />
                        {client.email}
                      </p>
                    )}
                    {client.phone && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Phone className="h-3 w-3 shrink-0" />
                        {client.phone}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
