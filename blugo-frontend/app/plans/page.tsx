'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getUser, logout } from '@/lib/auth'
import type { User } from '@/lib/auth'

// Plan selection page — shown after login/signup.
// Three cards: Free (active), Gold (coming soon), Platinum (coming soon).
//
// WHY a separate plans page instead of embedding in chat?
// - Separates the "what plan are you on" decision from the "let's chat" experience.
// - Post-MVP: this is where Stripe payment will be embedded.
// - Clean routing: /plans → /chat is a clear user journey step.

const PLANS = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Start your business advisory journey',
    price: '₹0',
    period: 'forever',
    features: [
      '50 AI messages per month',
      'Text-based guidance',
      'Core business frameworks',
      '3 conversation threads',
      'Email support',
    ],
    cta: 'Start for Free',
    active: true,
    badge: null,
    highlight: false,
  },
  {
    id: 'gold',
    name: 'Gold',
    tagline: 'For business owners serious about growth',
    price: '₹4,999',
    period: 'per month',
    features: [
      '500 AI messages per month',
      'Voice response enabled',
      'Priority AI processing',
      '20 conversation threads',
      'Advanced business frameworks',
      'Priority support',
    ],
    cta: 'Coming Soon',
    active: false,
    badge: 'Most Popular',
    highlight: true,
  },
  {
    id: 'platinum',
    name: 'Platinum',
    tagline: 'Unlimited access for high-performance businesses',
    price: '₹14,999',
    period: 'per month',
    features: [
      'Unlimited AI messages',
      'Voice response enabled',
      'Unlimited threads',
      'All business domains',
      'Dedicated support',
      'Early feature access',
    ],
    cta: 'Coming Soon',
    active: false,
    badge: null,
    highlight: false,
  },
]

export default function PlansPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)

  // Auth guard — if not logged in, redirect to login
  useEffect(() => {
    const u = getUser()
    if (!u) {
      router.replace('/login')
    } else {
      setUser(u)
    }
  }, [router])

  function handlePlanSelect(planId: string, active: boolean) {
    if (!active) return  // Gold / Platinum do nothing for now
    if (planId === 'free') router.push('/chat')
  }

  function handleLogout() {
    logout()
    router.push('/')
  }

  if (!user) return null  // Rendering nothing while auth check runs

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Top bar */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">B</span>
            </div>
            <span className="text-xl font-bold text-gray-900">
              BLU<span className="text-blue-600">go</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">
              Hello, <span className="font-medium text-gray-900">{user.name}</span>
            </span>
            <button
              onClick={handleLogout}
              className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">

        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-3">Choose Your Plan</h1>
          <p className="text-gray-500 text-base max-w-lg mx-auto">
            Start for free and upgrade when you're ready for more. All plans powered by
            Rahul Jain's business coaching intelligence.
          </p>
        </div>

        {/* Plan cards */}
        <div className="grid md:grid-cols-3 gap-6">
          {PLANS.map(plan => (
            <div
              key={plan.id}
              className={`relative bg-white rounded-2xl border-2 p-7 flex flex-col transition-all duration-200 ${
                plan.highlight
                  ? 'border-blue-600 shadow-lg shadow-blue-100'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              {/* Badge */}
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-blue-600 text-white text-xs font-semibold px-3 py-1 rounded-full shadow-sm">
                    {plan.badge}
                  </span>
                </div>
              )}

              {/* Plan header */}
              <div className="mb-6">
                <h2 className="text-lg font-bold text-gray-900 mb-1">{plan.name}</h2>
                <p className="text-xs text-gray-400">{plan.tagline}</p>
              </div>

              {/* Price */}
              <div className="mb-6 pb-6 border-b border-gray-100">
                <span className="text-4xl font-extrabold text-gray-900">{plan.price}</span>
                <span className="text-sm text-gray-400 ml-1">/ {plan.period}</span>
              </div>

              {/* Features */}
              <ul className="space-y-3 mb-8 flex-1">
                {plan.features.map(f => (
                  <li key={f} className="flex items-center gap-2.5 text-sm text-gray-600">
                    <svg
                      className={`w-4 h-4 flex-shrink-0 ${
                        plan.active ? 'text-blue-600' : 'text-gray-300'
                      }`}
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>

              {/* CTA button */}
              <button
                onClick={() => handlePlanSelect(plan.id, plan.active)}
                disabled={!plan.active}
                className={`w-full py-3 rounded-lg text-sm font-semibold transition-colors ${
                  plan.active
                    ? plan.highlight
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }`}
              >
                {plan.cta}
              </button>

              {!plan.active && (
                <p className="text-center text-xs text-gray-400 mt-2">
                  Payment integration coming soon
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Reassurance */}
        <p className="text-center text-xs text-gray-400 mt-10">
          Free plan includes full access to BLUgo's core advisory capabilities.
          No credit card required to start.
        </p>

      </main>
    </div>
  )
}
