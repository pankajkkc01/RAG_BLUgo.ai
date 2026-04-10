import Link from 'next/link'

// Bottom CTA — last thing the visitor sees before footer.
// Reinforce the value, give one clear action.

export default function CTASection() {
  return (
    <section id="plans" className="py-20 lg:py-28 bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">

        <span className="text-xs font-semibold text-blue-600 uppercase tracking-widest">
          Get Started Today
        </span>
        <h2 className="mt-3 text-3xl lg:text-4xl font-bold text-gray-900 tracking-tight mb-5">
          Your Business Questions Deserve<br className="hidden sm:block" />
          <span className="text-blue-600"> Real Answers</span>
        </h2>
        <p className="text-gray-500 text-base leading-relaxed mb-10 max-w-xl mx-auto">
          Stop guessing. Stop waiting for the right moment to get guidance.
          BLUgo is available now — free to start, no credit card required.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/signup"
            className="inline-flex justify-center items-center px-8 py-3.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors shadow-md text-base"
          >
            Start Free — Begin Now
          </Link>
          <Link
            href="/login"
            className="inline-flex justify-center items-center px-8 py-3.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:border-blue-600 hover:text-blue-600 transition-colors text-base"
          >
            Already have an account? Log In
          </Link>
        </div>

        {/* Reassurance line */}
        <p className="mt-8 text-xs text-gray-400">
          Free plan · No credit card · Cancel anytime
        </p>

      </div>
    </section>
  )
}
