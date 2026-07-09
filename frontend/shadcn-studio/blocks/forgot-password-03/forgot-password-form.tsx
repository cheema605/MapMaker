'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { api } from '@/lib/api'
import { toast } from 'sonner'

const ForgotPasswordForm = () => {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    try {
      await api.post('auth/forgot-password', { email })
      const msg = 'If an account exists, a reset link was sent.'
      setMessage(msg)
      toast.success(msg)
    } catch (err: any) {
      const msg = 'If an account exists, a reset link was sent.'
      setMessage(msg)
      toast.success(msg) // We show success normally for privacy, but we could show error if backend specifically throws
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className='space-y-4' onSubmit={handleSubmit}>
      {/* Email */}
      <div className='space-y-1'>
        <Label className='leading-5' htmlFor='userEmail'>
          Email address*
        </Label>
        <Input value={email} onChange={e => setEmail(e.target.value)} type='email' id='userEmail' placeholder='Enter your email address' required />
      </div>

      <Button className='w-full' type='submit' disabled={loading}>
        {loading ? 'Sending...' : 'Send Reset Link'}
      </Button>

      {message && <p className='text-sm text-muted-foreground'>{message}</p>}
    </form>
  )
}

export default ForgotPasswordForm
