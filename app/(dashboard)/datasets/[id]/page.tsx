'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Download, GitMerge, Pencil, FolderInput, Trash2, Zap, ArrowLeft, Info } from 'lucide-react'
import {
  PageHeader,
  Card,
  StatCard,
  PrimaryButton,
  OutlineButton,
} from '@/components/dashboard-ui'
import type { Dataset } from '@/lib/mock-store'

interface QualityMetric {
  label: string
  value: string
  description: string
}

const defaultQualityMetrics: QualityMetric[] = [
  {
    label: '프롬프트 완성도',
    value: '100%',
    description: '자연어 작업 지시문이 유효하게 입력된 에피소드 비율이에요',
  },
  {
    label: '영상 동기화',
    value: '99.9%',
    description: '5개 카메라 간 시간 오차가 33ms(30fps 1프레임) 이내로 정렬된 비율이에요',
  },
  {
    label: '관절 결측치',
    value: '0.0%',
    description: '센서 패킷 통신 중 누락된 비율이에요 (0.5% 이하 정상)',
  },
  {
    label: '액션 레이블',
    value: '완료',
    description: '로봇 관절 위치와 그리퍼 조작 명령이 1:1 매칭된 상태예요',
  },
]

export default function DatasetDetailPage() {
  const params = useParams()
  const router = useRouter()
  const rawId = params.id as string
  const datasetName = decodeURIComponent(rawId || '')

  const [dataset, setDataset] = useState<Dataset | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [activeTooltip, setActiveTooltip] = useState<string | null>(null)

  useEffect(() => {
    fetch(`/api/datasets/${encodeURIComponent(datasetName)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.dataset) {
          setDataset(data.dataset)
        }
        setLoading(false)
      })
      .catch((err) => {
        console.error(err)
        setLoading(false)
      })
  }, [datasetName])

  async function handleDelete() {
    if (!confirm(`'${datasetName}' 데이터셋을 영구 삭제하시겠습니까?`)) return
    setDeleting(true)
    const res = await fetch('/api/datasets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete', id: rawId, name: datasetName }),
    })
    const data = await res.json()
    if (data.ok) {
      router.push('/datasets')
    } else {
      alert('삭제에 실패했습니다.')
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center">
        <span className="text-sm text-muted-foreground">데이터 로드 중...</span>
      </div>
    )
  }

  const displayName = dataset?.name || datasetName
  const taskDesc = dataset?.task || dataset?.desc || '로봇 작업 궤적 데이터셋'
  const episodesCount = dataset?.episodes || '5'
  const robotName = dataset?.robot || 'AR-07'
  const episodeList = dataset?.episodeList || [
    { id: 'EP-0001', title: taskDesc, meta: '5 camera · joint · action', time: '01:00', status: '수집 완료', tone: 'success' as const },
    { id: 'EP-0002', title: taskDesc, meta: '5 camera · joint · action', time: '00:58', status: '수집 완료', tone: 'success' as const },
    { id: 'EP-0003', title: taskDesc, meta: '5 camera · joint · action', time: '01:02', status: '수집 완료', tone: 'success' as const },
  ]
  const lineage = dataset?.lineage || [
    `${robotName} 실시간 녹화 수집본`,
    'LeRobot 포맷 변환',
    `데이터셋 등록: ${displayName}`,
  ]

  return (
    <>
      <div className="mb-3">
        <Link href="/datasets" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors font-medium">
          <ArrowLeft className="size-3.5" /> 데이터셋 목록
        </Link>
      </div>

      <PageHeader
        title={displayName}
        actions={
          <>
            <Link href={`/training?dataset=${encodeURIComponent(displayName)}`}>
              <PrimaryButton>
                <Zap className="size-4" aria-hidden />
                모델 학습 시작
              </PrimaryButton>
            </Link>
            <OutlineButton>
              <Download className="size-4" aria-hidden />
              다운로드
            </OutlineButton>
            <OutlineButton>
              <GitMerge className="size-4" aria-hidden />
              병합
            </OutlineButton>
            <OutlineButton>
              <Pencil className="size-4" aria-hidden />
              편집
            </OutlineButton>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="수집 수량"
          value={`${episodesCount}개 에피소드`}
          hint="검수 완료"
          hintTone="success"
        />
        <StatCard label="수집 로봇" value={robotName} hint="5 Channels" />
        <StatCard label="데이터 포맷" value={dataset?.format || 'LeRobot'} hint="PyTorch 호환" />
        <StatCard
          label="품질 상태"
          value="학습 가능"
          hint="자동 검증 통과"
          hintTone="success"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.7fr_1fr] items-start">
        {/* Episodes List */}
        <Card className="p-0">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-foreground">에피소드 목록</h2>
              <p className="text-xs text-muted-foreground mt-0.5">{taskDesc}</p>
            </div>
            <PrimaryButton className="px-3 py-1.5 text-xs">
              <FolderInput className="size-3.5" aria-hidden />
              로컬 저장
            </PrimaryButton>
          </div>
          <ul className="divide-y divide-border">
            {episodeList.map((ep) => (
              <li
                key={ep.id}
                className="flex items-center justify-between px-5 py-3.5 hover:bg-secondary/40 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                      {ep.id}
                    </span>
                    <p className="text-sm font-medium text-foreground">
                      {ep.title}
                    </p>
                  </div>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">
                    {ep.meta}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-right">
                  <span className="font-mono text-xs text-muted-foreground">
                    {ep.time}
                  </span>
                  <span className="text-xs font-semibold text-success bg-success/10 px-2 py-0.5 rounded-full">
                    {ep.status}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        {/* Quality Metrics & Lineage Right Column (Toss-style Progressive Disclosure) */}
        <div className="space-y-4">
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">자동 품질 검증</h2></div>

            <dl className="space-y-3.5">
              {defaultQualityMetrics.map((q) => (
                <div key={q.label} className="group relative">
                  <div className="flex items-center justify-between">
                    <dt className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                      <span>{q.label}</span>
                      <button
                        type="button"
                        onMouseEnter={() => setActiveTooltip(q.label)}
                        onMouseLeave={() => setActiveTooltip(null)}
                        onClick={() => setActiveTooltip(activeTooltip === q.label ? null : q.label)}
                        className="text-muted-foreground/60 hover:text-foreground transition-colors p-0.5"
                        aria-label={`${q.label} 설명`}
                      >
                        <Info className="size-3.5" />
                      </button>
                    </dt>
                    <dd className="font-mono text-[13px] font-semibold text-foreground">
                      {q.value}
                    </dd>
                  </div>

                  {/* Toss-style Simple 1-line Tooltip Popover */}
                  {activeTooltip === q.label && (
                    <div className="absolute left-0 right-0 top-full z-20 mt-1.5 rounded-lg border border-border bg-card p-2.5 text-xs text-foreground shadow-lg animate-in fade-in zoom-in-95 duration-150">
                      <p className="leading-relaxed text-muted-foreground">{q.description}</p>
                    </div>
                  )}
                </div>
              ))}
            </dl>
          </Card>

          <Card>
            <h2 className="mb-3 text-sm font-semibold text-foreground">데이터 계보</h2>
            <ol className="space-y-2">
              {lineage.map((step, i) => (
                <li
                  key={step}
                  className="flex gap-2 text-[13px] text-muted-foreground"
                >
                  <span className="text-primary font-bold">
                    {i === 0 ? '●' : '↓'}
                  </span>
                  <span className="font-mono">{step}</span>
                </li>
              ))}
            </ol>
            <OutlineButton
              onClick={handleDelete}
              disabled={deleting}
              className="mt-5 w-full justify-center text-destructive hover:bg-destructive/10 border-destructive/30"
            >
              <Trash2 className="size-4" aria-hidden />
              {deleting ? '삭제 중...' : '데이터셋 삭제'}
            </OutlineButton>
          </Card>
        </div>
      </div>
    </>
  )
}
