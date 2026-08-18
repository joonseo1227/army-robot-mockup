'use client'

import { useState, useEffect, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Square, Play, Pause, RotateCcw, FastForward, CheckCheck, Loader2, AlertTriangle, Lock } from 'lucide-react'
import {
  PageHeader, Card, Select, PrimaryButton, OutlineButton,
} from '@/components/dashboard-ui'
import { cn } from '@/lib/utils'
import type { InferencePhase } from '@/lib/mock-store'

interface InferenceOptions {
  robots: string[]
  models: string[]
  checkpoints: string[]
}

interface InferenceState {
  phase: InferencePhase
  robot: string
  model: string
  checkpoint: string
  episode: number
  totalEpisodes: number
  elapsed: number
  latencyMs: number
}

interface CameraFeed {
  id: string
  label: string
  name: string
  imageUrl: string
}

const initialFeeds: CameraFeed[] = [
  {
    id: 'main_grasp',
    label: '파지 클로즈업',
    name: 'grasp_closeup',
    imageUrl: '/images/cameras/camera_main_grasp.png',
  },
  {
    id: 'third_person',
    label: '3인칭 뷰',
    name: '3rd_person',
    imageUrl: '/images/cameras/camera_3rd_person.png',
  },
  {
    id: 'head_rgb',
    label: '헤드 RGB',
    name: 'head_rgb',
    imageUrl: '/images/cameras/camera_head_rgb.png',
  },
  {
    id: 'head_depth',
    label: '헤드 Depth',
    name: 'head_depth',
    imageUrl: '/images/cameras/camera_head_depth.png',
  },
  {
    id: 'left_wrist_rgb',
    label: '왼손목 RGB',
    name: 'left_wrist_rgb',
    imageUrl: '/images/cameras/camera_left_wrist_rgb.png',
  },
  {
    id: 'right_wrist_rgb',
    label: '오른손목 RGB',
    name: 'right_wrist_rgb',
    imageUrl: '/images/cameras/camera_right_wrist_rgb.png',
  },
]

function CameraFeedBox({
  feed,
  isMain = false,
  active = false,
  latencyMs = 18,
  onClick,
  className,
}: {
  feed: CameraFeed
  isMain?: boolean
  active?: boolean
  latencyMs?: number
  onClick?: () => void
  className?: string
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'relative aspect-video w-full overflow-hidden rounded-lg bg-black transition-all duration-200 select-none border border-border/40',
        onClick && 'cursor-pointer hover:border-primary/80 hover:ring-2 hover:ring-primary/20',
        active && isMain && 'border-primary ring-2 ring-primary/30',
        className,
      )}
    >
      <img
        src={feed.imageUrl}
        alt={feed.label}
        className="absolute inset-0 size-full object-cover brightness-95"
      />

      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/65 pointer-events-none" />

      <div className="absolute inset-0 flex flex-col justify-between p-2.5 z-10 pointer-events-none">
        <div className="flex items-center justify-between gap-1">
          <span className="rounded bg-black/60 px-1.5 py-0.5 text-[10px] md:text-[11px] font-mono text-white/90 backdrop-blur-sm truncate border border-white/10">
            {feed.label}
          </span>
          {active && isMain && (
            <span className="flex shrink-0 items-center gap-1.5 rounded-md bg-primary/90 px-2 py-0.5 text-[11px] font-mono font-bold text-white shadow-md backdrop-blur-sm">
              <span className="size-2 animate-pulse rounded-full bg-white" />ACTIVE {latencyMs}ms
            </span>
          )}
        </div>

        <div className="flex items-center justify-between text-[10px] font-mono text-white/80">
          <span className="truncate">{feed.name}</span>
          <span className="shrink-0">60 FPS · 640x480</span>
        </div>
      </div>
    </div>
  )
}

async function apiAction(action: string, extra?: object) {
  return fetch('/api/inference', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...extra }),
  }).then((r) => r.json())
}

const EPISODE_SECS = 30
const TOTAL_EPISODES = 5

const defaultOptions: InferenceOptions = {
  robots:      ['AR-04', 'AR-07', 'AR-11'],
  models:      ['ACT · pick_place_v3', 'Diffusion · pick_place_v3'],
  checkpoints: ['checkpoint 180', 'checkpoint 120', 'checkpoint 90'],
}

