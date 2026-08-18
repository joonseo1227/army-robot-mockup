'use client'

import { useState, useEffect } from 'react'
import { Plus, RefreshCw, X, Trash2 } from 'lucide-react'
import {
  PageHeader, Card, StatCard, StatusBadge,
  Field, TextInput, PrimaryButton, OutlineButton,
} from '@/components/dashboard-ui'
import { cn } from '@/lib/utils'
import type { Robot, RobotTone } from '@/lib/mock-store'

interface SystemData {
  cpu:      { label: string; value: string; pct: number; cores: number }
  memory:   { label: string; value: string; used: number; total: number }
  storage:  { label: string; value: string; free: number; total: number }
  rosNodes: { label: string; value: string; count: number }
}

export default function RobotsPage() {
  const [robots, setRobots]     = useState<Robot[]>([])
  const [system, setSystem]     = useState<SystemData | null>(null)
  const [loading, setLoading]   = useState(true)
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [reconnecting, setReconnecting] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [newRobot, setNewRobot] = useState({ name: '', domainId: '', ip: '' })
  const [toast, setToast]       = useState<string | null>(null)

  // 선택된 로봇의 폼 제어 상태
  const [formValues, setFormValues] = useState({
    domainId: '',
    namespace: '',
    bridge: '',
    imageServer: '',
  })

  /* initial fetch */
  useEffect(() => {
    fetch('/api/robots')
      .then((r) => {
        if (!r.ok) throw new Error('Network error')
        return r.json()
      })
      .then(({ robots: r, system: s }: { robots: Robot[]; system: SystemData }) => {
        if (r) setRobots(r)
        if (s) setSystem(s)
        if (r && r.length > 0) {
          setFormValues({
            domainId: r[0].domainId,
            namespace: r[0].namespace,
            bridge: r[0].bridge,
            imageServer: r[0].imageServer,
          })
        }
        setLoading(false)
      })
      .catch((err) => {
        console.warn('Robots fetch fallback used:', err)
        setLoading(false)
      })
  }, [])

  // 선택 로봇 변경 시 폼 상태 동기화
  const selected = robots[selectedIdx]
  useEffect(() => {
    if (selected) {
      setFormValues({
        domainId: selected.domainId,
        namespace: selected.namespace,
        bridge: selected.bridge,
        imageServer: selected.imageServer,
      })
    }
  }, [selectedIdx, selected?.name])

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  async function handleReconnect() {
    if (reconnecting || !selected) return
    setReconnecting(true)
    setRobots((prev) =>
      prev.map((r, i) =>
        i === selectedIdx ? { ...r, status: '재연결 중...', tone: 'muted' as RobotTone } : r,
      ),
    )
    const res = await fetch(`/api/robots/${encodeURIComponent(selected.name)}/reconnect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formValues),
    })
    const data = await res.json()
    if (data.ok) {
      setRobots((prev) => prev.map((r, i) => (i === selectedIdx ? data.robot : r)))
      showToast(`${selected.name} 설정 적용 및 재연결 완료`)
    }
    setReconnecting(false)
  }

  async function handleDeleteRobot(name: string) {
    if (!confirm(`${name} 로봇의 연결을 해제하시겠습니까?`)) return
    const res = await fetch('/api/robots', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete', name }),
    })
    const data = await res.json()
    if (data.ok) {
      setRobots((prev) => prev.filter((r) => r.name !== name))
      if (selectedIdx >= robots.length - 1) {
        setSelectedIdx(Math.max(0, robots.length - 2))
      }
      showToast(`${name} 로봇 연결 해제됨`)
    }
  }

  async function handleAddRobot() {
    if (!newRobot.name || !newRobot.domainId || !newRobot.ip) return
    const res = await fetch('/api/robots', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add', ...newRobot }),
    })
    const data = await res.json()
    if (data.ok) {
      setRobots((prev) => [...prev, data.robot])
      setSelectedIdx(robots.length)
      showToast(`${data.robot.name} 연결 요청 전송됨`)
    }
    setShowAddModal(false)
    setNewRobot({ name: '', domainId: '', ip: '' })
  }

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center">
        <span className="text-sm text-muted-foreground">데이터 로드 중...</span>
      </div>
    )
  }

  return (
    <>
      {/* Toast */}
      <div
        className={cn(
          'fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-border bg-card px-5 py-3 text-[13px] font-medium text-foreground shadow-lg transition-all duration-300',
          toast ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none',
        )}
      >
        {toast}
      </div>

      {/* Add Robot Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">새 로봇 연결</h3>
              <button onClick={() => setShowAddModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="size-4" />
              </button>
            </div>
            <div className="space-y-4">
              <Field label="로봇 이름">
                <TextInput
                  placeholder="예: AR-15"
                  value={newRobot.name}
                  onChange={(e) => setNewRobot((p) => ({ ...p, name: e.target.value }))}
                />
              </Field>
              <Field label="ROS_DOMAIN_ID">
                <TextInput
                  placeholder="예: 15"
                  value={newRobot.domainId}
                  onChange={(e) => setNewRobot((p) => ({ ...p, domainId: e.target.value }))}
                />
              </Field>
              <Field label="IP 주소">
                <TextInput
                  placeholder="예: 192.168.10.35"
                  value={newRobot.ip}
                  onChange={(e) => setNewRobot((p) => ({ ...p, ip: e.target.value }))}
                />
              </Field>
            </div>
            <div className="mt-6 flex gap-2">
              <OutlineButton className="flex-1 justify-center" onClick={() => setShowAddModal(false)}>취소</OutlineButton>
              <PrimaryButton className="flex-1 justify-center" onClick={handleAddRobot}>연결</PrimaryButton>
            </div>
          </div>
        </div>
      )}

      <PageHeader
        title="로봇 연결"
        actions={
          <PrimaryButton onClick={() => setShowAddModal(true)}>
            <Plus className="size-4" aria-hidden />로봇 연결
          </PrimaryButton>
        }
      />

      {system && (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="CPU"       value={system.cpu.value}      hint={`${system.cpu.cores} cores · 정상`} hintTone="success" />
          <StatCard label="메모리"    value={system.memory.value}   hint={`${system.memory.total} GB 중 사용`} />
          <StatCard label="저장 공간" value={system.storage.value}  hint={`${system.storage.total / 1000} TB 중 남음`} />
          <StatCard label="ROS 2 노드" value={system.rosNodes.value} hint="모두 응답 중" hintTone="success" />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-0">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <h2 className="text-sm font-semibold text-foreground">연결된 로봇</h2>
            <span className="text-[13px] text-muted-foreground">{robots.length}대</span>
          </div>
          <ul>
            {robots.map((r, i) => (
              <li
                key={r.name}
                onClick={() => setSelectedIdx(i)}
                className={cn(
                  'flex cursor-pointer items-center justify-between px-5 py-3.5 transition-colors',
                  i !== robots.length - 1 && 'border-b border-border',
                  selectedIdx === i ? 'bg-accent/60' : 'hover:bg-secondary/50',
                )}
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">{r.name}</p>
                  <p className="mt-0.5 font-mono text-xs text-muted-foreground">{r.meta}</p>
                </div>
                <div className="flex items-center gap-3">
                  {r.tone === 'active' ? (
                    <span className="text-[13px] font-medium text-primary">{r.status}</span>
                  ) : r.tone === 'warning' ? (
                    <StatusBadge tone="warning">{r.status}</StatusBadge>
                  ) : (
                    <span className="text-[13px] text-muted-foreground">{r.status}</span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDeleteRobot(r.name)
                    }}
                    title="연결 해제"
                    className="p-1 text-muted-foreground opacity-40 hover:opacity-100 hover:text-destructive transition-all"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </li>
            ))}
            {robots.length === 0 && (
              <li className="px-5 py-8 text-center text-xs text-muted-foreground">
                연결된 로봇이 없습니다. 상단의 '로봇 연결' 버튼을 눌러 새 로봇을 추가하세요.
              </li>
            )}
          </ul>
        </Card>

        {selected && (
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">{selected.name} 연결 설정</h2>
              <button
                type="button"
                onClick={() => handleDeleteRobot(selected.name)}
                className="text-xs text-destructive hover:underline flex items-center gap-1"
              >
                <Trash2 className="size-3" /> 로봇 삭제
              </button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">변경 사항은 다시 연결할 때 적용됩니다.</p>
            <div className="mt-5 space-y-4">
              <Field label="ROS_DOMAIN_ID">
                <TextInput
                  value={formValues.domainId}
                  onChange={(e) => setFormValues((p) => ({ ...p, domainId: e.target.value }))}
                />
              </Field>
              <Field label="Namespace">
                <TextInput
                  value={formValues.namespace}
                  onChange={(e) => setFormValues((p) => ({ ...p, namespace: e.target.value }))}
                />
              </Field>
              <Field label="Bridge endpoint">
                <TextInput
                  value={formValues.bridge}
                  onChange={(e) => setFormValues((p) => ({ ...p, bridge: e.target.value }))}
                />
              </Field>
              <Field label="Image server">
                <TextInput
                  value={formValues.imageServer}
                  onChange={(e) => setFormValues((p) => ({ ...p, imageServer: e.target.value }))}
                />
              </Field>
              <PrimaryButton
                onClick={handleReconnect}
                disabled={reconnecting}
                className={cn('w-full justify-center', reconnecting && 'opacity-60 cursor-not-allowed')}
              >
                <RefreshCw className={cn('size-4', reconnecting && 'animate-spin')} aria-hidden />
                {reconnecting ? '설정 적용 및 연결 중...' : '설정 적용 및 다시 연결'}
              </PrimaryButton>
            </div>
          </Card>
        )}
      </div>
    </>
  )
}
