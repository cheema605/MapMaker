'use client'

import { useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

import { EyeIcon, EyeOffIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'

const GOOGLE_AUTH_URL = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/auth/google`

const GoogleIcon = () => (
  <svg
    xmlns='http://www.w3.org/2000/svg'
    viewBox='0 0 24 24'
    className='size-5'
    aria-hidden='true'
  >
    <path
      d='M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z'
      fill='#4285F4'
    />
    <path
      d='M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z'
      fill='#34A853'
    />
    <path
      d='M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z'
      fill='#FBBC05'
    />
    <path
      d='M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z'
      fill='#EA4335'
    />
  </svg>
)

const RegisterForm = () => {
  const [isVisible, setIsVisible] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { register, user } = useAuth()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await register(name, email, password)
      toast.success('Registration successful! Please check your email.')
      // If register produced an authenticated user (token returned), send them to dashboard.
      if (user) {
        router.push('/dashboard')
      }
    } catch (err: any) {
      setError(err.message || 'Registration failed')
      toast.error(err.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSignUp = () => {
    const searchParams = new URLSearchParams(window.location.search)
    const redirect = searchParams.get('redirect')
    const code = searchParams.get('code')
    
    let googleUrl = GOOGLE_AUTH_URL
    if (redirect) {
      const stateObj = { redirect, code }
      const stateStr = encodeURIComponent(JSON.stringify(stateObj))
      googleUrl = `${GOOGLE_AUTH_URL}?state=${stateStr}`
    }
    
    window.location.href = googleUrl
  }

  return (
    <div className='space-y-4'>
      {/* Google Sign Up */}
      <Button
        type='button'
        variant='outline'
        className='w-full gap-3 font-medium cursor-pointer'
        onClick={handleGoogleSignUp}
        id='google-signup-btn'
      >
        <GoogleIcon />
        Continue with Google
      </Button>

      {/* Divider */}
      <div className='relative flex items-center gap-3'>
        <Separator className='flex-1' />
        <span className='text-muted-foreground text-xs'>or</span>
        <Separator className='flex-1' />
      </div>

      {/* Email / Password form */}
      <form className='space-y-4' onSubmit={handleSubmit}>
        {/* Name */}
        <div className='space-y-1'>
          <Label className='leading-5' htmlFor='username'>
            Name*
          </Label>
          <Input
            type='text'
            id='username'
            placeholder='Enter your name'
            value={name}
            onChange={e => setName(e.target.value)}
            required
          />
        </div>

        {/* Email */}
        <div className='space-y-1'>
          <Label className='leading-5' htmlFor='userEmail'>
            Email address*
          </Label>
          <Input
            type='email'
            id='userEmail'
            placeholder='Enter your email address'
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />
        </div>

        {/* Password */}
        <div className='w-full space-y-1'>
          <Label className='leading-5' htmlFor='password'>
            Password*
          </Label>
          <div className='relative'>
            <Input
              id='password'
              type={isVisible ? 'text' : 'password'}
              placeholder='••••••••••••••••'
              className='pr-9'
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
            <Button
              type='button'
              variant='ghost'
              size='icon'
              onClick={() => setIsVisible(prevState => !prevState)}
              className='text-muted-foreground focus-visible:ring-ring/50 absolute inset-y-0 right-0 rounded-l-none hover:bg-transparent'
            >
              {isVisible ? <EyeOffIcon /> : <EyeIcon />}
              <span className='sr-only'>{isVisible ? 'Hide password' : 'Show password'}</span>
            </Button>
          </div>
        </div>

        {/* Loading and Error */}
        {error && <p className='text-destructive text-sm font-medium'>{error}</p>}

        <Button className='w-full' type='submit' disabled={loading}>
          {loading ? 'Registering...' : 'Sign up'}
        </Button>
      </form>
    </div>
  )
}

export default RegisterForm
