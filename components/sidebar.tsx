'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, useRef, useEffect } from 'react'
import {
  LayoutGrid,
  Cable,
  CircleDot,
  Database,
  BarChart3,
  Workflow,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  CircleHelp,
  Radio,
  GitFork,
  Play,
  Server,
  Search,
  List,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSidebar } from './sidebar-context'

/* ─── App definitions ─────────────────────────────────────── */

type App = {
  id: string
  label: string
  Icon: React.ElementType
  nav: { href: string; label: string; Icon: React.ElementType }[]
}

const apps: App[] = [
  {
    id: 'mlops',
    label: 'MLOps',
    Icon: GitFork,
    nav: [
      { href: '/', label: '개요', Icon: LayoutGrid },
      { href: '/robots', label: '로봇 연결', Icon: Cable },
      { href: '/data-collection', label: '데이터 수집', Icon: CircleDot },
      { href: '/datasets', label: '데이터셋', Icon: Database },
      { href: '/training', label: '모델 학습', Icon: BarChart3 },
      { href: '/inference', label: '모델 추론', Icon: Workflow },
    ],
  },
  {
    id: 'control',
    label: '관제',
    Icon: Radio,
    nav: [
      { href: '/control', label: '실시간 현황', Icon: Radio },
      { href: '/control/robots', label: '로봇 목록', Icon: Cable },
      { href: '/control/playback', label: '재생', Icon: Play },
      { href: '/control/nodes', label: '수집 노드', Icon: Server },
    ],
  },
  {
    id: 'bigdata',
    label: 'BigData',
    Icon: Database,
    nav: [
      { href: '/bigdata', label: '데이터 개요', Icon: LayoutGrid },
      { href: '/bigdata/episodes', label: '에피소드', Icon: Play },
      { href: '/bigdata/datasets', label: '데이터셋', Icon: Database },
      { href: '/bigdata/nodes', label: '수집 노드', Icon: Server },
      { href: '/bigdata/search', label: '데이터 탐색', Icon: Search },
      { href: '/bigdata/logs', label: '이벤트 로그', Icon: List },
    ],
  },
]

/* ─── Sidebar ─────────────────────────────────────────────── */

export function Sidebar() {
  const pathname = usePathname()
  const { collapsed, toggle } = useSidebar()
  const [activeAppId, setActiveAppId] = useState('mlops')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const activeApp = apps.find((a) => a.id === activeAppId) ?? apps[0]

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href)

  // close dropdown on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-30 flex flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-in-out overflow-hidden',
        collapsed ? 'w-14' : 'w-56',
      )}
    >
      {/* Header */}
      <div className="flex h-14 shrink-0 items-center justify-between px-3">
        {!collapsed && (
          <span className="select-none truncate text-[13px] font-bold tracking-wide text-foreground">
            ARMY-ROBOT
          </span>
        )}
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? '사이드바 열기' : '사이드바 닫기'}
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground',
            collapsed && 'mx-auto',
          )}
        >
          {collapsed ? (
            <PanelLeftOpen className="size-4" aria-hidden />
          ) : (
            <PanelLeftClose className="size-4" aria-hidden />
          )}
        </button>
      </div>

      {/* App switcher */}
      <div className="shrink-0 px-2 pb-2" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setDropdownOpen((v) => !v)}
          className={cn(
            'flex w-full items-center rounded-lg bg-accent px-2.5 py-2 text-[13px] font-semibold text-accent-foreground transition-colors hover:bg-accent/80',
            collapsed ? 'justify-center' : 'justify-between gap-2',
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            <activeApp.Icon className="size-4 shrink-0 text-primary" aria-hidden />
            {!collapsed && <span className="truncate">{activeApp.label}</span>}
          </span>
          {!collapsed && (
            <ChevronDown
              className={cn('size-4 shrink-0 transition-transform duration-150', dropdownOpen && 'rotate-180')}
              aria-hidden
            />
          )}
        </button>

        {/* Dropdown */}
        {dropdownOpen && (
          <div
            className={cn(
              'absolute z-50 mt-1 overflow-hidden rounded-xl border border-border bg-card shadow-lg',
              collapsed
                ? 'left-16 top-14 w-44'
                : 'left-2 right-2 top-auto',
            )}
          >
            {apps.map((app) => {
              const active = app.id === activeAppId
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => {
                    setActiveAppId(app.id)
                    setDropdownOpen(false)
                  }}
                  className={cn(
                    'flex w-full items-center justify-between gap-2.5 px-3.5 py-2.5 text-[13px] transition-colors hover:bg-secondary',
                    active ? 'font-semibold text-primary' : 'text-foreground',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <app.Icon
                      className={cn('size-4 shrink-0', active ? 'text-primary' : 'text-muted-foreground')}
                      aria-hidden
                    />
                    {app.label}
                  </span>
                  {active && (
                    <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2 py-1">
        <ul className="space-y-0.5">
          {activeApp.nav.map((item) => {
            const active = isActive(item.href)
            const Icon = item.Icon
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    'flex items-center rounded-lg px-2.5 py-2 text-[13px] transition-colors',
                    collapsed ? 'justify-center' : 'gap-2.5',
                    active
                      ? 'bg-accent font-medium text-accent-foreground'
                      : 'text-sidebar-foreground hover:bg-secondary hover:text-foreground',
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden />
                  {!collapsed && item.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className="shrink-0 border-t border-sidebar-border px-3 py-3">
        <div
          className={cn(
            'flex items-center gap-2 text-[13px] text-muted-foreground',
            collapsed && 'justify-center',
          )}
        >
          <CircleHelp className="size-4 shrink-0" aria-hidden />
          {!collapsed && '정준서'}
        </div>
      </div>
    </aside>
  )
}
