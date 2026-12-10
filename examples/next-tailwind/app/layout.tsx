import './globals.css'
import { DevTools } from './dev-tools'

export const metadata = { title: 'redlines · Next + Tailwind' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-neutral-50 font-sans text-neutral-900">
        {children}
        <DevTools />
      </body>
    </html>
  )
}
