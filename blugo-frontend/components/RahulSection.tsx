import Image from 'next/image'

// Rahul Jain authority / credibility section.
// His photo anchors trust. The copy explains WHY BLUgo is different —
// it's not generic AI, it's built on his specific business systems.

const CREDENTIALS = [
  'Founder & CEO, Business Coaching India (BCI)',
  'Coached 10,000+ entrepreneurs across India',
  'Author of practical business growth frameworks',
  '15+ years of hands-on business mentoring',
  'Expert in profit, people, process & scale',
]

export default function RahulSection() {
  return (
    <section className="py-20 lg:py-28 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="grid lg:grid-cols-2 gap-14 items-center">

          {/* ── Left: Rahul's Photo ── */}
          <div className="flex justify-center lg:justify-start">
            <div className="relative">
              {/* Decorative background shape */}
              <div className="absolute inset-0 bg-blue-600 rounded-2xl translate-x-3 translate-y-3 opacity-10" />
              <div className="relative w-72 h-80 lg:w-80 lg:h-96 rounded-2xl overflow-hidden border-2 border-gray-200 shadow-xl bg-gray-100">
                <Image
                  src="/rj_sir.png"
                  alt="Rahul Jain — Founder, Business Coaching India"
                  fill
                  className="object-cover object-top"
                  priority
                />
              </div>
              {/* Floating badge */}
              <div className="absolute -bottom-4 -right-4 bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-lg">
                <div className="text-xs text-gray-400 font-medium">Founder</div>
                <div className="text-sm font-bold text-gray-900">Business Coaching India</div>
              </div>
            </div>
          </div>

          {/* ── Right: Authority Copy ── */}
          <div>
            <span className="text-xs font-semibold text-blue-600 uppercase tracking-widest">
              The Intelligence Behind BLUgo
            </span>
            <h2 className="mt-3 text-3xl lg:text-4xl font-bold text-gray-900 tracking-tight mb-5">
              Built on Rahul Jain's<br />
              <span className="text-blue-600">Coaching Systems</span>
            </h2>

            <p className="text-gray-600 text-base leading-relaxed mb-6">
              BLUgo is not a generic AI. It is powered by the same practical business
              frameworks that Rahul Jain has developed and refined over 15 years of
              coaching real businesses across India.
            </p>
            <p className="text-gray-600 text-base leading-relaxed mb-8">
              When you ask BLUgo a question, it doesn't search the internet or give
              random advice. It applies structured coaching methodologies to your
              specific business situation — the same systems that have helped thousands
              of entrepreneurs grow with clarity.
            </p>

            {/* Credentials */}
            <ul className="space-y-3">
              {CREDENTIALS.map(c => (
                <li key={c} className="flex items-start gap-3 text-sm text-gray-700">
                  <span className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </span>
                  {c}
                </li>
              ))}
            </ul>
          </div>

        </div>
      </div>
    </section>
  )
}
