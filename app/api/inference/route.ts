import { NextResponse } from 'next/server'
import { store } from '@/lib/mock-store'
import type { InferencePhase } from '@/lib/mock-store'

export async function GET() {
  return NextResponse.json({
    options: store.inferenceOptions,
    state: store.inference,
  })
}

export async function POST(req: Request) {
  const body = await req.json()
  const action = body.action as string
  const inf = store.inference

  if (body.robot) inf.robot = body.robot
  if (body.model) inf.model = body.model
  if (body.checkpoint) inf.checkpoint = body.checkpoint

  const transitions: Record<string, InferencePhase> = {
    start:  'starting',
    stop:   'paused',
    retry:  'running',
    next:   'running',
    finish: 'done',
  }

  if (action in transitions) {
    inf.phase = transitions[action]

    if (action === 'retry') {
      inf.elapsed = 0
    }
    if (action === 'next') {
      inf.episode = Math.min(inf.episode + 1, inf.totalEpisodes)
      inf.elapsed = 0
    }
    if (action === 'start') {
      if (inf.phase === 'starting' && inf.episode >= inf.totalEpisodes) {
        inf.episode = 0
      }
    }
    if (body.elapsed !== undefined) inf.elapsed = body.elapsed
    if (body.episode !== undefined) inf.episode = body.episode
    if (body.latencyMs !== undefined) inf.latencyMs = body.latencyMs

    return NextResponse.json({ ok: true, state: inf })
  }

  if (action === 'tick') {
    if (inf.phase === 'running') {
      inf.elapsed += 1
      inf.latencyMs = Math.max(12, Math.min(38, inf.latencyMs + Math.round((Math.random() - 0.5) * 4)))
      if (inf.elapsed >= 30) {
        inf.elapsed = 0
        inf.episode = Math.min(inf.episode + 1, inf.totalEpisodes)
        if (inf.episode >= inf.totalEpisodes) {
          inf.phase = 'done'
        }
      }
    }
    if (inf.phase === 'starting') {
      inf.phase = 'running'
    }
    return NextResponse.json({ ok: true, state: inf })
  }

  return NextResponse.json({ error: 'unknown action' }, { status: 400 })
}
