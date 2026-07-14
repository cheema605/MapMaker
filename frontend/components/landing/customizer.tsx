'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { Check, Frame, Palette, Type } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const styles = [
  { id: 'cream', name: 'Cream Terracotta', src: '/posters/poster-cream.png', swatch: 'oklch(0.58 0.15 42)' },
  { id: 'navy', name: 'Midnight Navy', src: '/posters/poster-navy.png', swatch: 'oklch(0.35 0.09 250)' },
  { id: 'sage', name: 'Sage Garden', src: '/posters/poster-sage.png', swatch: 'oklch(0.6 0.07 150)' },
  { id: 'mono', name: 'Mono Black', src: '/posters/poster-mono.png', swatch: 'oklch(0.2 0 0)' },
]

const sizes = ['30×40 cm', '50×70 cm', '61×91 cm']
const frames = ['No frame', 'Oak', 'Black', 'White']

export function Customizer() {
  const [style, setStyle] = useState(styles[0])
  const [size, setSize] = useState(sizes[1])
  const [frame, setFrame] = useState(frames[1])

  return (
    <section id="customize" className="border-t border-border">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <span className="text-sm font-medium uppercase tracking-widest text-primary">
              Make it yours
            </span>
            <h2 className="mt-3 text-balance font-serif text-4xl tracking-tight sm:text-5xl">
              A studio-grade editor, right in your browser
            </h2>
            <p className="mt-4 text-pretty text-muted-foreground">
              Search any location on earth, then fine-tune every detail until it
              feels like yours. No design skills required.
            </p>

            <div className="mt-8 flex flex-col gap-6">
              <div>
                <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                  <Palette className="size-4 text-primary" />
                  Color style
                </div>
                <div className="flex flex-wrap gap-2">
                  {styles.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setStyle(s)}
                      className={cn(
                        'flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors',
                        style.id === s.id
                          ? 'border-primary bg-accent text-accent-foreground'
                          : 'border-border hover:bg-muted',
                      )}
                    >
                      <span
                        className="size-3.5 rounded-full border border-black/10"
                        style={{ background: s.swatch }}
                      />
                      {s.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                  <Type className="size-4 text-primary" />
                  Size
                </div>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSize(s)}
                      className={cn(
                        'rounded-full border px-3 py-1.5 text-sm transition-colors',
                        size === s
                          ? 'border-primary bg-accent text-accent-foreground'
                          : 'border-border hover:bg-muted',
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                  <Frame className="size-4 text-primary" />
                  Frame
                </div>
                <div className="flex flex-wrap gap-2">
                  {frames.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFrame(f)}
                      className={cn(
                        'rounded-full border px-3 py-1.5 text-sm transition-colors',
                        frame === f
                          ? 'border-primary bg-accent text-accent-foreground'
                          : 'border-border hover:bg-muted',
                      )}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <Button
              size="lg"
              className="mt-8"
              nativeButton={false}
              render={<Link href="/dashboard/create">Open the editor</Link>}
            />
          </div>

          <div className="order-1 lg:order-2">
            <div className="mx-auto max-w-sm">
              <div
                className={cn(
                  'rounded-2xl bg-card p-4 shadow-2xl shadow-black/10 transition-all',
                  frame === 'No frame' && 'p-0 shadow-lg',
                  frame === 'Oak' && 'bg-[oklch(0.82_0.06_75)] p-5',
                  frame === 'Black' && 'bg-foreground p-5',
                  frame === 'White' && 'bg-card p-5',
                )}
              >
                <div className="overflow-hidden rounded-md border border-black/5">
                  <Image
                    key={style.id}
                    src={style.src || '/placeholder.svg'}
                    alt={`${style.name} map poster preview`}
                    width={400}
                    height={500}
                    className="aspect-[4/5] w-full object-cover"
                  />
                </div>
              </div>
              <div className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Check className="size-4 text-primary" />
                {style.name} · {size} · {frame}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
