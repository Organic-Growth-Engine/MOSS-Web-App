import type { Metadata } from "next"
import { Figtree } from "next/font/google"

import { Providers } from "@/components/providers"
import { brand } from "@/config/brand"
import "./globals.css"

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: { default: brand.displayName, template: `%s · ${brand.displayName}` },
  description: "Plan, create and publish to every platform from one place.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${figtree.variable} h-full`}>
      <body className="min-h-full bg-background">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
