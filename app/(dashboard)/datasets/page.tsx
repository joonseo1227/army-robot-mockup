'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Search, Upload, Plus, X, Zap, Trash2 } from 'lucide-react'
import {
  PageHeader, Card, Select, StatusBadge, PrimaryButton, OutlineButton, Field, TextInput,
} from '@/components/dashboard-ui'
import { cn } from '@/lib/utils'
import type { Dataset } from '@/lib/mock-store'

export default function DatasetsPage() {
  const [datasets, setDatasets] = useState<Dataset[]>([])
  const [summary, setSummary]   = useState({ total: 0, lerobot: 0, rosbag: 0 })
  const [loading, setLoading]   = useState(true)
  const [toast, setToast]       = useState<string | null>(null)

  // 필터 상태
  const [search, setSearch]             = useState('')
  const [formatFilter, setFormatFilter] = useState('전체 형식')
  const [periodFilter, setPeriodFilter] = useState('전체 기간')

  // 새 데이터셋 모달 상태
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newDataset, setNewDataset]           = useState({ name: '', desc: '', format: 'LeRobot' as 'LeRobot' | 'ROS Bag' })

  // 업로드 모달 상태
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [uploadData, setUploadData]           = useState({ name: '', desc: '', format: 'ROS Bag' as 'LeRobot' | 'ROS Bag' })

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  useEffect(() => {
    fetch('/api/datasets')
      .then((r) => {
        if (!r.ok) throw new Error('Network error')
        return r.json()
      })
      .then(({ datasets: d, summary: s }: { datasets: Dataset[]; summary: typeof summary }) => {
        if (d) setDatasets(d)
        if (s) setSummary(s)
        setLoading(false)
      })
      .catch((err) => {
        console.warn('Datasets fetch fallback used:', err)
        setLoading(false)
      })
  }, [])

  async function handleCreate() {
    if (!newDataset.name) return
    const res = await fetch('/api/datasets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create', ...newDataset }),
    })
    const data = await res.json()
    if (data.ok) {
      setDatasets((prev) => [data.dataset, ...prev])
      setSummary((s) => ({
        ...s,
        total: s.total + 1,
        lerobot: newDataset.format === 'LeRobot' ? s.lerobot + 1 : s.lerobot,
        rosbag: newDataset.format === 'ROS Bag' ? s.rosbag + 1 : s.rosbag,
      }))
      showToast(`'${data.dataset.name}' 데이터셋이 생성되었습니다.`)
    }
    setShowCreateModal(false)
    setNewDataset({ name: '', desc: '', format: 'LeRobot' })
  }

  async function handleUpload() {
    if (!uploadData.name) return
    const res = await fetch('/api/datasets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'upload', ...uploadData }),
    })
    const data = await res.json()
    if (data.ok) {
      setDatasets((prev) => [data.dataset, ...prev])
      setSummary((s) => ({
        ...s,
        total: s.total + 1,
        lerobot: uploadData.format === 'LeRobot' ? s.lerobot + 1 : s.lerobot,
        rosbag: uploadData.format === 'ROS Bag' ? s.rosbag + 1 : s.rosbag,
      }))
      showToast(`'${data.dataset.name}' 데이터셋이 업로드되었습니다.`)
    }
    setShowUploadModal(false)
    setUploadData({ name: '', desc: '', format: 'ROS Bag' })
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`'${name}' 데이터셋을 영구 삭제하시겠습니까?`)) return
    const res = await fetch('/api/datasets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete', id }),
    })
    const data = await res.json()
    if (data.ok) {
      setDatasets((prev) => prev.filter((d) => d.id !== id))
      setSummary((s) => {
        const isLeRobot = data.removed?.format === 'LeRobot'
        return {
          total: Math.max(0, s.total - 1),
          lerobot: isLeRobot ? Math.max(0, s.lerobot - 1) : s.lerobot,
          rosbag: !isLeRobot ? Math.max(0, s.rosbag - 1) : s.rosbag,
        }
      })
      showToast(`'${name}' 데이터셋이 삭제되었습니다.`)
    }
  }

  // 필터링 계산
  const now = Date.now()
  const DAY = 24 * 60 * 60 * 1000

  const filteredDatasets = datasets.filter((d) => {
    if (search && !d.name.toLowerCase().includes(search.toLowerCase()) && !d.desc.toLowerCase().includes(search.toLowerCase())) {
      return false
    }
    if (formatFilter === 'LeRobot' && d.format !== 'LeRobot') return false
    if (formatFilter === 'ROS Bag' && d.format !== 'ROS Bag') return false

    if (d.createdAt) {
      if (periodFilter === '최근 7일' && now - d.createdAt > 7 * DAY) return false
      if (periodFilter === '최근 30일' && now - d.createdAt > 30 * DAY) return false
    }

    return true
  })

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center">
        <span className="text-sm text-muted-foreground">데이터 로드 중...</span>
      </div>
    )
  }

  return (
    <>
      {/* Toast Notification */}
      <div
        className={cn(
          'fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-border bg-card px-5 py-3 text-[13px] font-medium text-foreground shadow-lg transition-all duration-300',
          toast ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none',
        )}
      >
        {toast}
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">새 데이터셋 생성</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="size-4" />
              </button>
            </div>
            <div className="space-y-4">
              <Field label="데이터셋 이름">
                <TextInput
                  placeholder="예: pick_place_demo_v1"
                  value={newDataset.name}
                  onChange={(e) => setNewDataset((p) => ({ ...p, name: e.target.value }))}
                />
              </Field>
              <Field label="설명 (선택)">
                <TextInput
                  placeholder="예: 로봇 팔 집기 작업 데이터셋"
                  value={newDataset.desc}
                  onChange={(e) => setNewDataset((p) => ({ ...p, desc: e.target.value }))}
                />
              </Field>
              <Field label="포맷">
                <Select
                  options={['LeRobot', 'ROS Bag']}
                  onSelect={(v) => setNewDataset((p) => ({ ...p, format: v as any }))}
                />
              </Field>
            </div>
            <div className="mt-6 flex gap-2">
              <OutlineButton className="flex-1 justify-center" onClick={() => setShowCreateModal(false)}>취소</OutlineButton>
              <PrimaryButton className="flex-1 justify-center" onClick={handleCreate}>생성</PrimaryButton>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={() => setShowUploadModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">외부 데이터셋 업로드</h3>
              <button onClick={() => setShowUploadModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="size-4" />
              </button>
            </div>
            <div className="space-y-4">
              <Field label="데이터셋 이름">
                <TextInput
                  placeholder="예: rosbag_raw_recording_01"
                  value={uploadData.name}
                  onChange={(e) => setUploadData((p) => ({ ...p, name: e.target.value }))}
                />
              </Field>
              <Field label="설명">
                <TextInput
                  placeholder="예: ROS Bag 원천 파일 업로드"
                  value={uploadData.desc}
                  onChange={(e) => setUploadData((p) => ({ ...p, desc: e.target.value }))}
                />
              </Field>
              <Field label="파일 형식">
                <Select
                  options={['ROS Bag', 'LeRobot']}
                  onSelect={(v) => setUploadData((p) => ({ ...p, format: v as any }))}
                />
              </Field>
            </div>
            <div className="mt-6 flex gap-2">
              <OutlineButton className="flex-1 justify-center" onClick={() => setShowUploadModal(false)}>취소</OutlineButton>
              <PrimaryButton className="flex-1 justify-center" onClick={handleUpload}>업로드 시작</PrimaryButton>
            </div>
          </div>
        </div>
      )}

      <PageHeader
        title="데이터셋"
        actions={
          <>
            <OutlineButton onClick={() => setShowUploadModal(true)}>
              <Upload className="size-4" aria-hidden /> 외부 업로드
            </OutlineButton>
            <PrimaryButton onClick={() => setShowCreateModal(true)}>
              <Plus className="size-4" aria-hidden /> 새 데이터셋
            </PrimaryButton>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="text"
            placeholder="데이터셋 이름 또는 설명 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-input bg-card py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
          />
        </div>
        <Select
          className="w-36"
          options={['전체 형식', 'LeRobot', 'ROS Bag']}
          onSelect={setFormatFilter}
        />
        <Select
          className="w-36"
          options={['전체 기간', '최근 7일', '최근 30일']}
          onSelect={setPeriodFilter}
        />
      </div>

      <p className="mb-4 text-[13px] text-muted-foreground">
        총 {summary.total}개 · LeRobot {summary.lerobot}개 · ROS Bag {summary.rosbag}개
        {filteredDatasets.length !== datasets.length && ` (필터 적용됨: ${filteredDatasets.length}개 표시)`}
      </p>

      <Card className="p-0">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th className="px-5 py-3 font-medium">데이터셋</th>
              <th className="px-5 py-3 font-medium">형식</th>
              <th className="px-5 py-3 font-medium">에피소드</th>
              <th className="px-5 py-3 font-medium">최근 변경</th>
              <th className="px-5 py-3 font-medium">상태</th>
              <th className="px-5 py-3 font-medium text-right">관리 / 파이프라인</th>
            </tr>
          </thead>
          <tbody>
            {filteredDatasets.map((d, i) => (
              <tr key={d.id} className={i !== filteredDatasets.length - 1 ? 'border-b border-border' : ''}>
                <td className="px-5 py-4">
                  <Link href={`/datasets/${d.id}`} className="group block">
                    <span className="text-sm font-semibold text-foreground group-hover:text-primary">{d.name}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{d.desc}</span>
                  </Link>
                </td>
                <td className="px-5 py-4 text-[13px] text-foreground">{d.format}</td>
                <td className="px-5 py-4 text-[13px] text-foreground font-mono">{d.episodes}</td>
                <td className="px-5 py-4 text-[13px] text-muted-foreground">{d.changed}</td>
                <td className="px-5 py-4">
                  <StatusBadge tone={d.tone}>{d.status}</StatusBadge>
                </td>
                <td className="px-5 py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    {(d.status === '사용 가능' || d.status === '학습 가능') && (
                      <Link href={`/training?dataset=${encodeURIComponent(d.name)}`}>
                        <button className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 px-2.5 py-1 text-xs font-semibold text-primary transition-colors">
                          <Zap className="size-3" /> 모델 학습
                        </button>
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(d.id, d.name)}
                      title="데이터셋 삭제"
                      className="p-1 text-muted-foreground hover:text-destructive transition-colors opacity-60 hover:opacity-100"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredDatasets.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-xs text-muted-foreground">
                  조건에 맞는 데이터셋이 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      <p className="mt-4 text-xs text-muted-foreground">
        수집된 에피소드 데이터셋을 열어 품질을 검수하고 즉시 정책 모델(ACT, Diffusion) 학습으로 연결할 수 있습니다.
      </p>
    </>
  )
}
