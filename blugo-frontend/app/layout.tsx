import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'BLUgo — AI Business Advisory',
  description: "Scale your business with clarity. Rahul Jain's coaching intelligence, delivered through AI.",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
