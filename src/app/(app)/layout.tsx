import { AppSidebar } from "@/components/layout/app-sidebar"
import { AppTopbar, MobileHeader, MobileTabBar } from "@/components/layout/app-header"
import { AuthGuard } from "@/components/auth/auth-guard"

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh lg:pl-64">
      <a
        href="#main"
        className="sr-only z-50 rounded-xl bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <AppSidebar />
      <AppTopbar />
      <MobileHeader />
      <main
        id="main"
        className="mx-auto w-full max-w-[1600px] px-4 pt-5 pb-28 sm:px-6 lg:px-7 lg:pt-3 lg:pb-8"
      >
        <AuthGuard>{children}</AuthGuard>
      </main>
      <MobileTabBar />
    </div>
  )
}
