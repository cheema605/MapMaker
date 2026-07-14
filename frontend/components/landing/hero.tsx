import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Star, Truck } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-2">
        <div className="flex flex-col items-start gap-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
            <Truck className="size-3.5 text-primary" />
            Printed & delivered worldwide
          </span>

          <h1 className="text-balance font-serif text-5xl leading-[1.05] tracking-tight sm:text-6xl md:text-7xl">
            Turn any place into a poster worth framing
          </h1>

          <p className="max-w-md text-pretty text-lg leading-relaxed text-muted-foreground">
            Design a custom map of the places that matter most. Choose your
            colors, style, and size, then we print it on museum-quality paper and
            ship it to your door.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button size="lg" nativeButton={false} render={<Link href="/dashboard/create" />}>
              Create your map
              <ArrowRight className="size-4" data-icon="inline-end" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              nativeButton={false}
              render={<a href="#showcase">Browse designs</a>}
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <div className="flex items-center gap-0.5 text-primary">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="size-4 fill-current" />
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">12,000+</span> posters
              printed and shipped
            </p>
          </div>
        </div>

        <div className="relative">
          <div className="absolute -inset-4 -z-10 rounded-3xl bg-accent/60" />
          <div className="overflow-hidden rounded-2xl border border-border shadow-2xl shadow-black/5">
            <Image
              src="/posters/hero-map-poster.png"
              alt="Framed custom map poster on a wall in a modern living room"
              width={720}
              height={860}
              priority
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
