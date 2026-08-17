import { NextResponse } from 'next/server'
import { store } from '@/lib/mock-store'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const decodedId = decodeURIComponent(id)

  const dataset = store.datasets.find(
    (d) => d.id === decodedId || d.name === decodedId || d.id.toLowerCase() === decodedId.toLowerCase(),
  )

  if (!dataset) {
    return NextResponse.json({ error: 'not found' }, { status: 404 })
  }

  return NextResponse.json({ dataset })
}
