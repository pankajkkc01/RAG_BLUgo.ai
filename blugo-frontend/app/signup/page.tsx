'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { mockSignup } from '@/lib/auth'

// Signup page — same card layout as login for consistency.
// After signup → redirect to /plans (plan selection).
//
// TO WIRE REAL BACKEND:
// Replace mockSignup() with api.signup() from lib/api.ts.

export default function SignupPage() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
    setError('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const result = await mockSignup(form.name, form.email, form.phone, form.password)

    if (result.success) {
      router.push('/plans')
    } else {
      setError(result.error || 'Signup failed. Please try again.')
    }
    setLoading(false)
  }

  const fields = [
    { id: 'name', label: 'Full name', type: 'text', placeholder: 'Rahul Sharma', autocomplete: 'name' },
    { id: 'email', label: 'Email address', type: 'email', placeholder: 'you@company.com', autocomplete: 'email' },
    { id: 'phone', label: 'Phone number', type: 'tel', placeholder: '+91 98765 43210', autocomplete: 'tel' },
    { id: 'password', label: 'Create password', type: 'password', placeholder: 'Minimum 6 characters', autocomplete: 'new-password' },
  ]

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-12">

      {/* Logo */}
      <Link href="/" className="flex items-center gap-2 mb-8">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
          <span className="text-white font-bold text-sm">B</span>
        </div>
        <span className="text-xl font-bold text-gray-900">
          BLU<span className="text-blue-600">go</span>
        </span>
      </Link>

      {/* Card */}
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl shadow-sm p-8">

        <div className="mb-7 text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Create your account</h1>
          <p className="text-sm text-gray-500">Start your business advisory journey — free</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {fields.map(field => (
            <div key={field.id}>
              <label className="block text-sm font-medium text-gray-700 mb-1.5" htmlFor={field.id}>
                {field.label}
              </label>
              <input
                id={field.id}
                name={field.id}
                type={field.type}
                autoComplete={field.autocomplete}
                required
                value={form[field.id as keyof typeof form]}
                onChange={handleChange}
                placeholder={field.placeholder}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
            </div>
          ))}

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg px-4 py-3">
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed text-sm"
          >
            {loading ? 'Creating account…' : 'Create Account — Free'}
          </button>

          <p className="text-center text-xs text-gray-400">
            By signing up you agree to our{' '}
            <a href="#" className="underline">Terms of Service</a> and{' '}
            <a href="#" className="underline">Privacy Policy</a>
          </p>

        </form>

        <p className="mt-6 text-center text-sm text-gray-500">
          Already have an account?{' '}
          <Link href="/login" className="text-blue-600 font-medium hover:underline">
            Log in
          </Link>
        </p>
      </div>

      <Link href="/" className="mt-6 text-xs text-gray-400 hover:text-gray-600 transition-colors">
        ← Back to BLUgo
      </Link>

    </div>
  )
}
