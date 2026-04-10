'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

// WHY 'use client'?
// This component listens to the browser's scroll event.
// Scroll events only exist in the browser — not on the server.
// Any component that uses browser APIs (scroll, localStorage, window)
// must be marked 'use client'. Server components have no browser access.

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 bg-white transition-all duration-300 ${
        scrolled ? 'shadow-md' : 'border-b border-gray-100'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* ── Logo / Wordmark ── */}
          <Link href="/" className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-sm">
              <span className="text-white font-bold text-sm tracking-tight">B</span>
            </div>
            <span className="text-xl font-bold text-gray-900 tracking-tight">
              BLU<span className="text-blue-600">go</span>
            </span>
          </Link>

          {/* ── Nav Links (desktop) ── */}
          <div className="hidden md:flex items-center gap-8">
            {[
              { label: 'About', href: '#what-is-blugo' },
              { label: 'How It Works', href: '#how-it-works' },
              { label: 'Features', href: '#why-blugo' },
              { label: 'Plans', href: '#plans' },
            ].map(link => (
              <a
                key={link.label}
                href={link.href}
                className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors"
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* ── Auth Buttons ── */}
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden sm:block text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors px-3 py-2 rounded-lg"
            >
              Log In
            </Link>
            <Link
              href="/signup"
              className="text-sm font-semibold bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
            >
              Get Started
            </Link>
          </div>

        </div>
      </div>
    </nav>
  )
}
