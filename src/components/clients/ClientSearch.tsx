'use client'

import { useState } from 'react'
import { Check, ChevronsUpDown, UserPlus } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ClientForm } from './ClientForm'
import { cn } from '@/lib/utils'
import type { Client } from '@/types'

interface ClientSearchProps {
  clients: Client[]
  value: string
  onChange: (clientId: string) => void
}

export function ClientSearch({ clients, value, onChange }: ClientSearchProps) {
  const [open, setOpen] = useState(false)
  const [newClientOpen, setNewClientOpen] = useState(false)
  const [localClients, setLocalClients] = useState(clients)

  const selected = localClients.find((c) => c.id === value)

  function handleNewClient(client: Client) {
    setLocalClients((prev) => [client, ...prev])
    onChange(client.id)
    setNewClientOpen(false)
    setOpen(false)
  }

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <button
              type="button"
              role="combobox"
              aria-expanded={open}
              className={cn(buttonVariants({ variant: 'outline' }), 'w-full justify-between')}
            />
          }
        >
          {selected
            ? `${selected.firstName} ${selected.lastName}`
            : 'Select client…'}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </PopoverTrigger>
        <PopoverContent className="w-72 p-0">
          <Command>
            <CommandInput placeholder="Search clients…" />
            <CommandList>
              <CommandEmpty>No client found.</CommandEmpty>
              <CommandGroup>
                {localClients.map((client) => (
                  <CommandItem
                    key={client.id}
                    value={`${client.firstName} ${client.lastName}`}
                    onSelect={() => {
                      onChange(client.id)
                      setOpen(false)
                    }}
                  >
                    <Check
                      className={cn(
                        'mr-2 h-4 w-4',
                        value === client.id ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    <div>
                      <p className="text-sm font-medium">
                        {client.firstName} {client.lastName}
                      </p>
                      {client.email && (
                        <p className="text-xs text-muted-foreground">{client.email}</p>
                      )}
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup>
                <CommandItem
                  onSelect={() => {
                    setOpen(false)
                    setNewClientOpen(true)
                  }}
                >
                  <UserPlus className="mr-2 h-4 w-4" />
                  New client…
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <Dialog open={newClientOpen} onOpenChange={setNewClientOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>New Client</DialogTitle>
          </DialogHeader>
          <ClientForm onSuccess={handleNewClient} />
        </DialogContent>
      </Dialog>
    </>
  )
}
