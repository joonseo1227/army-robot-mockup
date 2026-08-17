import { NextResponse } from 'next/server'
import { computeOverviewStats, computeActiveTasks } from '@/lib/mock-store'

export async function GET() {
  return NextResponse.json({
    stats: computeOverviewStats(),
    activeTasks: computeActiveTasks(),
  })
}
