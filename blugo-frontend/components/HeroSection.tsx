import Link from 'next/link'

// Stats shown on the right side of the hero.
// These numbers reflect Rahul Jain's BCI track record.
const STATS = [
  { value: '10,000+', label: 'Business owners guided' },
  { value: '15+', label: 'Years of business expertise' },
  { value: '50+', label: 'Industries covered' },
  { value: '24/7', label: 'AI guidance, always on', dark: true },
]

export default function HeroSection() {
  return (
    <section className="pt-28 pb-20 lg:pt-36 lg:pb-28 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-center">

          {/* ── Left: Headline + CTAs ── */}
          <div>
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-100 text-blue-700 text-xs font-semibold px-3 py-1.5 rounded-full mb-7">
              <span className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-pulse" />
              AI-Powered Business Advisory
            </div>

            {/* Headline */}
            <h1 className="text-4xl lg:text-5xl font-extrabold text-gray-900 leading-tight mb-5 tracking-tight">
              Scale Your Business
              <br />
              <span className="text-blue-600">with Clarity & Confidence</span>
            </h1>

            {/* Subheadline */}
            <p className="text-lg text-gray-600 leading-relaxed mb-8 max-w-lg">
              BLUgo delivers Rahul Jain's proven business coaching frameworks through
              an intelligent AI advisor — practical guidance for real business decisions,
              available whenever you need it.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                href="/signup"
                className="inline-flex justify-center items-center px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
              >
                Start Free — No Credit Card
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex justify-center items-center px-6 py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:border-blue-600 hover:text-blue-600 transition-colors"
              >
                See How It Works →
              </a>
            </div>

            {/* Trust line */}
            <p className="mt-6 text-xs text-gray-400 font-medium tracking-wide uppercase">
              Trusted by entrepreneurs across India
            </p>
          </div>

          {/* ── Right: Stats Grid ── */}
          <div className="grid grid-cols-2 gap-4">
            {STATS.map(stat => (
              <div
                key={stat.value}
                className={`rounded-2xl p-6 border ${
                  stat.dark
                    ? 'bg-blue-600 border-blue-600'
                    : 'bg-slate-50 border-gray-100'
                }`}
              >
                <div
                  className={`text-3xl font-extrabold mb-1.5 ${
                    stat.dark ? 'text-white' : 'text-blue-600'
                  }`}
                >
                  {stat.value}
                </div>
                <div className={`text-sm ${stat.dark ? 'text-blue-100' : 'text-gray-500'}`}>
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>
    </section>
  )
}
