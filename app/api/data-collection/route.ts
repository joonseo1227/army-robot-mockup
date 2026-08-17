import { NextResponse } from 'next/server'
import { store, createDatasetFromRecording } from '@/lib/mock-store'
import type { RecordingPhase } from '@/lib/mock-store'

export async function GET() {
  return NextResponse.json(store.recording)
}

export async function POST(req: Request) {
  const body = await req.json()
  const action = body.action as string
  const rec = store.recording

  if (body.robot) rec.robot = body.robot
  if (body.topics) rec.topics = body.topics
  if (body.format) rec.format = body.format
  if (body.task) rec.task = body.task
  if (body.datasetName) rec.datasetName = body.datasetName

  const transitions: Record<string, RecordingPhase> = {
    start:  'warmup',
    pause:  'paused',
    resume: 'recording',
    stop:   'idle',
    retry:  'recording',
    next:   'resetting',
    finish: 'done',
  }

  if (action in transitions) {
    rec.phase = transitions[action]

    if (action === 'stop') {
      rec.episode = 0
      rec.elapsed = 0
      rec.createdDatasetId = undefined
    }
    if (action === 'next') {
      rec.episode = Math.min(rec.episode + 1, rec.totalEpisodes)
      rec.elapsed = 0
      if (rec.episode >= rec.totalEpisodes) {
        rec.phase = 'done'
        const created = createDatasetFromRecording()
        rec.createdDatasetId = created.id
      }
    }
    if (action === 'finish') {
      rec.episode = rec.totalEpisodes
      const created = createDatasetFromRecording()
      rec.createdDatasetId = created.id
    }
    if (action === 'retry') {
      rec.elapsed = 0
    }
    if (body.elapsed !== undefined) rec.elapsed = body.elapsed
    if (body.episode !== undefined) rec.episode = body.episode

    return NextResponse.json({ ok: true, recording: rec })
  }

  return NextResponse.json({ error: 'unknown action' }, { status: 400 })
}
