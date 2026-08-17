import { NextResponse } from 'next/server'
import { store } from '@/lib/mock-store'
import type { Robot, RobotTone } from '@/lib/mock-store'

export async function GET() {
  return NextResponse.json({
    robots: store.robots,
    system: store.system,
  })
}

export async function POST(req: Request) {
  const body = await req.json()

  if (body.action === 'add') {
    const { name, domainId, ip } = body
    const robot: Robot = {
      name: String(name).toUpperCase(),
      meta: `ROS_DOMAIN_ID ${domainId} · ${ip}`,
      status: '대기',
      tone: 'muted' as RobotTone,
      domainId: String(domainId),
      namespace: `/${String(name).toLowerCase()}`,
      bridge: `ws://${ip}:9090`,
      imageServer: `http://${ip}:8080`,
    }
    store.robots.push(robot)
    return NextResponse.json({ ok: true, robot })
  }

  if (body.action === 'delete') {
    const { name } = body
    const idx = store.robots.findIndex((r) => r.name === name)
    if (idx !== -1) {
      store.robots.splice(idx, 1)
      return NextResponse.json({ ok: true })
    }
    return NextResponse.json({ error: 'not found' }, { status: 404 })
  }

  return NextResponse.json({ error: 'unknown action' }, { status: 400 })
}
