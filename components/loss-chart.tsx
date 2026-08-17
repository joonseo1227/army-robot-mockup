'use client'

const W = 900
const H = 200
const PAD = 16

function buildPath(data: number[]) {
  if (!data || data.length === 0) return ''
  if (data.length === 1) {
    const y = PAD + ((0.5 - data[0]) / (0.5 - 0.05)) * (H - PAD * 2)
    return `M ${PAD} ${y} L ${W - PAD} ${y}`
  }

  const max = Math.max(0.4, ...data) * 1.1
  const min = Math.max(0, Math.min(0.05, ...data) * 0.9)
  const range = max - min || 1

  const stepX = (W - PAD * 2) / (data.length - 1)
  const points = data.map((v, i) => {
    const x = PAD + i * stepX
    const y = PAD + ((max - v) / range) * (H - PAD * 2)
    return [x, Math.max(PAD, Math.min(H - PAD, y))] as const
  })

  // smooth path using Catmull-Rom -> Bezier
  let d = `M ${points[0][0]} ${points[0][1]}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? 0 : i - 1]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1]
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2[0]} ${p2[1]}`
  }
  return d
}

const defaultTrain = [
  0.42, 0.31, 0.24, 0.2, 0.17, 0.16, 0.17, 0.19, 0.2, 0.19, 0.17, 0.15, 0.14,
  0.15, 0.16, 0.16, 0.15, 0.14, 0.13, 0.125,
]
const defaultVal = [
  0.46, 0.35, 0.28, 0.24, 0.21, 0.2, 0.21, 0.23, 0.24, 0.23, 0.21, 0.19, 0.18,
  0.19, 0.2, 0.2, 0.19, 0.18, 0.17, 0.165,
]

interface LossChartProps {
  trainHistory?: number[]
  valHistory?: number[]
}

export function LossChart({ trainHistory, valHistory }: LossChartProps) {
  const trainData = (trainHistory && trainHistory.length > 0) ? trainHistory : defaultTrain
  const valData   = (valHistory && valHistory.length > 0) ? valHistory : defaultVal

  const trainPath = buildPath(trainData)
  const valPath   = buildPath(valData)

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-44 w-full"
      preserveAspectRatio="none"
      role="img"
      aria-label="학습 Loss 그래프"
    >
      {[0.25, 0.5, 0.75].map((r) => (
        <line
          key={r}
          x1={PAD}
          x2={W - PAD}
          y1={PAD + r * (H - PAD * 2)}
          y2={PAD + r * (H - PAD * 2)}
          stroke="var(--border)"
          strokeWidth={1}
          strokeDasharray="4 4"
        />
      ))}
      {valPath && (
        <path
          d={valPath}
          fill="none"
          stroke="var(--chart-2)"
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      )}
      {trainPath && (
        <path
          d={trainPath}
          fill="none"
          stroke="var(--chart-1)"
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  )
}
