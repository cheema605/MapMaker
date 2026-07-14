import type { OrderStatus } from '@/lib/dashboard-data'
import { cn } from '@/lib/utils'

const styles: Record<OrderStatus, string> = {
  Processing: 'bg-muted text-muted-foreground',
  Printing: 'bg-chart-4/15 text-chart-4',
  Shipped: 'bg-primary/15 text-primary',
  Delivered: 'bg-chart-3/15 text-chart-3',
  Cancelled: 'bg-destructive/10 text-destructive',
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
        styles[status],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  )
}
