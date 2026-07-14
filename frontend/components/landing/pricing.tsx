import Link from 'next/link'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const tiers = [
  {
    name: 'Small',
    size: '30 × 40 cm',
    price: 39,
    features: ['Digital + printed poster', '200gsm archival matte', 'All color styles', 'Free digital download'],
    popular: false,
  },
  {
    name: 'Medium',
    size: '50 × 70 cm',
    price: 59,
    features: ['Everything in Small', 'Premium giclée print', 'Optional oak / black frame', 'Priority production'],
    popular: true,
  },
  {
    name: 'Large',
    size: '61 × 91 cm',
    price: 89,
    features: ['Everything in Medium', 'Gallery-grade fine art paper', 'Free framing upgrade', 'Express tracked delivery'],
    popular: false,
  },
]

export function Pricing() {
  return (
    <section id="pricing" className="border-t border-border">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="text-sm font-medium uppercase tracking-widest text-primary">
            Sizes & pricing
          </span>
          <h2 className="text-balance font-serif text-4xl tracking-tight sm:text-5xl">
            One price, print and delivery included
          </h2>
          <p className="max-w-xl text-pretty text-muted-foreground">
            No subscriptions. Pay once and your framed-ready poster ships free.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {tiers.map((tier) => (
            <div
              key={tier.name}
              className={cn(
                'relative flex flex-col rounded-2xl border bg-card p-6',
                tier.popular
                  ? 'border-primary shadow-xl shadow-primary/5'
                  : 'border-border',
              )}
            >
              {tier.popular && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                  Most popular
                </span>
              )}
              <div className="flex flex-col gap-1">
                <h3 className="text-lg font-semibold">{tier.name}</h3>
                <p className="text-sm text-muted-foreground">{tier.size}</p>
              </div>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="font-serif text-5xl">${tier.price}</span>
                <span className="text-sm text-muted-foreground">/ poster</span>
              </div>
              <ul className="mt-6 flex flex-col gap-3">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span className="text-muted-foreground">{f}</span>
                  </li>
                ))}
              </ul>
              <Button
                size="lg"
                variant={tier.popular ? 'default' : 'outline'}
                className="mt-8 w-full"
                nativeButton={false}
                render={<Link href="/dashboard">Choose {tier.name}</Link>}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
