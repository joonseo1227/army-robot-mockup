'use client'

import type { ReactNode } from 'react'
import { Sidebar } from '@/components/sidebar'
import { SidebarProvider, useSidebar } from '@/components/sidebar-context'

function LayoutInner({ children }: { children: ReactNode }) {
  const { collapsed } = useSidebar()
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main
        className="transition-[padding-left] duration-200 ease-in-out"
        style={{ paddingLeft: collapsed ? 56 : 224 }}
      >
        <div className="mx-auto max-w-[1480px] px-6 lg:px-10 py-8">{children}</div>
      </main>
    </div>
  )
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <LayoutInner>{children}</LayoutInner>
    </SidebarProvider>
  )
}
