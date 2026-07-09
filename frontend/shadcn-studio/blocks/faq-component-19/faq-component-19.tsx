import { ArrowDownIcon, ArrowRightIcon } from 'lucide-react'
import Link from 'next/link'

import { Accordion as AccordionPrimitive } from 'radix-ui'

import { Accordion, AccordionContent, AccordionItem } from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { MotionPreset } from '@/components/ui/motion-preset'

import LogoVector from '@/assets/svg/logo-vector'

type FAQItem = {
  question: string
  answer: string
}

type FAQComponentProps = {
  faqItems: FAQItem[]
}

const FAQ = ({ faqItems }: FAQComponentProps) => {
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL

  return (
    <section className='py-8 sm:py-16 lg:py-24'>
      <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
        <div className='grid grid-cols-1 gap-8 md:gap-16 lg:grid-cols-2 lg:gap-24'>
          {/* Left Section - Support Card */}
          <div className='flex flex-col justify-start'>
            <div className='mb-12 space-y-4 sm:mb-16 lg:mb-24'>
              <MotionPreset fade slide={{ direction: 'down', offset: 50 }} transition={{ duration: 0.7 }}>
                <Badge className='border-primary px-3 py-1 text-sm [&>svg]:size-6' variant='outline'>
                  <LogoVector className='size-6 animate-spin animation-duration-[2s]' /> FAQ
                </Badge>
              </MotionPreset>
              <MotionPreset
                component='h2'
                className='text-2xl font-semibold md:text-3xl lg:text-4xl'
                fade
                slide={{ direction: 'down', offset: 50 }}
                delay={0.2}
                transition={{ duration: 0.7 }}
              >
                Have more questions?
              </MotionPreset>
              <MotionPreset fade slide={{ direction: 'down', offset: 50 }} delay={0.4} transition={{ duration: 0.7 }}>
                <p className='text-muted-foreground text-base leading-relaxed'>
                  AgentReady helps you optimize your website for the next generation of AI browser agents.
                  Explore our detailed guides and scoring breakdowns to get started.
                </p>
              </MotionPreset>
            </div>
            <MotionPreset fade slide={{ direction: 'down', offset: 50 }} delay={0.5} transition={{ duration: 0.7 }}>
              <Card>
                <CardContent className='space-y-6'>
                  <div className='space-y-2.5'>
                    <h3 className='text-xl font-medium md:text-2xl'>Can&apos;t find answers?</h3>
                    <p className='text-muted-foreground leading-relaxed'>
                      We&apos;re here to help you optimize your site for AI agents. Get in touch with our team
                      for technical assistance or directory inquiries anytime.
                    </p>
                  </div>

                  <Link
                    href={contactEmail ? `mailto:${contactEmail}` : '#'}
                    className="inline-flex items-center justify-center gap-2 bg-primary text-white font-bold py-3 px-6 rounded-xl hover:brightness-110 transition-all shadow-md shadow-primary/20 text-sm w-fit"
                  >
                    Contact us
                    <ArrowRightIcon className="size-4" />
                  </Link>
                </CardContent>
              </Card>
            </MotionPreset>
          </div>

          {/* Right Section - FAQ Accordion */}
          <MotionPreset fade slide={{ direction: 'down', offset: 50 }} delay={0.3} transition={{ duration: 0.7 }}>
            <Accordion type='single' collapsible className='space-y-5' defaultValue='item-0'>
              {faqItems.map((item, index) => (
                <MotionPreset
                  key={index}
                  fade
                  slide={{ direction: 'down', offset: 30 }}
                  delay={0.6 + index * 0.1}
                  transition={{ duration: 0.6 }}
                >
                  <AccordionItem
                    value={`item-${index}`}
                    className='bg-muted group hover:bg-primary/10 rounded-md border-0 transition-shadow duration-300'
                  >
                    <AccordionPrimitive.Header className='flex'>
                      <AccordionPrimitive.Trigger
                        data-slot='accordion-trigger'
                        className='focus-visible:border-ring focus-visible:ring-ring/50 [&[data-state=open]>svg]:text-primary-foreground [&[data-state=open]>svg]:bg-primary flex flex-1 items-center justify-between gap-4 rounded-md px-5 py-4 text-left text-base font-medium transition-all outline-none focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50 [&[data-state=open]>svg]:rotate-180'
                      >
                        {item.question}
                        <ArrowDownIcon className='text-primary bg-primary/10 group-hover:bg-primary/20 pointer-events-none size-7 shrink-0 rounded-md p-1.5 transition-all duration-200' />
                      </AccordionPrimitive.Trigger>
                    </AccordionPrimitive.Header>
                    <AccordionContent className='text-muted-foreground px-5 pb-4 text-base leading-relaxed'>
                      {item.answer}
                    </AccordionContent>
                  </AccordionItem>
                </MotionPreset>
              ))}
            </Accordion>
          </MotionPreset>
        </div>
      </div>
    </section>
  )
}

export default FAQ
