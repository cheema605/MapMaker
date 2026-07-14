import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function CallToAction() {
  return (
    <section className="border-t border-border bg-accent/50">
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-6 px-4 py-20 text-center sm:px-6 md:py-28">
        <h2 className="text-balance font-serif text-4xl tracking-tight sm:text-5xl md:text-6xl">
          Your favorite place deserves a spot on the wall
        </h2>
        <p className="max-w-xl text-pretty text-lg text-muted-foreground">
          Design your custom map poster today. Free shipping, 30-day returns, and
          a print you&apos;ll love guaranteed.
        </p>
        <Button size="lg" nativeButton={false} render={<Link href="/dashboard/create" />}>
          Start designing
          <ArrowRight className="size-4" data-icon="inline-end" />
        </Button>
      </div>
    </section>
  )
}
