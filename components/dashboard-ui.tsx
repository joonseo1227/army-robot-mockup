'use client'

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function PageHeader({
  title,
  actions,
}: {
  title: string
  actions?: ReactNode
}) {
  return (
    <header className="mb-6 flex items-center justify-between">
      <h1 className="text-2xl font-bold tracking-tight text-foreground text-balance">
        {title}
      </h1>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </header>
  )
}

export function Card({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_0_rgb(0_0_0/0.03)]',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function StatCard({
  label,
  value,
  hint,
  hintTone = 'muted',
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
  hintTone?: 'muted' | 'success' | 'warning'
}) {
  return (
    <Card>
      <p className="text-[13px] text-muted-foreground">{label}</p>
      <p className="mt-2 text-3xl font-bold tracking-tight text-foreground">
        {value}
      </p>
      {hint ? (
        <div className="mt-2.5 flex items-center gap-1.5 text-xs">
          {hintTone !== 'muted' ? <StatusDot tone={hintTone} /> : null}
          <span
            className={cn(
              hintTone === 'success' && 'text-success',
              hintTone === 'warning' && 'text-warning',
              hintTone === 'muted' && 'text-muted-foreground',
            )}
          >
            {hint}
          </span>
        </div>
      ) : null}
    </Card>
  )
}

const toneClass: Record<string, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  muted: 'bg-muted-foreground/50',
  primary: 'bg-primary',
}

export function StatusDot({ tone = 'muted' }: { tone?: string }) {
  return (
    <span
      className={cn('inline-block size-2 shrink-0 rounded-full', toneClass[tone])}
      aria-hidden
    />
  )
}

export function StatusBadge({
  tone,
  children,
}: {
  tone: 'success' | 'warning' | 'muted'
  children: ReactNode
}) {
  const textClass =
    tone === 'success'
      ? 'text-success'
      : tone === 'warning'
        ? 'text-warning'
        : 'text-muted-foreground'
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[13px]', textClass)}>
      <StatusDot tone={tone} />
      {children}
    </span>
  )
}

export function PrimaryButton({
  children,
  className,
  onClick,
  disabled,
}: {
  children: ReactNode
  className?: string
  onClick?: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function OutlineButton({
  children,
  className,
  onClick,
  disabled,
}: {
  children: ReactNode
  className?: string
  onClick?: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs text-muted-foreground">{label}</span>
      {children}
    </label>
  )
}

export function TextInput({
  defaultValue,
  value,
  placeholder,
  className,
  disabled,
  onChange,
}: {
  defaultValue?: string
  value?: string
  placeholder?: string
  className?: string
  disabled?: boolean
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
}) {
  return (
    <input
      type="text"
      defaultValue={defaultValue}
      value={value}
      placeholder={placeholder}
      disabled={disabled}
      onChange={onChange}
      className={cn(
        'w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20',
        disabled && 'opacity-60 bg-muted/40 cursor-not-allowed border-dashed',
        className,
      )}
    />
  )
}

export function Select({
  options,
  defaultValue,
  className,
  disabled,
  onSelect,
}: {
  options: string[]
  defaultValue?: string
  className?: string
  disabled?: boolean
  onSelect?: (value: string) => void
}) {
  return (
    <div className={cn('relative', disabled && 'opacity-60 cursor-not-allowed', className)}>
      <select
        defaultValue={defaultValue}
        disabled={disabled}
        className={cn(
          'w-full appearance-none rounded-lg border border-input bg-card px-3 py-2 pr-9 text-sm text-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20',
          disabled && 'bg-muted/40 cursor-not-allowed border-dashed',
        )}
        onChange={(e) => onSelect?.(e.target.value)}
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <svg
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden
      >
        <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  )
}
