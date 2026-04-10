// Landing page — assembles all section components in order.
// This is a Server Component (no 'use client') — it's purely composition.
// Each section is independently testable and reusable.

import Navbar from '@/components/Navbar'
import HeroSection from '@/components/HeroSection'
import WhatIsBLUgo from '@/components/WhatIsBLUgo'
import WhyBLUgo from '@/components/WhyBLUgo'
import HowItWorks from '@/components/HowItWorks'
import Testimonials from '@/components/Testimonials'
import RahulSection from '@/components/RahulSection'
import CTASection from '@/components/CTASection'
import Footer from '@/components/Footer'

export default function LandingPage() {
  return (
    <main>
      <Navbar />
      <HeroSection />
      <WhatIsBLUgo />
      <WhyBLUgo />
      <HowItWorks />
      <Testimonials />
      <RahulSection />
      <CTASection />
      <Footer />
    </main>
  )
}
