'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  Compass,
  LayoutDashboard,
  Package,
  Bookmark,
  CreditCard,
  Settings,
  Plus,
  Menu,
  X,
  LogOut,
  Shield
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth-context'

const nav = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Orders', icon: Package },
  { label: 'Saved designs', icon: Bookmark },
  { label: 'Billing', icon: CreditCard },
  { label: 'Settings', icon: Settings },
]

interface SidebarProps {
  activeTab: string
  setActiveTab: (tab: string) => void
}

function NavItems({ activeTab, setActiveTab, onNavigate }: { activeTab: string; setActiveTab: (tab: string) => void; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1">
      {nav.map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={() => {
            setActiveTab(item.label);
            if (onNavigate) onNavigate();
          }}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors cursor-pointer text-left',
            activeTab === item.label
              ? 'bg-accent font-medium text-accent-foreground'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground',
          )}
        >
          <item.icon className="size-4" />
          {item.label}
        </button>
      ))}
    </nav>
  )
}

export function DashboardSidebar({ activeTab, setActiveTab }: SidebarProps) {
  const [open, setOpen] = useState(false)
  const { user, logout } = useAuth()

  const initials = user?.email ? user.email.slice(0, 2).toUpperCase() : 'US'
  const displayName = user?.email ? user.email.split('@')[0] : 'User'

  return (
    <>
      {/* Mobile top bar */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3 md:hidden w-full bg-sidebar">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Compass className="size-4" />
          </span>
          <span className="font-semibold tracking-tight">Meridian</span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex size-9 items-center justify-center rounded-md"
          aria-label="Toggle menu"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <div className="border-b border-border p-4 md:hidden bg-sidebar w-full">
          <NavItems activeTab={activeTab} setActiveTab={setActiveTab} onNavigate={() => setOpen(false)} />
          {user?.isAdmin && (
            <Link href="/admin" className="flex items-center gap-3 px-3 py-2 text-sm text-indigo-500 font-semibold hover:bg-muted rounded-lg mt-1">
              <Shield className="size-4" />
              Admin Panel
            </Link>
          )}
          <button onClick={logout} className="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-500 font-semibold hover:bg-muted rounded-lg mt-1 cursor-pointer text-left">
            <LogOut className="size-4" />
            Sign Out
          </button>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-sidebar p-4 md:flex h-svh">
        <Link href="/" className="mb-6 flex items-center gap-2 px-2">
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Compass className="size-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Meridian</span>
        </Link>

        <Button
          className="mb-6 w-full cursor-pointer"
          nativeButton={false}
          render={<Link href="/dashboard/create" />}
        >
          <Plus className="size-4" data-icon="inline-start" />
          New poster
        </Button>

        <NavItems activeTab={activeTab} setActiveTab={setActiveTab} />

        {user?.isAdmin && (
          <Link href="/admin" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-indigo-500 font-semibold hover:bg-muted transition-colors mt-2">
            <Shield className="size-4" />
            Admin Panel
          </Link>
        )}

        <div className="mt-auto flex flex-col gap-2 rounded-lg border border-border bg-card p-3">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium capitalize">{displayName}</p>
              <p className="truncate text-xs text-muted-foreground">
                {user?.email || 'guest@example.com'}
              </p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 text-xs font-bold text-red-500 border border-transparent hover:border-red-200/20 hover:bg-red-50/50 dark:hover:bg-red-950/20 py-2 rounded-lg transition-all cursor-pointer mt-1"
          >
            <LogOut className="size-3.5" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  )
}
