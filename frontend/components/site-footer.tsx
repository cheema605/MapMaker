import Link from 'next/link'
import { Compass } from 'lucide-react'

const groups = [
  {
    title: 'Product',
    links: ['Designs', 'Customize', 'Pricing', 'Gift cards'],
  },
  {
    title: 'Company',
    links: ['About', 'Sustainability', 'Careers', 'Press'],
  },
  {
    title: 'Support',
    links: ['Help center', 'Shipping & delivery', 'Returns', 'Contact'],
  },
]

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-secondary/40">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="flex flex-col gap-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Compass className="size-5" />
              </span>
              <span className="text-lg font-semibold tracking-tight">
                Meridian
              </span>
            </Link>
            <p className="max-w-xs text-sm text-muted-foreground">
              Custom map posters, thoughtfully designed and delivered to your
              door.
            </p>
          </div>

          {groups.map((group) => (
            <div key={group.title} className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold">{group.title}</h3>
              <ul className="flex flex-col gap-2">
                {group.links.map((link) => (
                  <li key={link}>
                    <a
                      href="#"
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} Meridian. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-foreground">Privacy</a>
            <a href="#" className="hover:text-foreground">Terms</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
