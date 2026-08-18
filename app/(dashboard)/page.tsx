'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, Play } from 'lucide-react'
import { PageHeader, Card, StatCard, PrimaryButton } from '@/components/dashboard-ui'
import { cn } from '@/lib/utils'

/* ─── Types ───────────────────────────────────────────────── */

interface StatInfo { value: string; hint: string }

interface OverviewData {
  stats: { robots: StatInfo; datasets: StatInfo; training: StatInfo; inference: StatInfo }
  activeTasks: { title: string; sub: string; value: string; href: string }[]
}

const defaultOverview: OverviewData = {
  stats: {
    robots:    { value: '4대', hint: '모두 정상 연결됨' },
    datasets:  { value: '4개', hint: 'LeRobot 3 · ROS Bag 1' },
    training:  { value: '0개', hint: '대기 중' },
    inference: { value: '0개', hint: '대기 중' },
  },
  activeTasks: [],
}

/* ─── Page ────────────────────────────────────────────────── */

export default function OverviewPage() {
  const [data, setData] = useState<OverviewData>(defaultOverview)

  useEffect(() => {
    fetch('/api/overview')
      .then((r) => {
        if (!r.ok) throw new Error('Network error')
        return r.json()
      })
      .then((res) => {
        if (res && res.stats) {
          setData(res)
        }
      })
      .catch((err) => {
        console.warn('API fetch fallback used:', err)
      })
  }, [])

  const { stats, activeTasks } = data

  return (
    <>
      <PageHeader title="MLOps 대시보드" />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="연결된 로봇"   value={stats.robots.value}    hint={stats.robots.hint}    hintTone="success"  />
        <StatCard label="데이터셋"      value={stats.datasets.value}  hint={stats.datasets.hint}                      />
        <StatCard label="학습 작업"     value={stats.training.value}  hint={stats.training.hint}  hintTone="warning"  />
        <StatCard label="추론 세션"     value={stats.inference.value} hint={stats.inference.hint}                     />
      </div>

      <Card className="p-0">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-foreground">진행 중인 작업</h2>
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
              {activeTasks.length}
            </span>
          </div>
        </div>

        {activeTasks.length > 0 ? (
          <ul>
            {activeTasks.map((task, i) => (
              <li
                key={task.title}
                className={cn(
                  i !== activeTasks.length - 1 && 'border-b border-border',
                )}
              >
                <Link
                  href={task.href}
                  className="group flex items-center justify-between px-5 py-4 transition-colors hover:bg-secondary/50"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="size-2 rounded-full bg-primary animate-pulse" />
                      <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                        {task.title}
                      </p>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground pl-4">{task.sub}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[13px] font-medium text-primary">
                      {task.value}
                    </span>
                    <ArrowRight className="size-3.5 text-muted-foreground opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0" aria-hidden />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-5 py-12 text-center">
            <CheckCircle2 className="size-8 text-muted-foreground mx-auto mb-2 opacity-50" />
            <p className="text-sm font-medium text-foreground">현재 실행 중인 작업이 없습니다</p>
            <p className="text-xs text-muted-foreground mt-1 mb-4">
              데이터 수집, 모델 학습 또는 추론을 시작하여 파이프라인을 실행하세요.
            </p>
            <div className="flex justify-center gap-2">
              <Link href="/data-collection">
                <PrimaryButton className="text-xs py-1.5">
                  <Play className="size-3" /> 데이터 수집 시작
                </PrimaryButton>
              </Link>
            </div>
          </div>
        )}
      </Card>
    </>
  )
}
