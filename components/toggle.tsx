'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'

export function Toggle({
  label,
  defaultOn = false,
  disabled = false,
}: {
  label: string
  defaultOn?: boolean
  disabled?: boolean
}) {
  const [on, setOn] = useState(defaultOn)
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => !disabled && setOn((v) => !v)}
      className={cn('flex items-center gap-2.5', disabled && 'opacity-60 cursor-not-allowed')}
    >
      <span
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
          on ? 'bg-primary' : 'bg-border',
          disabled && 'opacity-70',
        )}
      >
        <span
          className={cn(
            'inline-block size-4 rounded-full bg-card shadow transition-transform',
            on ? 'translate-x-4' : 'translate-x-0.5',
          )}
        />
      </span>
      <span className="text-[13px] text-foreground">{label}</span>
    </button>
  )
}
