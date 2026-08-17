'use client'

import { useEffect, useRef } from 'react'

interface RobotCameraCanvasProps {
  feedId: string
  label?: string
  isMain?: boolean
  active?: boolean
  className?: string
}

/**
 * 6축 로봇 팔 실시간 픽앤플레이스(Pick-and-Place) 시뮬레이션 카메라 렌더러
 * 5개 카메라 시점(Front, Left Low, Right Low, Top/Depth, Wrist)을 60fps로 실시간 렌더링합니다.
 */
export function RobotCameraCanvas({
  feedId,
  isMain = false,
  active = false,
  className = '',
}: RobotCameraCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animId: number
    let startTime = performance.now()

    // 픽앤플레이스 사이클 주기 (6초)
    const CYCLE_DURATION = 6000

    const render = (now: number) => {
      const elapsed = now - startTime
      const cycleT = (elapsed % CYCLE_DURATION) / CYCLE_DURATION // 0.0 ~ 1.0

      const w = canvas.width
      const h = canvas.height

      // 1. 카메라 센서 배경 및 노이즈
      ctx.fillStyle = '#0a0d14'
      ctx.fillRect(0, 0, w, h)

      // 바닥 그리드 (작업대)
      drawWorkbench(ctx, w, h, feedId)

      // 2. 픽앤플레이스 물체 (빨간 블록, 오른쪽 상자)
      const blockPos = computeBlockPosition(cycleT, w, h, feedId)
      drawTargets(ctx, w, h, blockPos, feedId, active)

      // 3. 로봇 팔 역기구학 렌더링 (베이스, 링크1, 링크2, 손목, 그리퍼)
      drawRobotArm(ctx, w, h, cycleT, blockPos, feedId, active)

      // 4. 피지컬 AI 바운딩 박스 & 오브젝트 트래킹
      if (active || isMain) {
        drawBoundingBoxes(ctx, blockPos, feedId, cycleT)
      }

      // 5. 카메라 센서 스캔라인 효과
      drawSensorOverlay(ctx, w, h, isMain)

      animId = requestAnimationFrame(render)
    }

    animId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(animId)
    }
  }, [feedId, isMain, active])

  return (
    <canvas
      ref={canvasRef}
      width={isMain ? 640 : 320}
      height={isMain ? 360 : 180}
      className={`absolute inset-0 size-full object-cover select-none pointer-events-none ${className}`}
    />
  )
}

/* ─── Workbench / Table ─── */
function drawWorkbench(ctx: CanvasRenderingContext2D, w: number, h: number, feedId: string) {
  ctx.save()

  if (feedId === 'left_144_rgb' || feedId === 'depth') {
    // Top-down / Depth View (히트맵 그리드)
    ctx.fillStyle = '#061325'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(0, 200, 255, 0.15)'
    ctx.lineWidth = 1
    const gridSize = 24
    for (let x = 0; x < w; x += gridSize) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    for (let y = 0; y < h; y += gridSize) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }
  } else if (feedId === 'right_144_rgb' || feedId === 'wrist_rgb') {
    // Wrist close-up view (가까운 작업 영역)
    const grad = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w / 1.5)
    grad.addColorStop(0, '#161a24')
    grad.addColorStop(1, '#080a0f')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)'
    ctx.lineWidth = 1
    ctx.strokeRect(w * 0.2, h * 0.2, w * 0.6, h * 0.6)
  } else {
    // 3D Perspective Workbench
    const tableY = h * 0.72
    const grad = ctx.createLinearGradient(0, tableY, 0, h)
    grad.addColorStop(0, '#1c2230')
    grad.addColorStop(1, '#11151f')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.moveTo(0, tableY)
    ctx.lineTo(w, tableY)
    ctx.lineTo(w, h)
    ctx.lineTo(0, h)
    ctx.fill()

    // 원근 그리드 선
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
    ctx.lineWidth = 1
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath()
      ctx.moveTo(w / 2 + i * (w / 10), tableY)
      ctx.lineTo(w / 2 + i * (w / 3.5), h)
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.moveTo(0, tableY + (h - tableY) * 0.5)
    ctx.lineTo(w, tableY + (h - tableY) * 0.5)
    ctx.stroke()
  }

  ctx.restore()
}

