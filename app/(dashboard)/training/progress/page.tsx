'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Play, CheckCircle2, ArrowRight, Workflow } from 'lucide-react'
import {
  PageHeader, Card, StatCard, OutlineButton, PrimaryButton,
} from '@/components/dashboard-ui'
import { LossChart } from '@/components/loss-chart'
import { cn } from '@/lib/utils'

interface ProgressData {
  phase: string
  policy: string
  dataset: string
  epoch: number
  totalEpochs: number
  loss: number
  checkpoint: number
  elapsedSecs: number
  progress: number
  remainingSecs: number
  trainLossHistory?: number[]
  valLossHistory?: number[]
  logs: string[]
  resources: { label: string; value: string; tone: string; pct: number }[]
}

function formatDuration(secs: number) {
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = secs % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

const toneClass: Record<string, string> = {
  warning: 'text-warning',
  primary: 'text-primary',
  success: 'text-success',
}

export default function TrainingProgressPage() {
  const router = useRouter()
  const [data, setData]               = useState<ProgressData | null>(null)
  const [showConfirm, setShowConfirm] = useState(false)
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null)

  async function fetchProgress() {
    const res = await fetch('/api/training/progress')
    const json = await res.json()
    setData(json)
    return json as ProgressData
  }

  async function tick() {
    const res = await fetch('/api/training/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'tick' }),
    })
    const json = await res.json()
    if (json.ok) {
      setData((prev) => (prev ? { ...prev, ...json.job } : prev))
      if (json.job.phase === 'done' || json.job.phase === 'idle') {
        if (tickRef.current) clearInterval(tickRef.current)
      }
    }
  }

  useEffect(() => {
    fetchProgress().then((d) => {
      if (d.phase === 'running') {
        tickRef.current = setInterval(tick, 1000)
      }
    })
    return () => {
      if (tickRef.current) clearInterval(tickRef.current)
    }
  }, [])

  async function confirmStop() {
    await fetch('/api/training/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'stop' }),
    })
    if (tickRef.current) clearInterval(tickRef.current)
    router.push('/training')
  }

  if (!data) {
    return (
      <div className="flex h-48 items-center justify-center">
        <span className="text-sm text-muted-foreground">데이터 로드 중...</span>
      </div>
    )
  }

  // Idle Empty State
  if (data.phase === 'idle') {
    return (
      <>
        <PageHeader title="모델 학습 진행 상황" />
        <Card className="flex flex-col items-center justify-center py-16 text-center">
          <div className="size-12 rounded-full bg-secondary flex items-center justify-center text-muted-foreground mb-4">
            <Play className="size-6" />
          </div>
          <h2 className="text-base font-semibold text-foreground">현재 실행 중인 학습 작업이 없습니다</h2>
          <p className="mt-1 text-xs text-muted-foreground max-w-sm">
            수집된 데이터셋을 바탕으로 새로운 정책(ACT, Diffusion) 학습을 시작하세요.
          </p>
          <div className="mt-6">
            <Link href="/training">
              <PrimaryButton>
                <Play className="size-4" /> 새 학습 구성하기
              </PrimaryButton>
            </Link>
          </div>
        </Card>
      </>
    )
  }

  const isDone = data.phase === 'done'
  const modelName = `${data.policy} · ${data.dataset.split(' ·')[0]}`
  const checkpointName = `checkpoint ${data.checkpoint || 200}`

  return (
    <>
      {/* Confirm modal */}
      {showConfirm && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={() => setShowConfirm(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold text-foreground">학습을 종료하시겠습니까?</h3>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              현재 체크포인트({data.checkpoint})는 유지됩니다. 학습은 나중에 재개할 수 있습니다.
            </p>
            <div className="mt-5 flex gap-2">
              <OutlineButton className="flex-1 justify-center" onClick={() => setShowConfirm(false)}>
                계속 학습
              </OutlineButton>
              <button
                onClick={confirmStop}
                className="flex-1 rounded-lg bg-destructive px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-destructive/90"
              >
                종료
              </button>
            </div>
          </div>
        </div>
      )}

      <PageHeader
        title={`${data.policy} 정책 학습 (${isDone ? '완료' : '진행 중'})`}
        actions={
          <div className="flex gap-2">
            {isDone && (
              <Link href={`/inference?model=${encodeURIComponent(modelName)}&checkpoint=${encodeURIComponent(checkpointName)}`}>
                <PrimaryButton>
                  <Workflow className="size-4" /> 로봇에서 추론 실행하기
                </PrimaryButton>
              </Link>
            )}
            <OutlineButton onClick={() => setShowConfirm(true)}>
              {isDone ? '학습 목록으로' : '학습 종료'}
            </OutlineButton>
          </div>
        }
      />

      {/* Done Completion Pipeline Banner */}
      {isDone && (
        <div className="mb-4 rounded-xl border border-success/30 bg-success/10 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-full bg-success/20 flex items-center justify-center text-success">
              <CheckCircle2 className="size-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">학습 완료! 최종 모델 가중치가 저장되었습니다.</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                체크포인트 <span className="font-mono font-medium text-foreground">{checkpointName}</span> 가 추론 목록에 등록되었습니다.
              </p>
            </div>
          </div>
          <Link href={`/inference?model=${encodeURIComponent(modelName)}&checkpoint=${encodeURIComponent(checkpointName)}`}>
            <PrimaryButton className="py-2 text-xs">
              추론 세션 시작 <ArrowRight className="size-3.5" />
            </PrimaryButton>
          </Link>
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="진행률"
          value={`${data.progress}%`}
          hint={`Epoch ${data.epoch} / ${data.totalEpochs}`}
          hintTone={isDone ? 'success' : 'primary'}
        />
        <StatCard
          label="현재 Loss"
          value={data.loss.toFixed(3)}
          hint={`최저 ${(Math.min(...(data.trainLossHistory || [data.loss]))).toFixed(3)}`}
        />
        <StatCard
          label="경과 시간"
          value={formatDuration(data.elapsedSecs)}
          hint={isDone ? '학습 완료' : `예상 남은 시간 ${formatDuration(data.remainingSecs)}`}
        />
        <StatCard
          label="체크포인트"
          value={String(data.checkpoint)}
          hint="자동 저장됨"
          hintTone="success"
        />
      </div>

      <Card className="mb-4">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-sm font-semibold text-foreground">실시간 학습 Loss 곡선</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Training loss & Validation loss (총 {data.trainLossHistory?.length ?? 0} 에폭 기록)
            </p>
          </div>
          <span className="font-mono text-2xl font-bold text-foreground">{data.loss.toFixed(3)}</span>
        </div>
        <LossChart
          trainHistory={data.trainLossHistory}
          valHistory={data.valLossHistory}
        />
        <div className="mt-3 flex items-center gap-5 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded bg-chart-1" aria-hidden /> Train Loss
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded bg-chart-2" aria-hidden /> Validation Loss
          </span>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-sm font-semibold text-foreground">시스템 리소스</h2>
          <dl className="space-y-3">
            {(data.resources || []).map((r) => (
              <div key={r.label} className="flex items-center justify-between">
                <dt className="text-[13px] text-muted-foreground">{r.label}</dt>
                <dd className={cn('font-mono text-[13px] font-medium', toneClass[r.tone] ?? 'text-foreground')}>
                  {r.value}
                </dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card>
          <h2 className="mb-4 text-sm font-semibold text-foreground">실시간 터미널 로그</h2>
          <ul className="space-y-2 max-h-48 overflow-y-auto">
            {(data.logs || []).slice(0, 8).map((log, i) => (
              <li
                key={i}
                className={cn(
                  'font-mono text-xs leading-relaxed transition-colors',
                  i === 0 ? 'text-foreground font-semibold' : 'text-muted-foreground',
                )}
              >
                {log}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  )
}
