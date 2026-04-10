// "Why BLUgo" section — 4 value proposition cards.
// Each card addresses a real pain point of a business owner.

const VALUES = [
  {
    icon: (
      <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    title: 'Practical Answers, Not Theory',
    desc: "BLUgo doesn't give you textbook answers. Every response is grounded in real business scenarios — the kind that actually shows up on Monday morning.",
  },
  {
    icon: (
      <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    title: 'Clarity for Decision Making',
    desc: 'Stop second-guessing. BLUgo helps you structure your thinking, evaluate options, and arrive at decisions with clarity and confidence.',
  },
  {
    icon: (
      <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      </svg>
    ),
    title: 'Rooted in Proven Systems',
    desc: "Rahul Jain's frameworks have been tested across 10,000+ businesses and 50+ industries. BLUgo carries that institutional knowledge into every conversation.",
  },
  {
    icon: (
      <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    title: 'Available 24 / 7',
    desc: 'Business problems don\'t wait for office hours. BLUgo is always available — when you need to think through a problem at 11 PM, it\'s ready.',
  },
]

export default function WhyBLUgo() {
  return (
    <section id="why-blugo" className="py-20 lg:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="text-center mb-14">
          <span className="text-xs font-semibold text-blue-600 uppercase tracking-widest">
            Why BLUgo
          </span>
          <h2 className="mt-3 text-3xl lg:text-4xl font-bold text-gray-900 tracking-tight">
            Business Guidance That Actually Moves the Needle
          </h2>
          <p className="mt-4 text-gray-500 max-w-xl mx-auto text-base">
            Most tools give you information. BLUgo gives you direction.
          </p>
        </div>

        {/* Cards grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {VALUES.map(v => (
            <div
              key={v.title}
              className="bg-slate-50 rounded-xl border border-gray-100 p-6 hover:shadow-md hover:border-blue-100 transition-all duration-200"
            >
              <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center mb-4">
                {v.icon}
              </div>
              <h3 className="font-semibold text-gray-900 mb-2 text-base leading-snug">{v.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{v.desc}</p>
            </div>
          ))}
        </div>

      </div>
    </section>
  )
}