/* ─── Targets (Red Block & Bin) ─── */
function computeBlockPosition(t: number, w: number, h: number, feedId: string) {
  // 0.0 ~ 0.3: Approach -> Pick
  // 0.3 ~ 0.6: Lift & Move to Right Bin
  // 0.6 ~ 0.8: Place into Bin
  // 0.8 ~ 1.0: Return to Home
  let pickX = w * 0.32
  let pickY = h * 0.72
  let placeX = w * 0.72
  let placeY = h * 0.72

  if (feedId === 'left_72_rgb') {
    pickX = w * 0.4
    placeX = w * 0.75
  } else if (feedId === 'right_72_rgb') {
    pickX = w * 0.25
    placeX = w * 0.6
  } else if (feedId === 'left_144_rgb' || feedId === 'depth') {
    pickX = w * 0.3
    pickY = h * 0.55
    placeX = w * 0.7
    placeY = h * 0.55
  } else if (feedId === 'right_144_rgb' || feedId === 'wrist_rgb') {
    pickX = w * 0.5
    pickY = h * 0.55
    placeX = w * 0.5
    placeY = h * 0.55
  }

  let x = pickX
  let y = pickY
  let held = false

  if (t < 0.3) {
    x = pickX
    y = pickY
    held = false
  } else if (t < 0.6) {
    const p = (t - 0.3) / 0.3
    // 포물선 이동
    x = pickX + (placeX - pickX) * p
    y = pickY - Math.sin(p * Math.PI) * (h * 0.25)
    held = true
  } else if (t < 0.8) {
    x = placeX
    y = placeY
    held = false
  } else {
    // Resetting block back to pick
    x = pickX
    y = pickY
    held = false
  }

  return { x, y, pickX, pickY, placeX, placeY, held }
}

function drawTargets(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  block: ReturnType<typeof computeBlockPosition>,
  feedId: string,
  _active: boolean,
) {
  ctx.save()

  // 1. Right Bin (수납 상자)
  if (feedId !== 'right_144_rgb' && feedId !== 'wrist_rgb') {
    ctx.fillStyle = '#1e293b'
    ctx.strokeStyle = '#38bdf8'
    ctx.lineWidth = 1.5
    const binW = w * 0.16
    const binH = h * 0.12
    const binX = block.placeX - binW / 2
    const binY = block.placeY - binH / 2

    ctx.fillRect(binX, binY, binW, binH)
    ctx.strokeRect(binX, binY, binW, binH)

    ctx.fillStyle = '#38bdf8'
    ctx.font = `${Math.max(9, Math.floor(w * 0.02))}px monospace`
    ctx.fillText('TARGET_BIN', binX + 4, binY + binH - 4)
  }

  // 2. Red Block (작업 대상 물체)
  const size = Math.max(14, w * 0.05)
  ctx.fillStyle = '#ef4444'
  ctx.shadowColor = '#ef4444'
  ctx.shadowBlur = 8
  ctx.fillRect(block.x - size / 2, block.y - size / 2, size, size)

  ctx.fillStyle = '#ffffff'
  ctx.font = `bold ${Math.max(8, Math.floor(w * 0.018))}px sans-serif`
  ctx.fillText('A', block.x - 3, block.y + 3)

  ctx.restore()
}

