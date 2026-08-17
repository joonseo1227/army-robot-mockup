import { NextResponse } from 'next/server'
import { store, registerInferenceModelFromTraining } from '@/lib/mock-store'

export async function GET() {
  const job = store.trainingJob
  const progress = Math.round((job.epoch / job.totalEpochs) * 100)
  const remainingSecs =
    job.epoch > 0
      ? Math.round(((job.totalEpochs - job.epoch) / job.epoch) * job.elapsedSecs)
      : 0

  return NextResponse.json({
    ...job,
    progress,
    remainingSecs,
    resources: [
      { label: 'GPU',       value: '91%',           tone: 'warning', pct: 91 },
      { label: 'GPU 메모리', value: '62.4 / 80 GB', tone: 'primary', pct: 78 },
      { label: 'CPU',        value: '48%',           tone: 'primary', pct: 48 },
      { label: '저장 공간',  value: '628 GB 남음',   tone: 'success', pct: 37 },
    ],
  })
}

/** 진행 상태 업데이트 (클라이언트 tick에서 동기화용) */
export async function POST(req: Request) {
  const body = await req.json()
  const job = store.trainingJob

  if (body.action === 'tick') {
    if (job.phase === 'running') {
      job.elapsedSecs += 1
      // 에폭 진행 시뮬레이션: 약 5초마다 1 epoch
      if (job.elapsedSecs % 5 === 0 && job.epoch < job.totalEpochs) {
        job.epoch += 1
        // loss 감소 시뮬레이션
        job.loss = Math.max(0.065, job.loss * 0.985 + (Math.random() - 0.5) * 0.003)
        job.trainLossHistory = [...job.trainLossHistory, Number(job.loss.toFixed(4))]
        job.valLossHistory = [...job.valLossHistory, Number((job.loss * (1.05 + Math.random() * 0.08)).toFixed(4))]
      }

      // 체크포인트: 30초마다
      if (job.elapsedSecs % 30 === 0) {
        job.checkpoint += 5
        job.logs = [
          `${new Date().toLocaleTimeString('ko-KR')}  checkpoint ${job.checkpoint} saved`,
          ...job.logs.slice(0, 7),
        ]
      }

      // epoch 로그
      if (job.elapsedSecs % 10 === 0) {
        job.logs = [
          `${new Date().toLocaleTimeString('ko-KR')}  epoch ${job.epoch} · loss ${job.loss.toFixed(3)} · val ${(job.loss * 1.08).toFixed(3)}`,
          ...job.logs.slice(0, 7),
        ]
      }

      if (job.epoch >= job.totalEpochs) {
        job.phase = 'done'
        // 학습 완료 시 자동으로 추론 옵션에 모델 등록!
        registerInferenceModelFromTraining()
      }
    }
    return NextResponse.json({ ok: true, job })
  }

  if (body.action === 'stop') {
    job.phase = 'idle'
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'unknown action' }, { status: 400 })
}
