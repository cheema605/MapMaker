'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Plus, Loader2, CreditCard, Receipt, Settings as SettingsIcon, User } from 'lucide-react'
import { DashboardSidebar } from '@/components/dashboard/sidebar'
import { Stats } from '@/components/dashboard/stats'
import { OrdersList } from '@/components/dashboard/orders-list'
import { DeliveryTracker } from '@/components/dashboard/delivery-tracker'
import { SavedDesigns } from '@/components/dashboard/saved-designs'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth-context'
import { cn } from '@/lib/utils'

export default function DashboardPage() {
  const { user, loading, token } = useAuth()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("Overview")
  const [isDarkMode, setIsDarkMode] = useState(false)

  // Billing states
  const [invoices, setInvoices] = useState<any[]>([])
  const [invoicesLoading, setInvoicesLoading] = useState(true)

  // Auth Guard
  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push('/sign-in')
      } else if (user.isAdmin) {
        router.push('/admin')
      }
    }
  }, [user, loading, router])

  // Sync dark mode preference
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isDark = document.documentElement.classList.contains('dark') || localStorage.getItem('theme') === 'dark'
      setIsDarkMode(isDark)
    }
  }, [])

  // Fetch invoices for Billing tab
  useEffect(() => {
    if (!token) return
    setInvoicesLoading(true)
    fetch('http://localhost:8000/api/client/orders', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        // paid or shipping orders map to valid invoices
        const paidOrders = Array.isArray(data) ? data.filter((o: any) => o.status !== 'Cancelled') : []
        setInvoices(paidOrders)
      })
      .catch((err) => {
        console.error("Error loading invoices:", err)
        setInvoices([])
      })
      .finally(() => setInvoicesLoading(false))
  }, [token, activeTab])

  const toggleDarkMode = () => {
    const nextDark = !isDarkMode
    setIsDarkMode(nextDark)
    if (nextDark) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('theme', 'light')
    }
  }

  if (loading || !user || user.isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-secondary/10">
        <Loader2 className="size-8 animate-spin text-primary" />
        <span className="text-[10px] text-zinc-550 uppercase tracking-widest font-bold">Verifying Credentials...</span>
      </div>
    )
  }

  const displayName = user.email ? user.email.split('@')[0] : 'User'

  return (
    <div className="flex min-h-dvh flex-col bg-secondary/30 md:flex-row">
      <DashboardSidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 overflow-x-hidden">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-serif text-3xl tracking-tight sm:text-4xl capitalize">
                {activeTab === "Overview" ? `Welcome back, ${displayName}` : activeTab}
              </h1>
              <p className="mt-1 text-muted-foreground text-sm font-medium">
                {activeTab === "Overview" && "Here's what's happening with your posters."}
                {activeTab === "Orders" && "Track active order shipments and history."}
                {activeTab === "Saved designs" && "Manage saved design configs and drafts."}
                {activeTab === "Billing" && "Manage Stripe payments, billing configurations, and invoices."}
                {activeTab === "Settings" && "Modify account details and personal configurations."}
              </p>
            </div>
            <Button 
              size="lg" 
              className="self-start sm:self-auto cursor-pointer"
              nativeButton={false}
              render={<Link href="/dashboard/create" />}
            >
              <Plus className="size-4" data-icon="inline-start" />
              New poster
            </Button>
          </div>

          {/* DYNAMIC TAB SWITCHING PANEL */}

          {activeTab === "Overview" && (
            <div className="space-y-6">
              <div className="mt-8">
                <Stats />
              </div>

              <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
                <OrdersList onViewAll={() => setActiveTab("Orders")} />
                <DeliveryTracker />
              </div>

              <div className="mt-6">
                <SavedDesigns />
              </div>
            </div>
          )}

          {activeTab === "Orders" && (
            <div className="space-y-6 mt-8">
              <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
                <OrdersList />
                <DeliveryTracker />
              </div>
            </div>
          )}

          {activeTab === "Saved designs" && (
            <div className="mt-8">
              <SavedDesigns />
            </div>
          )}

          {activeTab === "Billing" && (
            <div className="mt-8 space-y-6 anim-up">
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="mb-4 flex items-center gap-2">
                  <CreditCard className="size-5 text-primary" />
                  <h2 className="font-semibold text-sm">Payment Method</h2>
                </div>
                <div className="flex flex-col items-center gap-3 py-8 text-center">
                  <div className="size-12 rounded-full bg-muted flex items-center justify-center">
                    <CreditCard className="size-5 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-semibold">No payment method on file</p>
                  <p className="text-xs text-muted-foreground">
                    Add a card to make checkout faster when you order.
                  </p>
                  <button className="text-xs bg-primary text-primary-foreground px-4 py-2 rounded-lg font-semibold hover:bg-primary/90 transition-colors cursor-pointer">
                    Add payment method
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-5">
                <div className="mb-4 flex items-center gap-2">
                  <Receipt className="size-5 text-primary" />
                  <h2 className="font-semibold text-sm">Invoice History</h2>
                </div>
                
                {invoicesLoading ? (
                  <div className="flex justify-center items-center py-12">
                    <Loader2 className="size-5 animate-spin text-primary" />
                  </div>
                ) : invoices.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 py-8 text-center">
                    <div className="size-12 rounded-full bg-muted flex items-center justify-center">
                      <Receipt className="size-5 text-muted-foreground" />
                    </div>
                    <p className="text-sm font-semibold">No invoices yet</p>
                    <p className="text-xs text-muted-foreground">
                      Your invoices will appear here after your first order.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto mt-2">
                    <table className="w-full text-left text-xs font-semibold text-muted-foreground">
                      <thead>
                        <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
                          <th className="py-2.5 font-bold">Invoice Reference</th>
                          <th className="py-2.5 font-bold">Date</th>
                          <th className="py-2.5 font-bold">Location</th>
                          <th className="py-2.5 font-bold">Amount</th>
                          <th className="py-2.5 font-bold text-right">Receipt</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {invoices.map((inv) => (
                          <tr key={inv.id} className="text-foreground hover:bg-muted/30 transition-colors">
                            <td className="py-3 font-mono text-primary text-xs">INV-{inv.id}</td>
                            <td className="py-3 text-muted-foreground font-medium">{inv.date}</td>
                            <td className="py-3 font-medium">{inv.city} ({inv.size})</td>
                            <td className="py-3 font-bold">${inv.total}</td>
                            <td className="py-3 text-right">
                              <a 
                                href={`/success?order_id=${inv.id}`}
                                className="text-primary hover:underline font-bold"
                              >
                                View Receipt
                              </a>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "Settings" && (
            <div className="mt-8 space-y-6 anim-up">
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="mb-4 flex items-center gap-2">
                  <User className="size-5 text-primary" />
                  <h2 className="font-semibold text-sm">Account Information</h2>
                </div>
                <div className="space-y-4 text-xs font-semibold text-muted-foreground">
                  <div className="space-y-1.5">
                    <span className="text-xs">Email Address</span>
                    <input
                      type="text"
                      value={user.email}
                      disabled
                      className="w-full rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm outline-none opacity-60"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold">Account Role</span>
                    <input
                      type="text"
                      value={user.isAdmin ? "Administrator" : "Customer"}
                      disabled
                      className="w-full rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm outline-none opacity-60"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-5">
                <div className="mb-4 flex items-center gap-2">
                  <SettingsIcon className="size-5 text-primary" />
                  <h2 className="font-semibold text-sm">Aesthetic Preferences</h2>
                </div>
                <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                  <span>Enable Dark Theme overrides</span>
                  <button
                    type="button"
                    onClick={toggleDarkMode}
                    className={cn(
                      "w-8 h-4 rounded-full transition-all relative cursor-pointer",
                      isDarkMode ? "bg-primary" : "bg-muted-foreground/30"
                    )}
                  >
                    <span 
                      className={cn(
                        "absolute top-0.5 size-3 bg-white rounded-full transition-all",
                        isDarkMode ? "left-4.5" : "left-0.5"
                      )} 
                    />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