/* ─── 6-DOF Robot Arm Kinematics ─── */
function drawRobotArm(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  block: ReturnType<typeof computeBlockPosition>,
  feedId: string,
  _active: boolean,
) {
  ctx.save()

  if (feedId === 'right_144_rgb' || feedId === 'wrist_rgb') {
    // Wrist Eye-in-Hand View (그리퍼 핑거 2개가 위/양옆에서 물체를 잡는 시점)
    const gripGap = block.held ? w * 0.08 : w * 0.18 + Math.sin(t * 10) * 8
    const fingerW = w * 0.06
    const fingerH = h * 0.35

    ctx.fillStyle = '#475569'
    ctx.strokeStyle = '#94a3b8'
    ctx.lineWidth = 2

    // Left Finger
    ctx.fillRect(w / 2 - gripGap - fingerW, 0, fingerW, fingerH)
    ctx.strokeRect(w / 2 - gripGap - fingerW, 0, fingerW, fingerH)
    // Right Finger
    ctx.fillRect(w / 2 + gripGap, 0, fingerW, fingerH)
    ctx.strokeRect(w / 2 + gripGap, 0, fingerW, fingerH)

    // Wrist Center Mount
    ctx.fillStyle = '#334155'
    ctx.fillRect(w * 0.3, 0, w * 0.4, h * 0.1)

    ctx.restore()
    return
  }

  // 3D Robot Arm (Base -> Shoulder -> Elbow -> Wrist -> Gripper)
  const baseX = w * 0.5
  const baseY = h * 0.85

  // End Effector Target (로봇 손 끝이 블록을 추적)
  let targetX = block.x
  let targetY = block.y - (block.held ? 6 : 14)

  if (t >= 0.8) {
    // Home position
    targetX = w * 0.5
    targetY = h * 0.45
  }

  // 2-Link Inverse Kinematics 계산
  const L1 = h * 0.36
  const L2 = h * 0.34

  const dx = targetX - baseX
  const dy = targetY - (baseY - h * 0.08)
  const dist = Math.min(Math.sqrt(dx * dx + dy * dy), L1 + L2 - 2)

  const angleToTarget = Math.atan2(dy, dx)
  const cosElbow = (L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2)
  const elbowAngle = Math.PI - Math.acos(Math.max(-1, Math.min(1, cosElbow)))

  const shoulderAngle =
    angleToTarget - Math.atan2(L2 * Math.sin(elbowAngle), L1 + L2 * Math.cos(elbowAngle))

  const shoulderX = baseX
  const shoulderY = baseY - h * 0.08
  const elbowX = shoulderX + Math.cos(shoulderAngle) * L1
  const elbowY = shoulderY + Math.sin(shoulderAngle) * L1
  const wristX = elbowX + Math.cos(shoulderAngle + elbowAngle) * L2
  const wristY = elbowY + Math.sin(shoulderAngle + elbowAngle) * L2

  // 1. Robot Base
  ctx.fillStyle = '#1e293b'
  ctx.strokeStyle = '#475569'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.ellipse(baseX, baseY, w * 0.08, h * 0.04, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.fillRect(baseX - w * 0.05, shoulderY, w * 0.1, baseY - shoulderY)
  ctx.strokeRect(baseX - w * 0.05, shoulderY, w * 0.1, baseY - shoulderY)

  // 2. Link 1 (Upper Arm)
  ctx.strokeStyle = '#38bdf8'
  ctx.lineWidth = Math.max(6, w * 0.02)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(shoulderX, shoulderY)
  ctx.lineTo(elbowX, elbowY)
  ctx.stroke()

  // 3. Link 2 (Forearm)
  ctx.strokeStyle = '#0ea5e9'
  ctx.lineWidth = Math.max(5, w * 0.016)
  ctx.beginPath()
  ctx.moveTo(elbowX, elbowY)
  ctx.lineTo(wristX, wristY)
  ctx.stroke()

  // 4. Joints (Shoulder, Elbow, Wrist)
  ctx.fillStyle = '#ffffff'
  ;[
    [shoulderX, shoulderY],
    [elbowX, elbowY],
    [wristX, wristY],
  ].forEach(([jx, jy]) => {
    ctx.beginPath()
    ctx.arc(jx, jy, Math.max(4, w * 0.012), 0, Math.PI * 2)
    ctx.fill()
  })

  // 5. Gripper (Two Fingers)
  ctx.strokeStyle = '#cbd5e1'
  ctx.lineWidth = 3
  const gAngle = Math.atan2(targetY - wristY, targetX - wristX)
  const gLen = Math.max(10, w * 0.035)
  const gSpan = block.held ? 6 : 14

  ctx.beginPath()
  ctx.moveTo(wristX - Math.sin(gAngle) * gSpan, wristY + Math.cos(gAngle) * gSpan)
  ctx.lineTo(
    wristX - Math.sin(gAngle) * gSpan + Math.cos(gAngle) * gLen,
    wristY + Math.cos(gAngle) * gSpan + Math.sin(gAngle) * gLen,
  )
  ctx.moveTo(wristX + Math.sin(gAngle) * gSpan, wristY - Math.cos(gAngle) * gSpan)
  ctx.lineTo(
    wristX + Math.sin(gAngle) * gSpan + Math.cos(gAngle) * gLen,
    wristY - Math.cos(gAngle) * gSpan + Math.sin(gAngle) * gLen,
  )
  ctx.stroke()

  ctx.restore()
}

/* ─── Object Tracking & Bounding Box ─── */
function drawBoundingBoxes(
  ctx: CanvasRenderingContext2D,
  block: ReturnType<typeof computeBlockPosition>,
  feedId: string,
  _cycleT: number,
) {
  ctx.save()
  const pad = 8
  const bx = block.x - 12 - pad
  const by = block.y - 12 - pad
  const bw = 24 + pad * 2
  const bh = 24 + pad * 2

  ctx.strokeStyle = '#22c55e'
  ctx.lineWidth = 1.2
  ctx.strokeRect(bx, by, bw, bh)

  // Label tag
  ctx.fillStyle = '#22c55e'
  ctx.fillRect(bx, by - 14, 82, 14)

  ctx.fillStyle = '#000000'
  ctx.font = 'bold 9px monospace'
  ctx.fillText('red_block 98%', bx + 2, by - 3)

  // Target Box Bounding
  if (feedId !== 'right_144_rgb' && feedId !== 'wrist_rgb') {
    const tx = block.placeX - 25
    const ty = block.placeY - 15
    ctx.strokeStyle = '#38bdf8'
    ctx.strokeRect(tx, ty, 50, 30)

    ctx.fillStyle = '#38bdf8'
    ctx.fillRect(tx, ty - 14, 76, 14)
    ctx.fillStyle = '#000000'
    ctx.fillText('target_bin 96%', tx + 2, ty - 3)
  }

  ctx.restore()
}

/* ─── Sensor Scanline & Vignette Overlay ─── */
function drawSensorOverlay(ctx: CanvasRenderingContext2D, w: number, h: number, isMain: boolean) {
  ctx.save()

  // Scanline
  ctx.fillStyle = 'rgba(255, 255, 255, 0.015)'
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1)
  }

  // Camera Crosshair Center
  if (isMain) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)'
    ctx.lineWidth = 1
    const cx = w / 2
    const cy = h / 2
    ctx.beginPath()
    ctx.moveTo(cx - 10, cy)
    ctx.lineTo(cx + 10, cy)
    ctx.moveTo(cx, cy - 10)
    ctx.lineTo(cx, cy + 10)
    ctx.stroke()
  }

  ctx.restore()
}
