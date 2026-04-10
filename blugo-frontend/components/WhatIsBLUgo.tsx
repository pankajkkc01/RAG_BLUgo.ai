// "What is BLUgo" section — answers the first question any visitor has:
// What is this? Who is it for? Why does it matter?

const WHO_FOR = [
  'Small and medium business owners',
  'Founders navigating growth challenges',
  'Entrepreneurs making high-stakes decisions',
  'Business leaders who want structured clarity',
]

const HIGHLIGHTS = [
  {
    icon: '🎯',
    title: 'Outcome-Focused Guidance',
    desc: 'Every answer is practical, actionable, and rooted in real business systems — not generic theory.',
  },
  {
    icon: '🧠',
    title: 'Built on Proven Frameworks',
    desc: "Trained on Rahul Jain's decade-tested business coaching methodologies used by 10,000+ entrepreneurs.",
  },
  {
    icon: '⚡',
    title: 'Instant, Structured Clarity',
    desc: 'Get clear, structured answers to your most complex business questions — in seconds, not days.',
  },
]

export default function WhatIsBLUgo() {
  return (
    <section id="what-is-blugo" className="py-20 lg:py-28 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Section label */}
        <div className="text-center mb-14">
          <span className="text-xs font-semibold text-blue-600 uppercase tracking-widest">
            What is BLUgo
          </span>
          <h2 className="mt-3 text-3xl lg:text-4xl font-bold text-gray-900 tracking-tight">
            Your AI Business Advisor,<br className="hidden sm:block" /> Always Available
          </h2>
          <p className="mt-4 text-gray-500 max-w-2xl mx-auto text-base leading-relaxed">
            BLUgo is an AI-powered business guidance platform built on practical,
            real-world coaching principles. It's not a generic chatbot — it's a
            structured advisory system designed specifically for business owners.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-12 items-start">

          {/* Left: Who is it for */}
          <div className="bg-white rounded-2xl border border-gray-200 p-8">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Who is BLUgo for?</h3>
            <p className="text-gray-500 text-sm mb-6">
              If you run a business and need clear answers — BLUgo is built for you.
            </p>
            <ul className="space-y-3">
              {WHO_FOR.map(item => (
                <li key={item} className="flex items-center gap-3 text-gray-700 text-sm">
                  <span className="w-5 h-5 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center flex-shrink-0">
                    <svg className="w-3 h-3 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </span>
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-8 pt-6 border-t border-gray-100">
              <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-3">
                What BLUgo is NOT
              </p>
              <p className="text-sm text-gray-500">
                BLUgo is not a generic AI assistant. It doesn't browse the internet or give
                random advice. It applies structured business frameworks to your specific
                situation — just like a seasoned business coach would.
              </p>
            </div>
          </div>

          {/* Right: Highlights */}
          <div className="space-y-4">
            {HIGHLIGHTS.map(h => (
              <div
                key={h.title}
                className="bg-white rounded-xl border border-gray-200 p-6 flex gap-4 items-start"
              >
                <div className="text-2xl flex-shrink-0">{h.icon}</div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-1 text-base">{h.title}</h4>
                  <p className="text-sm text-gray-500 leading-relaxed">{h.desc}</p>
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>
    </section>
  )
}
