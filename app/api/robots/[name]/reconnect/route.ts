import { NextResponse } from 'next/server'
import { store } from '@/lib/mock-store'

export async function POST(
  req: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params
  const robot = store.robots.find((r) => r.name === name)
  if (!robot) return NextResponse.json({ error: 'not found' }, { status: 404 })

  const body = await req.json().catch(() => ({}))

  // 클라이언트에서 폼으로 수정한 값 업데이트
  if (body.domainId) robot.domainId = body.domainId
  if (body.namespace) robot.namespace = body.namespace
  if (body.bridge) robot.bridge = body.bridge
  if (body.imageServer) robot.imageServer = body.imageServer

  // 재연결 시뮬레이션
  robot.status = '재연결 중...'
  robot.tone = 'muted'

  await new Promise((r) => setTimeout(r, 200))

  robot.status = '데이터 수신 중'
  robot.tone = 'active'
  robot.meta = `ROS_DOMAIN_ID ${robot.domainId} · ${robot.bridge.replace('ws://', '').replace(':9090', '')}`

  return NextResponse.json({ ok: true, robot })
}
