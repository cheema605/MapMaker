// Util Imports
import { cn } from '@/lib/utils'
import Image from 'next/image'

const Logo = ({ className }: { className?: string }) => {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <Image src='/logo.png' alt='Logo' width={32} height={32} className='size-8.5' />
      <span className='text-xl font-semibold'>Agent Ready</span>
    </div>
  )
}

export default Logo
