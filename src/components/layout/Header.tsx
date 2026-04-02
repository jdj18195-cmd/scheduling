import { UserButton } from '@clerk/nextjs'
import { MobileNav } from './MobileNav'

export function Header() {
  return (
    <header className="flex h-16 items-center justify-between border-b border-border bg-card px-6">
      <MobileNav />
      <div className="flex-1" />
      <UserButton />
    </header>
  )
}
