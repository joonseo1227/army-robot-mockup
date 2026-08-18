'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import {
  Circle, Square, Pause, Play, RotateCcw, FastForward, CheckCheck,
  Database, Zap, CheckCircle2, PlusCircle, RefreshCw, ThumbsUp, ThumbsDown,
  AlertTriangle, Lock,
} from 'lucide-react'
import {
  PageHeader, Card, Select, PrimaryButton, OutlineButton, Field, TextInput,
} from '@/components/dashboard-ui'
import { Toggle } from '@/components/toggle'
import { cn } from '@/lib/utils'
import type { RecordingPhase } from '@/lib/mock-store'

type RecordingState = {
  phase: RecordingPhase
  episode: number
  totalEpisodes: number
  elapsed: number
  robot: string
  task: string
  datasetName: string
  topics: string
  format: string
  createdDatasetId?: string
}

const WARMUP  = 5
const EPISODE = 60
const RESET   = 10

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

function formatTimer(secs: number) {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function CameraFeedBox({
  feed,
  isMain = false,
  active = false,
  phase = 'idle',
  elapsed = 0,
  onRateSuccess,
  onRateDiscard,
  onSkipReset,
  rating,
  onClick,
  className,
}: {
  feed: CameraFeed
  isMain?: boolean
  active?: boolean
  phase?: RecordingPhase
  elapsed?: number
  onRateSuccess?: () => void
  onRateDiscard?: () => void
  onSkipReset?: () => void
  rating?: 'success' | 'discard' | null
  onClick?: () => void
  className?: string
}) {
  const warmupCountdown = Math.max(WARMUP - elapsed, 0)
  const resetCountdown  = Math.max(RESET - elapsed, 0)

  return (
    <div
      onClick={onClick}
      className={cn(
        'relative aspect-video w-full overflow-hidden rounded-lg bg-black transition-all duration-200 select-none border border-border/40',
        onClick && 'cursor-pointer hover:border-primary/80 hover:ring-2 hover:ring-primary/20',
        active && isMain && 'border-red-500/80 ring-2 ring-red-500/30',
        className,
      )}
    >
      {/* Real Robot Army Manipulation Photograph Background */}
      <img
        src={feed.imageUrl}
        alt={feed.label}
        className={cn(
          'absolute inset-0 size-full object-cover transition-all duration-300',
          phase === 'warmup' ? 'brightness-50' : 'brightness-95',
        )}
      />

      {/* Sensor Vignette */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/65 pointer-events-none" />

      {/* Feed Information Layer */}
      <div className="absolute inset-0 flex flex-col justify-between p-2.5 z-10 pointer-events-none">
        <div className="flex items-center justify-between gap-1">
          <span className="rounded bg-black/60 px-1.5 py-0.5 text-[10px] md:text-[11px] font-mono text-white/90 backdrop-blur-sm truncate border border-white/10">
            {feed.label}
          </span>
          {/* Main Camera REC Indicator */}
          {active && isMain && (
            <span className="flex shrink-0 items-center gap-1.5 rounded-md bg-red-600/90 px-2 py-0.5 text-[11px] font-mono font-bold text-white shadow-md backdrop-blur-sm">
              <span className="size-2 animate-pulse rounded-full bg-white" />
              REC {formatTimer(elapsed)}
            </span>
          )}
          {phase === 'paused' && isMain && (
            <span className="flex shrink-0 items-center gap-1.5 rounded-md bg-warning/90 px-2 py-0.5 text-[11px] font-mono font-bold text-white shadow-md backdrop-blur-sm">
              PAUSED {formatTimer(elapsed)}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between text-[10px] font-mono text-white/80">
          <span className="truncate">{feed.name}</span>
          <span className="shrink-0">60 FPS · 640x480</span>
        </div>
      </div>

      {/* Main Camera Overlays */}
      {isMain && (
        <div className="absolute inset-0 z-20 flex items-center justify-center">
          {phase === 'warmup' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-[2px] pointer-events-none transition-all duration-300">
              <div
                key={warmupCountdown}
                className="animate-countdown-pop flex items-center justify-center select-none"
              >
                <span className="font-sans text-7xl sm:text-8xl md:text-9xl font-light text-white tracking-normal drop-shadow-[0_4px_16px_rgba(0,0,0,0.7)]">
                  {warmupCountdown}
                </span>
              </div>
            </div>
          )}

          {phase === 'resetting' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-[2px] transition-all duration-300 pointer-events-none">
              <div
                key={resetCountdown}
                className="animate-countdown-pop flex items-center justify-center select-none"
              >
                <span className="font-sans text-6xl sm:text-7xl md:text-8xl font-light text-white tracking-normal drop-shadow-[0_4px_16px_rgba(0,0,0,0.7)]">
                  {resetCountdown}
                </span>
              </div>
              <p className="mt-1 text-xs md:text-sm font-medium text-white/80 tracking-wide">
                환경 리셋 중
              </p>
            </div>
          )}

          {phase === 'done' && (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-black/80 border border-success/60 p-6 backdrop-blur-md shadow-2xl pointer-events-none">
              <div className="size-12 rounded-full bg-success/20 flex items-center justify-center text-success mb-2">
                <CheckCircle2 className="size-7 text-success" />
              </div>
              <span className="font-semibold text-base text-white">수집 완료</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

const resources = [
  { label: 'CPU', value: '12%', pct: 12 },
  { label: 'RAM', value: '38%', pct: 38 },
  { label: 'Storage', value: '62%', pct: 62 },
]

async function apiAction(action: string, extra?: object) {
  return fetch('/api/data-collection', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...extra }),
  }).then((r) => r.json())
}

const defaultRec: RecordingState = {
  phase: 'idle',
  episode: 0,
  totalEpisodes: 5,
  elapsed: 0,
  robot: 'AR-07',
  task: 'Grasp the ammunition box firmly with dual arms and lift to target position.',
  datasetName: 'dataset_ar07_ammo_box_grasp',
  topics: '5개 카메라 토픽',
  format: 'LeRobot + ROS Bag',
}

export default function DataCollectionPage() {
  const [rec, setRec] = useState<RecordingState>(defaultRec)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const [mainFeedId, setMainFeedId] = useState('main_grasp')
  const [showCompleteModal, setShowCompleteModal] = useState(false)
  const [showStopConfirm, setShowStopConfirm] = useState(false)
  const [lastEpisodeRating, setLastEpisodeRating] = useState<'success' | 'discard' | null>(null)

  useEffect(() => {
    fetch('/api/data-collection')
      .then((r) => {
        if (!r.ok) throw new Error('Network error')
        return r.json()
      })
      .then((data: RecordingState) => {
        if (data && data.phase) {
          setRec(data)
        }
      })
      .catch((err) => {
        console.warn('API fetch fallback used:', err)
      })
  }, [])

  useEffect(() => {
    if (!rec) return
    if (timerRef.current) clearInterval(timerRef.current)

    if (rec.phase === 'idle' || rec.phase === 'paused' || rec.phase === 'done') return

    const limit = rec.phase === 'warmup' ? WARMUP : rec.phase === 'resetting' ? RESET : EPISODE

    timerRef.current = setInterval(async () => {
      setRec((prev) => {
        if (!prev) return prev
        const next = prev.elapsed + 1
        if (next >= limit) {
          if (prev.phase === 'warmup') {
            return { ...prev, phase: 'recording', elapsed: 0 }
          }
          if (prev.phase === 'resetting') {
            setLastEpisodeRating(null)
            return { ...prev, phase: 'recording', elapsed: 0 }
          }
          if (prev.phase === 'recording') {
            const newEp = prev.episode + 1
            if (newEp >= prev.totalEpisodes) {
              apiAction('finish').then((res) => {
                if (res.ok) {
                  setRec(res.recording)
                  setShowCompleteModal(true)
                }
              })
              return { ...prev, phase: 'done', episode: newEp, elapsed: 0 }
            }
            return { ...prev, phase: 'resetting', episode: newEp, elapsed: 0 }
          }
        }
        return { ...prev, elapsed: next }
      })
    }, 1000)

    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [rec?.phase])

  async function doAction(action: string, extra?: object) {
    const data = await apiAction(action, extra)
    if (data.ok) {
      setRec(data.recording)
      if (action === 'finish') {
        setShowCompleteModal(true)
      }
    }
  }

  function handleAddMoreEpisodes() {
    if (!rec) return
    const newTotal = rec.totalEpisodes + 5
    doAction('next', { totalEpisodes: newTotal })
    setShowCompleteModal(false)
  }

  function handleResetSession() {
    doAction('stop')
    setShowCompleteModal(false)
  }

  if (!rec) {
    return (
      <div className="flex h-48 items-center justify-center">
        <span className="text-sm text-muted-foreground">데이터 로드 중...</span>
      </div>
    )
  }

  const isRecording = rec.phase === 'recording'
  const isPaused    = rec.phase === 'paused'
  const isResetting = rec.phase === 'resetting'
  const isDone      = rec.phase === 'done'

  const overallPct  =
    isDone ? 100
    : rec.phase === 'idle' ? 0
    : Math.min(((rec.episode + rec.elapsed / EPISODE) / rec.totalEpisodes) * 100, 100)

  const stateLabel = {
    idle: '대기 중',
    warmup: '카운트다운',
    recording: '녹화 중',
    paused: '일시정지됨',
    resetting: '환경 리셋',
    done: '수집 완료',
  }[rec.phase]

  const dotClass =
    rec.phase === 'recording' ? 'bg-red-500 animate-pulse'
    : isPaused ? 'bg-warning'
    : isDone ? 'bg-success' : 'bg-primary'

  const mainFeed = initialFeeds.find((f) => f.id === mainFeedId) || initialFeeds[0]
  const subFeeds = initialFeeds.filter((f) => f.id !== mainFeedId)

  return (
    <>
      {/* All-Episodes-Done Completion Modal */}
      {showCompleteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => setShowCompleteModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-success mb-3">
              <div className="size-10 rounded-full bg-success/15 flex items-center justify-center">
                <CheckCircle2 className="size-6 text-success" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-foreground">에피소드 수집 완료</h3>
                <p className="text-xs text-muted-foreground">총 {rec.totalEpisodes}개 에피소드가 정상 저장되었습니다.</p>
              </div>
            </div>

            <div className="my-4 rounded-xl border border-border bg-secondary/50 p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">데이터셋</span>
                <span className="font-semibold text-foreground font-mono">{rec.datasetName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">로봇</span>
                <span className="font-medium text-foreground">{rec.robot}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">포맷</span>
                <span className="font-medium text-foreground">{rec.format}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">수집 수량</span>
                <span className="font-medium text-foreground">{rec.totalEpisodes} 에피소드</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 mt-5">
              <Link href={`/training?dataset=${encodeURIComponent(rec.datasetName)}`} className="w-full">
                <PrimaryButton className="w-full justify-center py-2.5">
                  <Zap className="size-4" /> 이 데이터셋으로 모델 학습 시작
                </PrimaryButton>
              </Link>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <Link href={`/datasets/${encodeURIComponent(rec.datasetName)}`} className="w-full">
                  <OutlineButton className="w-full justify-center">
                    <Database className="size-3.5" /> 데이터셋 확인
                  </OutlineButton>
                </Link>
                <OutlineButton className="w-full justify-center" onClick={handleAddMoreEpisodes}>
                  <PlusCircle className="size-3.5" /> 5회 추가 수집
                </OutlineButton>
              </div>
              <button
                onClick={handleResetSession}
                className="mt-2 text-center text-xs text-muted-foreground hover:text-foreground hover:underline"
              >
                새 세션으로 초기화
              </button>
            </div>
          </div>
        </div>
      )}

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
                <h3 className="text-base font-semibold text-foreground">세션을 종료하시겠습니까?</h3>
                <p className="text-xs text-muted-foreground mt-0.5">현재 수집 중인 데이터가 모두 초기화됩니다.</p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground/90 my-4 leading-relaxed bg-secondary/50 p-3 rounded-lg border border-border/50">
              저장되지 않은 에피소드 데이터는 복구할 수 없습니다. 수집을 완전히 중단하고 초기 화면으로 돌아갑니다.
            </p>

            <div className="flex gap-2 mt-5">
              <OutlineButton
                className="flex-1 justify-center py-2"
                onClick={() => setShowStopConfirm(false)}
              >
                계속 수집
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

      {/* Header */}
      <PageHeader
        title="데이터 수집"
        actions={
          rec.phase !== 'idle' && !isDone ? (
            <OutlineButton
              onClick={() => setShowStopConfirm(true)}
              className="text-destructive hover:bg-destructive/10 border-destructive/30"
            >
              <Square className="size-3.5 fill-current" aria-hidden /> 세션 종료
            </OutlineButton>
          ) : undefined
        }
      />

      {/* Top Config Selectors */}
      <div className="mb-4 flex flex-wrap gap-2">
        <Select
          className="w-40"
          options={['AR-07', 'AR-04', 'AR-11']}
          defaultValue={rec.robot}
          disabled={rec.phase !== 'idle'}
          onSelect={(robot) => doAction('update', { robot })}
        />
        <Select
          className="w-44"
          options={['5개 카메라 토픽', '3개 카메라 토픽']}
          defaultValue={rec.topics}
          disabled={rec.phase !== 'idle'}
          onSelect={(topics) => doAction('update', { topics })}
        />
        <Select
          className="w-48"
          options={['LeRobot + ROS Bag', 'LeRobot', 'ROS Bag']}
          defaultValue={rec.format}
          disabled={rec.phase !== 'idle'}
          onSelect={(format) => doAction('update', { format })}
        />
      </div>

      {/* Main Grid */}
      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr] xl:grid-cols-[1.7fr_1fr] items-start">
        {/* Camera Views Card */}
        <Card className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">카메라 스트림 (RGB-D)</h2>
            <span className="text-xs text-muted-foreground font-mono">6 Channels · 클릭 시 메인 전환</span>
          </div>

          <CameraFeedBox
            feed={mainFeed}
            isMain
            active={isRecording}
            phase={rec.phase}
            elapsed={rec.elapsed}
            rating={lastEpisodeRating}
            onRateSuccess={() => setLastEpisodeRating('success')}
            onRateDiscard={() => {
              setLastEpisodeRating('discard')
              doAction('retry')
            }}
            onSkipReset={() => doAction('retry')}
          />

          <div className="grid grid-cols-5 gap-2">
            {subFeeds.map((feed) => (
              <CameraFeedBox
                key={feed.id}
                feed={feed}
                active={isRecording}
                onClick={() => setMainFeedId(feed.id)}
              />
            ))}
          </div>
        </Card>

        {/* Task Info & Target Dataset Card */}
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">수집 작업 설정</h2>
            {rec.phase !== 'idle' && (
              <span className="flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground border border-border/50">
                <Lock className="size-3" /> 세션 진행 중 잠김
              </span>
            )}
          </div>
          
          <div className="mt-4 mb-3">
            <Field label="저장할 데이터셋">
              <TextInput
                value={rec.datasetName}
                disabled={rec.phase !== 'idle'}
                placeholder="예: dataset_ar07_ammo_box_grasp"
                onChange={(e) => doAction('update', { datasetName: e.target.value })}
              />
            </Field>
          </div>

          <p className="mt-4 mb-2 text-xs text-muted-foreground">작업 지시문</p>
          <TaskTypeSelector disabled={rec.phase !== 'idle'} />
          <textarea
            rows={3}
            defaultValue="Grasp the ammunition box firmly with dual arms and lift to target position."
            disabled={rec.phase !== 'idle'}
            readOnly={rec.phase !== 'idle'}
            onChange={(e) => doAction('update', { task: e.target.value })}
            className={cn(
              'w-full resize-none rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20',
              rec.phase !== 'idle' && 'opacity-60 bg-muted/40 cursor-not-allowed border-dashed',
            )}
          />

          <p className="mt-5 mb-3 text-xs text-muted-foreground">녹화 옵션</p>
          <div className="grid grid-cols-2 gap-y-3">
            <Toggle label="Push to Hub" defaultOn disabled={rec.phase !== 'idle'} />
            <Toggle label="Private Mode" disabled={rec.phase !== 'idle'} />
            <Toggle label="Optimized Save" defaultOn disabled={rec.phase !== 'idle'} />
            <Toggle label="Record Warnings" defaultOn disabled={rec.phase !== 'idle'} />
          </div>

          <p className="mt-5 mb-2 text-xs text-muted-foreground">파라미터</p>
          <div className="grid grid-cols-2 gap-2">
            <LabeledInput label="프레임 레이트" value="60 FPS" disabled={rec.phase !== 'idle'} />
            <LabeledInput label="준비 시간" value={`${WARMUP}초`} disabled={rec.phase !== 'idle'} />
            <LabeledInput label="녹화 시간" value={`${EPISODE}초`} disabled={rec.phase !== 'idle'} />
            <LabeledInput label="리셋 시간" value={`${RESET}초`} disabled={rec.phase !== 'idle'} />
            <div className="col-span-2">
              <LabeledInput label="목표 에피소드" value={`${rec.totalEpisodes}회`} disabled={rec.phase !== 'idle'} />
            </div>
          </div>
        </Card>
      </div>

      {/* 3 Proportional Cards: Controls (5) / Progress (4) / Resources (3) */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Card 1: Action Controls (5 cols) */}
        <Card className="lg:col-span-5 min-h-[110px] flex flex-col justify-between p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span className="font-medium">
              {rec.phase === 'idle' ? '수집 준비' : isRecording ? '녹화 제어' : isResetting ? '에피소드 평가' : isPaused ? '일시정지' : '수집 완료'}
            </span>
            <span className="font-mono text-[11px]">{rec.robot}</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            {rec.phase === 'idle' && (
              <PrimaryButton onClick={() => doAction('start')} className="w-full sm:w-auto justify-center">
                <Circle className="size-3.5 fill-current" aria-hidden /> 녹화 시작
              </PrimaryButton>
            )}

            {(isRecording || rec.phase === 'warmup') && (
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
                  <CheckCheck className="size-3.5 text-success" aria-hidden /> 수집 완료
                </OutlineButton>
              </>
            )}

            {isPaused && (
              <>
                <PrimaryButton onClick={() => doAction('resume')}>
                  <Play className="size-3.5 fill-current" aria-hidden /> 녹화 재개
                </PrimaryButton>
                <OutlineButton onClick={() => doAction('retry')}>
                  <RotateCcw className="size-3.5" aria-hidden /> 재시도
                </OutlineButton>
                <OutlineButton onClick={() => doAction('finish')}>
                  <CheckCheck className="size-3.5 text-success" aria-hidden /> 수집 완료
                </OutlineButton>
              </>
            )}

            {isResetting && (
              <>
                <PrimaryButton
                  onClick={() => {
                    setLastEpisodeRating('success')
                    doAction('retry')
                  }}
                >
                  <ThumbsUp className="size-3.5" /> 성공 & 다음
                </PrimaryButton>
                <OutlineButton
                  onClick={() => {
                    setLastEpisodeRating('discard')
                    doAction('retry')
                  }}
                  className="text-destructive hover:bg-destructive/10 border-destructive/30"
                >
                  <ThumbsDown className="size-3.5" /> 재촬영
                </OutlineButton>
                <OutlineButton onClick={() => doAction('finish')}>
                  <CheckCheck className="size-3.5 text-success" aria-hidden /> 수집 완료
                </OutlineButton>
              </>
            )}

            {isDone && (
              <>
                <Link href={`/training?dataset=${encodeURIComponent(rec.datasetName)}`}>
                  <PrimaryButton>
                    <Zap className="size-3.5" /> 모델 학습 시작
                  </PrimaryButton>
                </Link>
                <OutlineButton onClick={handleAddMoreEpisodes}>
                  <PlusCircle className="size-3.5" /> 5회 추가
                </OutlineButton>
                <OutlineButton onClick={handleResetSession}>
                  <RotateCcw className="size-3.5" /> 새 세션
                </OutlineButton>
              </>
            )}
          </div>
        </Card>

        {/* Card 2: Episode Progress (4 cols) */}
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
            <span>에피소드 {rec.episode + (isRecording || isPaused ? 1 : 0)} / {rec.totalEpisodes}</span>
            <span>{rec.elapsed}s / {isResetting ? RESET : EPISODE}s</span>
          </div>
        </Card>

        {/* Card 3: System Resources (3 cols) */}
        <Card className="lg:col-span-3 min-h-[110px] flex flex-col justify-between p-4">
          <div className="text-xs font-medium text-muted-foreground mb-2">
            시스템 리소스
          </div>
          <div className="grid grid-cols-3 gap-3">
            {resources.map((r) => (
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

function LabeledInput({ label, value, disabled }: { label: string; value: string; disabled?: boolean }) {
  return (
    <div className={cn('rounded-lg border border-input bg-card px-3 py-1.5', disabled && 'opacity-60 bg-muted/40 border-dashed')}>
      <span className="block text-[11px] text-muted-foreground">{label}</span>
      <input
        defaultValue={value}
        disabled={disabled}
        readOnly={disabled}
        className={cn('w-full bg-transparent text-sm text-foreground focus:outline-none', disabled && 'cursor-not-allowed')}
      />
    </div>
  )
}

function TaskTypeSelector({ disabled }: { disabled?: boolean }) {
  const [selected, setSelected] = useState<'single' | 'multi'>('single')
  return (
    <div className={cn('mb-3 grid grid-cols-2 gap-1 rounded-lg bg-secondary p-1', disabled && 'opacity-60 pointer-events-none')}>
      {([
        { id: 'single', label: '단일 작업' },
        { id: 'multi',  label: '다중 작업' },
      ] as const).map(({ id, label }) => (
        <button
          key={id}
          type="button"
          disabled={disabled}
          onClick={() => setSelected(id)}
          className={cn(
            'rounded-md px-3 py-1.5 text-[13px] transition-all duration-150',
            selected === id
              ? 'bg-card font-medium text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
