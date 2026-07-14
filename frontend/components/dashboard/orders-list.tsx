'use client'

import { useAuth } from '@/lib/auth-context'
import { useEffect, useState } from 'react'
import { ChevronRight, Package, ShoppingBag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { StatusBadge } from './status-badge'
import type { OrderStatus } from '@/lib/dashboard-data'
import Link from 'next/link'

type Order = {
  id: string
  city: string
  style: string
  size: string
  frame: string
  status: OrderStatus
  date: string
  total: number
  eta: string
  thumb: string | null
}

export function OrdersList({ onViewAll }: { onViewAll?: () => void }) {
  const { token } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!token) { setLoading(false); return }
    fetch('http://localhost:8000/api/client/orders', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.ok ? r.json() : [])
      .then((data) => setOrders(Array.isArray(data) ? data : []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false))
  }, [token])

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <h2 className="font-semibold">Recent orders</h2>
        {onViewAll && orders.length > 0 && (
          <Button variant="ghost" size="sm" onClick={onViewAll} className="cursor-pointer">
            View all
            <ChevronRight className="size-4" data-icon="inline-start" />
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground text-sm">
          <span className="animate-pulse">Loading orders…</span>
        </div>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-12 text-center px-6">
          <div className="size-12 rounded-full bg-muted flex items-center justify-center">
            <ShoppingBag className="size-5 text-muted-foreground" />
          </div>
          <p className="text-sm font-semibold">No orders yet</p>
          <p className="text-xs text-muted-foreground">
            Your orders will appear here once you complete a purchase.
          </p>
          <Button size="sm" variant="outline" nativeButton={false} render={<Link href="/dashboard/create" />}>
            Design your first poster
          </Button>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {orders.map((order) => (
            <li
              key={order.id}
              className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center"
            >
              <div className="flex flex-1 items-center gap-4">
                <div className="size-12 rounded-md border border-border bg-muted flex items-center justify-center shrink-0">
                  <Package className="size-5 text-muted-foreground" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{order.city}</p>
                    <span className="font-mono text-xs text-muted-foreground">{order.id}</span>
                  </div>
                  <p className="truncate text-sm text-muted-foreground">
                    {order.style} · {order.size} · {order.frame}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-6 sm:justify-end">
                <div className="text-right">
                  <p className="text-sm font-medium">${order.total}</p>
                  <p className="text-xs text-muted-foreground">{order.eta}</p>
                </div>
                <div className="w-28 text-right">
                  <StatusBadge status={order.status} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
