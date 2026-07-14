'use client'

import { useAuth } from '@/lib/auth-context'
import { useEffect, useState } from 'react'
import { Package, Truck, Bookmark, Wallet, Loader2 } from 'lucide-react'

type StatsData = {
  total_orders: string
  in_transit: string
  saved_designs: string
  total_spent: string
}

export function Stats() {
  const { token } = useAuth()
  const [data, setData] = useState<StatsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }
    fetch('http://localhost:8000/api/client/stats', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((resData) => {
        if (resData) setData(resData)
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }, [token])

  const stats = [
    {
      label: 'Total orders',
      value: data?.total_orders ?? '0',
      icon: Package,
      note: data && parseInt(data.total_orders) > 0 ? 'Orders placed' : 'No orders yet',
    },
    {
      label: 'In transit',
      value: data?.in_transit ?? '0',
      icon: Truck,
      note: data && parseInt(data.in_transit) > 0 ? 'Shipping active' : 'Nothing shipping',
    },
    {
      label: 'Saved designs',
      value: data?.saved_designs ?? '0',
      icon: Bookmark,
      note: data && parseInt(data.saved_designs) > 0 ? 'Custom posters' : 'Create your first',
    },
    {
      label: 'Total spent',
      value: data?.total_spent ?? '$0',
      icon: Wallet,
      note: 'Lifetime spent',
    },
  ]

  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="flex h-32 flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card p-5"
          >
            <Loader2 className="size-5 animate-spin text-primary/60" />
            <span className="text-xs text-muted-foreground">Loading metric...</span>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{stat.label}</span>
            <stat.icon className="size-4 text-primary" />
          </div>
          <p className="font-serif text-3xl tracking-tight">{stat.value}</p>
          <p className="text-xs text-muted-foreground">{stat.note}</p>
        </div>
      ))}
    </div>
  )
}
