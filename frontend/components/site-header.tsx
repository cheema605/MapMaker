'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Compass, Menu, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth-context'

const navLinks = [
  { label: 'Designs', href: '#showcase' },
  { label: 'Customize', href: '#customize' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Pricing', href: '#pricing' },
]

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const { user } = useAuth()

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Compass className="size-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Meridian</span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <Button
              size="lg"
              variant="ghost"
              nativeButton={false}
              render={<Link href="/dashboard">Dashboard</Link>}
            />
          ) : (
            <Button
              size="lg"
              variant="ghost"
              nativeButton={false}
              render={<Link href="/sign-in">Sign in</Link>}
            />
          )}
          <Button
            size="lg"
            nativeButton={false}
            render={<Link href="/dashboard/create">Start designing</Link>}
          />
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex size-9 items-center justify-center rounded-md text-foreground md:hidden"
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      <div
        className={cn(
          'overflow-hidden border-t border-border/70 md:hidden',
          open ? 'max-h-96' : 'max-h-0 border-t-0',
        )}
      >
        <div className="flex flex-col gap-1 px-4 py-4">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
          <div className="mt-2 flex flex-col gap-2">
            {user ? (
              <Button
                size="lg"
                variant="outline"
                nativeButton={false}
                render={<Link href="/dashboard">Dashboard</Link>}
              />
            ) : (
              <Button
                size="lg"
                variant="outline"
                nativeButton={false}
                render={<Link href="/sign-in">Sign in</Link>}
              />
            )}
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href="/dashboard/create">Start designing</Link>}
            />
          </div>
        </div>
      </div>
    </header>
  )
}
