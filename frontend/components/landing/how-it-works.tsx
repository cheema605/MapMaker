import { MapPin, Palette, Package, Truck } from 'lucide-react'

const steps = [
  {
    icon: MapPin,
    title: 'Pick your place',
    description:
      'Search any city, street, or coordinate on earth. Center and zoom until it looks just right.',
  },
  {
    icon: Palette,
    title: 'Customize the design',
    description:
      'Choose colors, typography, labels, and size. Preview your poster live as you go.',
  },
  {
    icon: Package,
    title: 'We print it',
    description:
      'Museum-quality giclée printing on 200gsm archival matte paper, framed if you like.',
  },
  {
    icon: Truck,
    title: 'Delivered to you',
    description:
      'Tracked, protected shipping worldwide. Most orders arrive within 5–7 business days.',
  },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="border-t border-border bg-foreground text-background">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="text-sm font-medium uppercase tracking-widest text-primary">
            From screen to wall
          </span>
          <h2 className="text-balance font-serif text-4xl tracking-tight sm:text-5xl">
            Order in minutes, delivered to your door
          </h2>
        </div>

        <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, i) => (
            <div key={step.title} className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <step.icon className="size-5" />
                </span>
                <span className="font-mono text-sm text-background/50">
                  0{i + 1}
                </span>
              </div>
              <h3 className="text-lg font-semibold">{step.title}</h3>
              <p className="text-pretty leading-relaxed text-background/70">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
