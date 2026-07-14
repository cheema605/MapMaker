import Image from 'next/image'

const posters = [
  { src: '/posters/poster-cream.png', city: 'Lisbon', style: 'Cream Terracotta' },
  { src: '/posters/poster-navy.png', city: 'New York', style: 'Midnight Navy' },
  { src: '/posters/poster-sage.png', city: 'Kyoto', style: 'Sage Garden' },
  { src: '/posters/poster-mono.png', city: 'Berlin', style: 'Mono Black' },
]

export function Showcase() {
  return (
    <section id="showcase" className="border-t border-border bg-secondary/40">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="text-sm font-medium uppercase tracking-widest text-primary">
            The gallery
          </span>
          <h2 className="text-balance font-serif text-4xl tracking-tight sm:text-5xl">
            One map, endless styles
          </h2>
          <p className="max-w-xl text-pretty text-muted-foreground">
            Every design is fully customizable. Start from a curated style and
            make it yours with your own palette, labels, and framing.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {posters.map((poster) => (
            <figure key={poster.city} className="group flex flex-col gap-3">
              <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-shadow group-hover:shadow-lg">
                <Image
                  src={poster.src || '/placeholder.svg'}
                  alt={`${poster.city} map poster in ${poster.style} style`}
                  width={400}
                  height={500}
                  className="aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <figcaption className="flex items-center justify-between px-1">
                <span className="font-medium">{poster.city}</span>
                <span className="text-sm text-muted-foreground">{poster.style}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
