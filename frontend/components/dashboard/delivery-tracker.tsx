'use client'

import { useAuth } from '@/lib/auth-context'
import { useEffect, useState } from 'react'
import { Check, Package, Printer, Truck, Home, MapPin } from 'lucide-react'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

const steps = [
  { label: 'Order placed', icon: Check },
  { label: 'Printing', icon: Printer },
  { label: 'Shipped', icon: Package },
  { label: 'Out for delivery', icon: Truck },
  { label: 'Delivered', icon: Home },
]

export function DeliveryTracker() {
  const { token } = useAuth()
  const [order, setOrder] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!token) { setLoading(false); return }
    fetch('http://localhost:8000/api/client/orders', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.ok ? r.json() : [])
      .then((data) => {
        const active = Array.isArray(data) ? data.find((o: any) =>
          ['Processing', 'Printing', 'Shipped'].includes(o.status)
        ) : null
        setOrder(active || null)
      })
      .catch(() => setOrder(null))
      .finally(() => setLoading(false))
  }, [token])

  const statusToStep: Record<string, number> = {
    Processing: 0,
    Printing: 1,
    Shipped: 2,
    'Out for delivery': 3,
    Delivered: 4,
  }

  const currentStep = order ? (statusToStep[order.status] ?? 0) : -1

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Track delivery</h2>
        {order && (
          <span className="font-mono text-xs text-muted-foreground">{order.id}</span>
        )}
      </div>

      {loading ? (
        <div className="mt-4 flex items-center justify-center py-8 text-muted-foreground text-sm">
          <span className="animate-pulse">Loading…</span>
        </div>
      ) : !order ? (
        <div className="mt-4 flex flex-col items-center gap-3 py-8 text-center">
          <div className="size-10 rounded-full bg-muted flex items-center justify-center">
            <MapPin className="size-4 text-muted-foreground" />
          </div>
          <p className="text-sm font-semibold">No active shipments</p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Place an order to start tracking your poster delivery.
          </p>
          <Button size="sm" variant="outline" nativeButton={false} render={<Link href="/dashboard/create" />}>
            Create a poster
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-4 flex items-center gap-3 rounded-lg bg-secondary/60 p-3">
            <div className="size-10 rounded bg-muted flex items-center justify-center shrink-0">
              <Package className="size-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium">{order.city} · {order.style}</p>
              <p className="text-xs text-muted-foreground">
                {order.eta ? `Estimated arrival ${order.eta}` : 'Awaiting update'}
              </p>
            </div>
          </div>

          <ol className="mt-5 flex flex-col">
            {steps.map((step, i) => {
              const done = i <= currentStep
              const isLastDone = i === currentStep
              return (
                <li key={step.label} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span
                      className={cn(
                        'flex size-7 shrink-0 items-center justify-center rounded-full border',
                        done
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-muted-foreground',
                      )}
                    >
                      <step.icon className="size-3.5" />
                    </span>
                    {i < steps.length - 1 && (
                      <span
                        className={cn(
                          'my-1 h-6 w-px',
                          done && i < currentStep ? 'bg-primary' : 'bg-border',
                        )}
                      />
                    )}
                  </div>
                  <div className="pb-1 pt-1">
                    <p className={cn('text-sm', done ? 'font-medium text-foreground' : 'text-muted-foreground')}>
                      {step.label}
                    </p>
                    {isLastDone && (
                      <p className="text-xs text-primary">Current status</p>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        </>
      )}
    </div>
  )
}
