import { NextResponse } from 'next/server'
import { store, getTrainingDatasetOptions } from '@/lib/mock-store'

export async function GET() {
  return NextResponse.json({
    options: {
      ...store.trainingOptions,
      datasets: getTrainingDatasetOptions(), // 실제 등록된 데이터셋 목록 동적 전달!
    },
    currentJob: store.trainingJob,
  })
}

export async function POST(req: Request) {
  const body = await req.json()

  if (body.action === 'start') {
    const { policy, dataset, device, outputFolder, steps } = body.config ?? {}
    const availableDatasets = getTrainingDatasetOptions()

    store.trainingJob = {
      phase: 'running',
      policy:       policy       ?? 'ACT',
      dataset:      dataset      ?? availableDatasets[0] ?? 'pick_place_v3 · 128 episodes',
      device:       device       ?? store.trainingOptions.devices[0],
      outputFolder: outputFolder ?? `outputs/${(policy || 'act').toLowerCase()}_${Date.now().toString().slice(-4)}`,
      steps:        Number(steps ?? 100000),
      epoch:        0,
      totalEpochs:  200,
      loss:         0.45,
      checkpoint:   0,
      elapsedSecs:  0,
      trainLossHistory: [0.45],
      valLossHistory:   [0.48],
      logs:         [`${new Date().toLocaleTimeString('ko-KR')}  학습 시작 · ${policy ?? 'ACT'} · 데이터: ${dataset ?? availableDatasets[0]}`],
    }

    return NextResponse.json({ ok: true, job: store.trainingJob })
  }

  if (body.action === 'stop') {
    store.trainingJob.phase = 'idle'
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'unknown action' }, { status: 400 })
}
