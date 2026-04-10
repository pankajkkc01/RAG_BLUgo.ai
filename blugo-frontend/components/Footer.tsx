import Link from 'next/link'

const LINKS = {
  Product: ['How It Works', 'Features', 'Plans & Pricing', 'Changelog'],
  Company: ['About BLUgo', 'About Rahul Jain', 'Business Coaching India', 'Contact'],
  Legal: ['Privacy Policy', 'Terms of Service', 'Cookie Policy'],
}

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-10 mb-12">

          {/* Brand column */}
          <div className="col-span-2 lg:col-span-1">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">B</span>
              </div>
              <span className="text-xl font-bold text-white tracking-tight">
                BLU<span className="text-blue-400">go</span>
              </span>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed mb-4">
              AI-powered business advisory built on Rahul Jain's proven coaching frameworks.
              Practical guidance for real business decisions.
            </p>
            <p className="text-xs text-gray-500">
              Powered by Business Coaching India
            </p>
          </div>

          {/* Link columns */}
          {Object.entries(LINKS).map(([category, items]) => (
            <div key={category}>
              <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">
                {category}
              </h4>
              <ul className="space-y-2.5">
                {items.map(item => (
                  <li key={item}>
                    <a
                      href="#"
                      className="text-sm text-gray-400 hover:text-white transition-colors"
                    >
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}

        </div>

        {/* Bottom bar */}
        <div className="border-t border-gray-800 pt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-xs text-gray-500">
            © {new Date().getFullYear()} BLUgo. All rights reserved.
          </p>
          <p className="text-xs text-gray-500">
            Built on{' '}
            <span className="text-blue-400 font-medium">Rahul Jain's Business Intelligence</span>
          </p>
        </div>

      </div>
    </footer>
  )
}
