// "How It Works" — 3 steps, horizontal, connected by a line.
// Keep it dead simple. The simpler this looks, the more trustworthy.

const STEPS = [
  {
    number: '01',
    title: 'Ask Your Business Question',
    desc: "Type in any business challenge you're facing — cashflow, team, sales, strategy, pricing, or growth.",
    example: '"How do I improve team accountability without micromanaging?"',
  },
  {
    number: '02',
    title: 'Get Structured Guidance',
    desc: 'BLUgo processes your question through Rahul Jain\'s coaching frameworks and delivers a clear, practical response.',
    example: 'Clear frameworks, practical steps, no generic advice.',
  },
  {
    number: '03',
    title: 'Apply & Move Forward',
    desc: 'Take the guidance, apply it to your specific business context, and make decisions with confidence.',
    example: 'Real outcomes. Real clarity. Real business progress.',
  },
]

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 lg:py-28 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="text-center mb-16">
          <span className="text-xs font-semibold text-blue-600 uppercase tracking-widest">
            How It Works
          </span>
          <h2 className="mt-3 text-3xl lg:text-4xl font-bold text-gray-900 tracking-tight">
            Three Steps to Business Clarity
          </h2>
          <p className="mt-4 text-gray-500 max-w-xl mx-auto text-base">
            No setup. No learning curve. Ask a question and get structured, actionable guidance immediately.
          </p>
        </div>

        {/* Steps */}
        <div className="grid md:grid-cols-3 gap-8 relative">

          {/* Connecting line — only visible on desktop */}
          <div className="hidden md:block absolute top-10 left-1/4 right-1/4 h-px bg-blue-200 z-0" />

          {STEPS.map((step, i) => (
            <div key={step.number} className="relative z-10 text-center md:text-left">

              {/* Step number circle */}
              <div className="inline-flex items-center justify-center w-12 h-12 bg-blue-600 text-white rounded-full text-sm font-bold mb-5 shadow-md">
                {step.number}
              </div>

              <h3 className="text-lg font-bold text-gray-900 mb-2">{step.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed mb-4">{step.desc}</p>

              {/* Example pill */}
              <div className="bg-white border border-gray-200 rounded-lg px-4 py-3 text-xs text-gray-600 italic shadow-sm">
                {step.example}
              </div>

            </div>
          ))}
        </div>

      </div>
    </section>
  )
}
