'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Zap, Loader2, RotateCcw, Check, Sparkles } from 'lucide-react'
import {
  PageHeader, Card, Select, Field, TextInput, PrimaryButton, OutlineButton,
} from '@/components/dashboard-ui'
import { Toggle } from '@/components/toggle'
import { cn } from '@/lib/utils'

interface TrainingOptions {
  datasets: string[]
  policies: string[]
  devices: string[]
  lossOptions: string[]
}

interface HyperParams {
  seed: string
  numWorkers: string
  batchSize: string
  steps: string
  evalFreq: string
  logFreq: string
  saveFreq: string
  loss: string
}

const defaultPresets: Record<string, HyperParams> = {
  ACT: {
    seed: '42',
    numWorkers: '8',
    batchSize: '64',
    steps: '100000',
    evalFreq: '5000',
    logFreq: '100',
    saveFreq: '10000',
    loss: 'L1',
  },
  'Diffusion Policy': {
    seed: '42',
    numWorkers: '8',
    batchSize: '32',
    steps: '150000',
    evalFreq: '5000',
    logFreq: '100',
    saveFreq: '10000',
    loss: 'MSE',
  },
  'VQ-BeT': {
    seed: '42',
    numWorkers: '8',
    batchSize: '64',
    steps: '80000',
    evalFreq: '4000',
    logFreq: '100',
    saveFreq: '8000',
    loss: 'Huber',
  },
  Pi0: {
    seed: '42',
    numWorkers: '16',
    batchSize: '128',
    steps: '200000',
    evalFreq: '10000',
    logFreq: '200',
    saveFreq: '20000',
    loss: 'Smooth L1',
  },
}

const estimatedTimes: Record<string, string> = {
  ACT: '약 3시간 20분',
  'Diffusion Policy': '약 5시간 10분',
  'VQ-BeT': '약 2시간 45분',
  Pi0: '약 6시간 00분',
}

function TrainingSetupForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const datasetFromQuery = searchParams.get('dataset')

  const [options, setOptions]         = useState<TrainingOptions | null>(null)
  const [selectedDataset, setSelectedDataset] = useState('')
  const [selectedPolicy, setSelectedPolicy]   = useState('ACT')
  const [selectedDevice, setSelectedDevice]   = useState('')
  const [outputFolder, setOutputFolder]       = useState('')
  const [starting, setStarting]               = useState(false)

  // 하이퍼파라미터 상태 제어
  const [params, setParams] = useState<HyperParams>(defaultPresets.ACT)

  useEffect(() => {
    fetch('/api/training')
      .then((r) => r.json())
      .then(({ options: o }: { options: TrainingOptions }) => {
        setOptions(o)

        let initialDataset = o.datasets[0]
        if (datasetFromQuery) {
          const matched = o.datasets.find((d) => d.toLowerCase().includes(datasetFromQuery.toLowerCase()))
          if (matched) initialDataset = matched
          else initialDataset = `${datasetFromQuery} · 신규 수집 데이터`
        }

        setSelectedDataset(initialDataset)
        setSelectedDevice(o.devices[0])
        const cleanName = initialDataset.split(' ·')[0].replace(/\s+/g, '_')
        setOutputFolder(`outputs/act_${cleanName}`)
      })
      .catch(console.error)
  }, [datasetFromQuery])

  // 정책 변경 시 해당 정책의 권장 프리셋 적용 & 출력 폴더 업데이트
  function handlePolicyChange(policy: string) {
    setSelectedPolicy(policy)
    const preset = defaultPresets[policy] || defaultPresets.ACT
    setParams(preset)
    if (selectedDataset) {
      const cleanName = selectedDataset.split(' ·')[0].replace(/\s+/g, '_')
      setOutputFolder(`outputs/${policy.toLowerCase().replace(/\s+/g, '_')}_${cleanName}`)
    }
  }

  // 데이터셋 변경 시 폴더 이름 동기화
  function handleDatasetChange(dataset: string) {
    setSelectedDataset(dataset)
    const cleanName = dataset.split(' ·')[0].replace(/\s+/g, '_')
    setOutputFolder(`outputs/${selectedPolicy.toLowerCase().replace(/\s+/g, '_')}_${cleanName}`)
  }

  // 현재 입력된 파라미터가 권장값과 일치하는지 실시간 비교
  const currentPreset = defaultPresets[selectedPolicy] || defaultPresets.ACT
  const isRecommended =
    params.seed === currentPreset.seed &&
    params.numWorkers === currentPreset.numWorkers &&
    params.batchSize === currentPreset.batchSize &&
    params.steps === currentPreset.steps &&
    params.evalFreq === currentPreset.evalFreq &&
    params.logFreq === currentPreset.logFreq &&
    params.saveFreq === currentPreset.saveFreq &&
    params.loss === currentPreset.loss

  // 권장값으로 초기화 실행 함수
  function resetToRecommended() {
    setParams(currentPreset)
  }

  const datasetName = selectedDataset.split(' ·')[0]
  const deviceLabel = selectedDevice.includes('cuda:0') ? 'cuda:0'
    : selectedDevice.includes('cuda:1') ? 'cuda:1' : 'cpu'
  const estimatedTime = estimatedTimes[selectedPolicy] ?? '약 3시간 20분'

  async function handleStart() {
    if (starting || !options) return
    setStarting(true)
    await fetch('/api/training', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'start',
        config: {
          policy: selectedPolicy,
          dataset: selectedDataset,
          device: selectedDevice,
          outputFolder,
          steps: params.steps,
          params,
        },
      }),
    })
    setTimeout(() => router.push('/training/progress'), 600)
  }

  if (!options) {
    return (
      <div className="flex h-48 items-center justify-center">
        <span className="text-sm text-muted-foreground">데이터셋 및 학습 옵션 로드 중...</span>
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="모델 학습 시작"
        actions={<OutlineButton onClick={() => router.back()}>종료</OutlineButton>}
      />

      <div className="grid gap-4 lg:grid-cols-[1.7fr_1fr]">
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">학습 구성</h2>
            {datasetFromQuery && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                파이프라인에서 데이터셋 자동 지정됨
              </span>
            )}
          </div>

          <div className="mt-5 space-y-4">
            <Field label="학습용 데이터셋 선택">
              <Select
                options={options.datasets}
                defaultValue={selectedDataset}
                onSelect={handleDatasetChange}
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="정책 모델 선택">
                <Select
                  options={options.policies}
                  defaultValue={selectedPolicy}
                  onSelect={handlePolicyChange}
                />
              </Field>
              <Field label="학습 디바이스">
                <Select
                  options={options.devices}
                  defaultValue={selectedDevice}
                  onSelect={setSelectedDevice}
                />
              </Field>
            </div>

            <Field label="출력 폴더 이름">
              <TextInput value={outputFolder} onChange={(e) => setOutputFolder(e.target.value)} />
            </Field>
          </div>

          {/* Hyperparameters Header with Real State Indicator & Reset Button */}
          <div className="mt-7 mb-3 flex items-center justify-between border-t border-border pt-5">
            <div className="flex items-center gap-2">
              <h3 className="text-[13px] font-semibold text-foreground">하이퍼파라미터</h3>
              {isRecommended ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success">
                  <Check className="size-3" /> {selectedPolicy} 권장값 적용됨
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-warning/10 px-2 py-0.5 text-[11px] font-medium text-warning">
                  사용자 지정 값
                </span>
              )}
            </div>

            {!isRecommended && (
              <button
                type="button"
                onClick={resetToRecommended}
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium"
              >
                <RotateCcw className="size-3" /> 권장값으로 초기화
              </button>
            )}
            {isRecommended && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Sparkles className="size-3 text-primary" /> 최적 프리셋
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Field label="Seed">
              <TextInput
                value={params.seed}
                onChange={(e) => setParams((p) => ({ ...p, seed: e.target.value }))}
              />
            </Field>
            <Field label="Num workers">
              <TextInput
                value={params.numWorkers}
                onChange={(e) => setParams((p) => ({ ...p, numWorkers: e.target.value }))}
              />
            </Field>
            <Field label="Batch size">
              <TextInput
                value={params.batchSize}
                onChange={(e) => setParams((p) => ({ ...p, batchSize: e.target.value }))}
              />
            </Field>
            <Field label="Steps">
              <TextInput
                value={params.steps}
                onChange={(e) => setParams((p) => ({ ...p, steps: e.target.value }))}
              />
            </Field>
            <Field label="Eval frequency">
              <TextInput
                value={params.evalFreq}
                onChange={(e) => setParams((p) => ({ ...p, evalFreq: e.target.value }))}
              />
            </Field>
            <Field label="Log frequency">
              <TextInput
                value={params.logFreq}
                onChange={(e) => setParams((p) => ({ ...p, logFreq: e.target.value }))}
              />
            </Field>
            <Field label="Save frequency">
              <TextInput
                value={params.saveFreq}
                onChange={(e) => setParams((p) => ({ ...p, saveFreq: e.target.value }))}
              />
            </Field>
            <Field label="Training Loss">
              <Select
                options={options.lossOptions}
                defaultValue={params.loss}
                onSelect={(loss) => setParams((p) => ({ ...p, loss }))}
              />
            </Field>
          </div>

          <div className="mt-6">
            <Toggle label="기존 체크포인트에서 재개" />
          </div>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold text-foreground">학습 요약</h2>
          <dl className="mt-5 space-y-3.5">
            {[
              { label: '데이터셋',   value: datasetName },
              { label: '정책 모델',   value: selectedPolicy },
              { label: '디바이스',   value: deviceLabel },
              { label: 'Steps',      value: Number(params.steps).toLocaleString() },
              { label: 'Batch Size', value: params.batchSize },
              { label: 'Loss 함수',  value: params.loss },
              { label: '예상 시간',  value: estimatedTime },
              { label: '출력 폴더',  value: outputFolder.split('/').pop() ?? outputFolder },
            ].map((s) => (
              <div key={s.label} className="flex items-center justify-between">
                <dt className="text-[13px] text-muted-foreground">{s.label}</dt>
                <dd className="font-mono text-[13px] font-semibold text-foreground">{s.value}</dd>
              </div>
            ))}
          </dl>
          <PrimaryButton className="mt-5 w-full justify-center py-2.5" onClick={handleStart} disabled={starting}>
            {starting
              ? <Loader2 className="size-4 animate-spin" aria-hidden />
              : <Zap className="size-4" aria-hidden />
            }
            {starting ? '학습 환경 초기화 중...' : '학습 시작'}
          </PrimaryButton>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            {isRecommended
              ? '✓ 선택한 정책에 최적화된 권장 파라미터가 적용되었습니다.'
              : '⚠️ 사용자 정의 파라미터로 학습이 진행됩니다.'}
          </p>
        </Card>
      </div>
    </>
  )
}

export default function TrainingSetupPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-muted-foreground">로딩 중...</div>}>
      <TrainingSetupForm />
    </Suspense>
  )
}
