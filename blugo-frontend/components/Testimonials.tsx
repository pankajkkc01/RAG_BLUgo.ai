// Testimonials + Trust Stats section
// Mock data used — wire real testimonials post-MVP

const TESTIMONIALS = [
  {
    name: 'Ankit Sharma',
    role: 'Founder, Logistics SME — Pune',
    quote:
      "I was stuck on a pricing decision for 3 months. BLUgo helped me think through it in one conversation. The clarity was immediate and practical.",
    initials: 'AS',
  },
  {
    name: 'Priya Mehta',
    role: 'Owner, Retail Chain — Mumbai',
    quote:
      "What I love about BLUgo is that it doesn't give me generic answers. It actually thinks through my specific situation. It feels like talking to a real business advisor.",
    initials: 'PM',
  },
  {
    name: 'Rajesh Gupta',
    role: 'MD, Manufacturing Unit — Delhi',
    quote:
      "I've used many tools. BLUgo is different because it's rooted in real business systems. The advice is structured, not just inspirational fluff.",
    initials: 'RG',
  },
]

const TRUST_STATS = [
  { value: '10,000+', label: 'Business Owners Coached' },
  { value: '15+', label: 'Years of Expertise' },
  { value: '50+', label: 'Industries Covered' },
  { value: '₹500 Cr+', label: 'Revenue Impact Generated' },
]

export default function Testimonials() {
  return (
    <section className="py-20 lg:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="text-center mb-14">
          <span className="text-xs font-semibold text-blue-600 uppercase tracking-widest">
            Trusted by Business Owners
          </span>
          <h2 className="mt-3 text-3xl lg:text-4xl font-bold text-gray-900 tracking-tight">
            What Entrepreneurs Are Saying
          </h2>
        </div>

        {/* Testimonial cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-16">
          {TESTIMONIALS.map(t => (
            <div
              key={t.name}
              className="bg-slate-50 border border-gray-100 rounded-2xl p-6 flex flex-col"
            >
              {/* Quote mark */}
              <div className="text-4xl text-blue-200 font-serif leading-none mb-3">"</div>

              <p className="text-gray-700 text-sm leading-relaxed flex-1 mb-6">{t.quote}</p>

              {/* Author */}
              <div className="flex items-center gap-3 pt-4 border-t border-gray-200">
                <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  {t.initials}
                </div>
                <div>
                  <div className="text-sm font-semibold text-gray-900">{t.name}</div>
                  <div className="text-xs text-gray-400">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Trust stats bar */}
        <div className="bg-blue-600 rounded-2xl p-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
            {TRUST_STATS.map(stat => (
              <div key={stat.label}>
                <div className="text-2xl lg:text-3xl font-extrabold text-white mb-1">
                  {stat.value}
                </div>
                <div className="text-sm text-blue-100">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  )
}
