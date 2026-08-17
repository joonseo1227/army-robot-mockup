import { NextResponse } from 'next/server'
import { store } from '@/lib/mock-store'
import type { Dataset, DatasetTone } from '@/lib/mock-store'

export async function GET() {
  const total = store.datasets.length
  const lerobot = store.datasets.filter((d) => d.format === 'LeRobot').length
  const rosbag = store.datasets.filter((d) => d.format === 'ROS Bag').length

  return NextResponse.json({
    datasets: store.datasets,
    summary: { total, lerobot, rosbag },
  })
}

export async function POST(req: Request) {
  const body = await req.json()

  if (body.action === 'create') {
    const id = body.name ? body.name.trim().toLowerCase().replace(/\s+/g, '_') : `dataset_${Date.now()}`
    const dataset: Dataset = {
      id,
      name: body.name || id,
      desc: body.desc || `${body.format || 'LeRobot'} · 사용자 생성`,
      format: body.format || 'LeRobot',
      episodes: '0',
      changed: '방금',
      createdAt: Date.now(),
      status: '사용 가능',
      tone: 'success' as DatasetTone,
    }
    store.datasets.unshift(dataset)
    return NextResponse.json({ ok: true, dataset })
  }

  if (body.action === 'upload') {
    const id = body.name ? body.name.trim().toLowerCase().replace(/\s+/g, '_') : `uploaded_${Date.now()}`
    const dataset: Dataset = {
      id,
      name: body.name ?? id,
      desc: body.desc ?? `${body.format ?? 'ROS Bag'} · 업로드됨`,
      format: body.format ?? 'ROS Bag',
      episodes: '—',
      changed: '방금',
      createdAt: Date.now(),
      status: '처리 중',
      tone: 'muted' as DatasetTone,
    }
    store.datasets.unshift(dataset)
    return NextResponse.json({ ok: true, dataset })
  }

  if (body.action === 'delete') {
    const { id, name } = body
    const idx = store.datasets.findIndex((d) => (id && d.id === id) || (name && d.name === name))
    if (idx !== -1) {
      const removed = store.datasets.splice(idx, 1)[0]
      return NextResponse.json({ ok: true, removed })
    }
    return NextResponse.json({ error: 'dataset not found' }, { status: 404 })
  }

  return NextResponse.json({ error: 'unknown action' }, { status: 400 })
}