const defaultState: InferenceState = {
  phase: 'idle',
  robot: 'AR-04',
  model: 'ACT · pick_place_v3',
  checkpoint: 'checkpoint 180',
  episode: 0,
  totalEpisodes: 5,
  elapsed: 0,
  latencyMs: 18,
}

function InferenceContent() {
  const searchParams = useSearchParams()
  const modelQuery = searchParams.get('model')
  const checkpointQuery = searchParams.get('checkpoint')

  const [options, setOptions] = useState<InferenceOptions>(defaultOptions)
  const [state, setState]     = useState<InferenceState>(defaultState)
  const [showStopConfirm, setShowStopConfirm] = useState(false)
  const tickRef               = useRef<ReturnType<typeof setInterval> | null>(null)
  const [mainFeedId, setMainFeedId] = useState('main_grasp')

  useEffect(() => {
    fetch('/api/inference')
      .then((r) => {
        if (!r.ok) throw new Error('Network error')
        return r.json()
      })
      .then(({ options: o, state: s }: { options: InferenceOptions; state: InferenceState }) => {
        if (o) setOptions(o)
        if (s) {
          let updatedState = { ...s }
          if (modelQuery) updatedState.model = modelQuery
          if (checkpointQuery) updatedState.checkpoint = checkpointQuery
          setState(updatedState)
        }
      })
      .catch((err) => {
        console.warn('Inference fetch fallback used:', err)
      })
  }, [modelQuery, checkpointQuery])

  /* tick */
  const startTick = () => {
    if (tickRef.current) clearInterval(tickRef.current)
    tickRef.current = setInterval(async () => {
      const data = await apiAction('tick')
      if (data.ok) {
        setState(data.state)
        if (data.state.phase === 'done' || data.state.phase === 'paused' || data.state.phase === 'idle') {
          clearInterval(tickRef.current!)
        }
      }
    }, 1000)
  }

  useEffect(() => {
    return () => { if (tickRef.current) clearInterval(tickRef.current) }
  }, [])

  async function doAction(action: string, extra?: object) {
    const data = await apiAction(action, extra)
    if (data.ok) {
      setState(data.state)
      if (action === 'start' || action === 'retry' || action === 'next') {
        startTick()
      } else if (action === 'pause' || action === 'stop' || action === 'finish') {
        if (tickRef.current) clearInterval(tickRef.current)
      }
    }
  }

  if (!options || !state) {
    return (
      <div className="flex h-48 items-center justify-center">
        <span className="text-sm text-muted-foreground">추론 세션 데이터 로드 중...</span>
      </div>
    )
  }

  const overallPct =
    state.phase === 'done' ? 100
    : state.phase === 'idle' ? 0
    : Math.min(((state.episode + state.elapsed / EPISODE_SECS) / TOTAL_EPISODES) * 100, 100)

  const stateLabel = {
    idle: '대기 중',
    starting: '모델 로딩',
    running: '추론 실행 중',
    paused: '일시정지됨',
    done: '추론 완료',
  }[state.phase]

  const dotClass =
    state.phase === 'running'  ? 'bg-primary animate-pulse'
    : state.phase === 'paused' ? 'bg-warning'
    : state.phase === 'done'   ? 'bg-success'
    : 'bg-primary'

  const mainFeed = initialFeeds.find((f) => f.id === mainFeedId) || initialFeeds[0]
  const subFeeds = initialFeeds.filter((f) => f.id !== mainFeedId)

  return (
    <>
      {/* Session Abort Confirmation Modal */}
      {showStopConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setShowStopConfirm(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-2xl animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-destructive mb-3">
              <div className="size-10 rounded-full bg-destructive/15 flex items-center justify-center">
                <AlertTriangle className="size-5 text-destructive" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-foreground">추론 세션을 종료하시겠습니까?</h3>
                <p className="text-xs text-muted-foreground mt-0.5">현재 실행 중인 정책 추론이 중단되고 초기화됩니다.</p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground/90 my-4 leading-relaxed bg-secondary/50 p-3 rounded-lg border border-border/50">
              실시간 추론 로봇 제어가 중단되고 로봇이 안전 위치로 복귀합니다.
            </p>

            <div className="flex gap-2 mt-5">
              <OutlineButton
                className="flex-1 justify-center py-2"
                onClick={() => setShowStopConfirm(false)}
              >
                계속 실행
              </OutlineButton>
              <PrimaryButton
                className="flex-1 justify-center py-2 bg-destructive hover:bg-destructive/90 text-white"
                onClick={() => {
                  setShowStopConfirm(false)
                  doAction('stop')
                }}
              >
                세션 종료
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}

      <PageHeader
        title="모델 추론"
        actions={
          state.phase !== 'idle' && state.phase !== 'done' ? (
            <OutlineButton
              onClick={() => setShowStopConfirm(true)}
              className="text-destructive hover:bg-destructive/10 border-destructive/30"
            >
              <Square className="size-3.5 fill-current" aria-hidden /> 세션 종료
            </OutlineButton>
          ) : undefined
        }
      />

      {/* Top Selectors */}
      <div className="mb-4 flex flex-wrap gap-2">
        <Select
          className="w-40"
          options={options.robots}
          defaultValue={state.robot}
          disabled={state.phase !== 'idle'}
          onSelect={(robot) => doAction('update', { robot })}
        />
        <Select
          className="w-64"
          options={options.models}
          defaultValue={state.model}
          disabled={state.phase !== 'idle'}
          onSelect={(model) => doAction('update', { model })}
        />
        <Select
          className="w-44"
          options={options.checkpoints}
          defaultValue={state.checkpoint}
          disabled={state.phase !== 'idle'}
          onSelect={(checkpoint) => doAction('update', { checkpoint })}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr] xl:grid-cols-[1.7fr_1fr] items-start">
        {/* Camera Feeds Card */}
        <Card className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">실시간 추론 피드 (RGB-D)</h2>
            <span className="text-xs text-muted-foreground font-mono">6 Channels · 클릭 시 메인 전환</span>
          </div>

          <CameraFeedBox
            feed={mainFeed}
            isMain
            active={state.phase === 'running'}
            latencyMs={state.latencyMs}
          />

          <div className="grid grid-cols-5 gap-2">
            {subFeeds.map((feed) => (
              <CameraFeedBox
                key={feed.id}
                feed={feed}
                active={state.phase === 'running'}
                latencyMs={state.latencyMs}
                onClick={() => setMainFeedId(feed.id)}
              />
            ))}
          </div>
        </Card>

        {/* Inference Settings */}
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">추론 정책 설정</h2>
            {state.phase !== 'idle' && (
              <span className="flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground border border-border/50">
                <Lock className="size-3" /> 실행 중 잠김
              </span>
            )}
          </div>
          <p className="mt-4 mb-2 text-xs text-muted-foreground">작업 설명</p>
          <textarea
            rows={3}
            defaultValue="Grasp the ammunition box firmly with dual arms and lift to target position."
            disabled={state.phase !== 'idle'}
            readOnly={state.phase !== 'idle'}
            className={cn(
              'w-full resize-none rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20',
              state.phase !== 'idle' && 'opacity-60 bg-muted/40 cursor-not-allowed border-dashed',
            )}
          />
          <p className="mt-5 mb-1.5 text-xs text-muted-foreground">가중치 경로</p>
          <input
            value={`outputs/${state.model.toLowerCase().replace(/\s+/g, '_').split('·')[0].trim()}/${state.checkpoint.replace(/\s+/g, '_')}`}
            readOnly
            className="w-full rounded-lg border border-input bg-secondary/50 px-3 py-2 font-mono text-[13px] text-foreground focus:outline-none opacity-80"
          />
          <div className="mt-5 grid grid-cols-2 gap-2">
            <LabeledInput label="프레임 레이트" value="60 FPS" />
            <LabeledInput label="추론 주기" value="20 Hz" />
          </div>
        </Card>
      </div>

      {/* 3 Proportional Cards: Controls (5) / Progress (4) / Resources (3) */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Card 1: Action Controls (5 cols) */}
        <Card className="lg:col-span-5 min-h-[110px] flex flex-col justify-between p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span className="font-medium">
              {state.phase === 'idle' ? '추론 준비' : state.phase === 'running' ? '추론 제어' : state.phase === 'paused' ? '일시정지' : state.phase === 'starting' ? '로딩' : '추론 완료'}
            </span>
            <span className="font-mono text-[11px]">{state.robot}</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            {state.phase === 'idle' && (
              <PrimaryButton onClick={() => doAction('start')} className="w-full sm:w-auto justify-center">
                <Play className="size-4" aria-hidden /> 추론 시작
              </PrimaryButton>
            )}

            {state.phase === 'starting' && (
              <PrimaryButton disabled>
                <Loader2 className="size-4 animate-spin" aria-hidden /> 모델 로딩 중...
              </PrimaryButton>
            )}

            {state.phase === 'running' && (
              <>
                <OutlineButton onClick={() => doAction('pause')}>
                  <Pause className="size-3.5 fill-current text-warning" aria-hidden /> 일시정지
                </OutlineButton>
                <OutlineButton onClick={() => doAction('retry')}>
                  <RotateCcw className="size-3.5" aria-hidden /> 재시도
                </OutlineButton>
                <OutlineButton onClick={() => doAction('next')}>
                  <FastForward className="size-3.5" aria-hidden /> 다음 에피소드
                </OutlineButton>
                <OutlineButton onClick={() => doAction('finish')}>
                  <CheckCheck className="size-3.5 text-success" aria-hidden /> 조기 완료
                </OutlineButton>
              </>
            )}

            {state.phase === 'paused' && (
              <>
                <PrimaryButton onClick={() => doAction('start')}>
                  <Play className="size-3.5 fill-current" aria-hidden /> 추론 재개
                </PrimaryButton>
                <OutlineButton onClick={() => doAction('retry')}>
                  <RotateCcw className="size-3.5" aria-hidden /> 재시도
                </OutlineButton>
                <OutlineButton onClick={() => doAction('finish')}>
                  <CheckCheck className="size-3.5 text-success" aria-hidden /> 조기 완료
                </OutlineButton>
              </>
            )}

            {state.phase === 'done' && (
              <PrimaryButton onClick={() => doAction('start')}>
                <RotateCcw className="size-3.5" /> 처음부터 다시 실행
              </PrimaryButton>
            )}
          </div>
        </Card>

        {/* Card 2: Inference Progress (4 cols) */}
        <Card className="lg:col-span-4 min-h-[110px] flex flex-col justify-between p-4">
          <div className="flex items-center justify-between text-[13px]">
            <div className="flex items-center gap-2">
              <span className={cn('size-2 rounded-full transition-colors', dotClass)} aria-hidden />
              <span className="font-semibold text-foreground">{stateLabel}</span>
            </div>
            <span className="font-mono text-xs font-semibold text-foreground">
              {Math.round(overallPct)}%
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-secondary my-2">
            <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${overallPct}%` }} />
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground font-mono">
            <span>에피소드 {state.episode + (state.phase === 'running' || state.phase === 'paused' ? 1 : 0)} / {TOTAL_EPISODES}</span>
            <span>{state.elapsed}s / {EPISODE_SECS}s</span>
          </div>
        </Card>

        {/* Card 3: System Resources (3 cols) */}
        <Card className="lg:col-span-3 min-h-[110px] flex flex-col justify-between p-4">
          <div className="text-xs font-medium text-muted-foreground mb-2">
            시스템 리소스
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'CPU', value: '34%', pct: 34 },
              { label: 'RAM', value: '52%', pct: 52 },
              { label: 'Storage', value: '62%', pct: 62 },
            ].map((r) => (
              <div key={r.label} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-muted-foreground">{r.label}</span>
                  <span className="font-semibold text-foreground">{r.value}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${r.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  )
}

export default function InferencePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-muted-foreground">추론 환경 로드 중...</div>}>
      <InferenceContent />
    </Suspense>
  )
}

function LabeledInput({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-input bg-card px-3 py-1.5">
      <span className="block text-[11px] text-muted-foreground">{label}</span>
      <input defaultValue={value} className="w-full bg-transparent text-sm text-foreground focus:outline-none" />
    </div>
  )
}
