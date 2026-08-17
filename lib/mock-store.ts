/**
 * Mock data store — 실제 백엔드 없이 데모용 in-memory 상태를 관리합니다.
 */

/* ─── Types ───────────────────────────────────────────────── */

export type RobotTone = 'active' | 'muted' | 'warning'

export interface Robot {
  name: string
  meta: string
  status: string
  tone: RobotTone
  domainId: string
  namespace: string
  bridge: string
  imageServer: string
}

export type DatasetTone = 'success' | 'warning' | 'muted'

export interface EpisodeItem {
  id: string
  title: string
  meta: string
  time: string
  status: string
  tone: 'primary' | 'warning' | 'success'
}

export interface Dataset {
  id: string
  name: string
  desc: string
  format: 'LeRobot' | 'ROS Bag'
  episodes: string
  changed: string
  createdAt: number
  robot?: string
  task?: string
  topics?: string
  qualityStats?: { label: string; value: string }[]
  lineage?: string[]
  episodeList?: EpisodeItem[]
  status: string
  tone: DatasetTone
}

export type RecordingPhase = 'idle' | 'warmup' | 'recording' | 'resetting' | 'paused' | 'done'

export interface RecordingState {
  phase: RecordingPhase
  episode: number
  totalEpisodes: number
  elapsed: number
  robot: string
  task: string
  datasetName: string
  topics: string
  format: string
  createdDatasetId?: string
}

export type TrainingPhase = 'idle' | 'running' | 'done'

export interface TrainingJob {
  phase: TrainingPhase
  policy: string
  dataset: string
  device: string
  outputFolder: string
  steps: number
  epoch: number
  totalEpochs: number
  loss: number
  checkpoint: number
  elapsedSecs: number
  trainLossHistory: number[]
  valLossHistory: number[]
  logs: string[]
}

export type InferencePhase = 'idle' | 'starting' | 'running' | 'paused' | 'done'

export interface InferenceState {
  phase: InferencePhase
  robot: string
  model: string
  checkpoint: string
  episode: number
  totalEpisodes: number
  elapsed: number
  latencyMs: number
}

/* ─── Initial data ────────────────────────────────────────── */

const now = Date.now()
const DAY = 24 * 60 * 60 * 1000

export const store = {
  /* System */
  system: {
    cpu:      { label: 'CPU',       value: '42%',    pct: 42, cores: 8 },
    memory:   { label: '메모리',    value: '11.2 GB', used: 11.2, total: 32 },
    storage:  { label: '저장 공간', value: '628 GB',  free: 628, total: 1000 },
    rosNodes: { label: 'ROS 2 노드', value: '36개',   count: 36 },
  },

  /* Robots */
  robots: [
    {
      name: 'AR-07',
      meta: 'ROS_DOMAIN_ID 7 · 192.168.10.27',
      status: '데이터 수신 중',
      tone: 'active' as RobotTone,
      domainId: '7',
      namespace: '/ar07',
      bridge: 'ws://192.168.10.27:9090',
      imageServer: 'http://192.168.10.27:8080',
    },
    {
      name: 'AR-04',
      meta: 'ROS_DOMAIN_ID 4 · 192.168.10.24',
      status: '추론 실행 중',
      tone: 'active' as RobotTone,
      domainId: '4',
      namespace: '/ar04',
      bridge: 'ws://192.168.10.24:9090',
      imageServer: 'http://192.168.10.24:8080',
    },
    {
      name: 'AR-11',
      meta: 'ROS_DOMAIN_ID 11 · 192.168.10.31',
      status: '대기',
      tone: 'muted' as RobotTone,
      domainId: '11',
      namespace: '/ar11',
      bridge: 'ws://192.168.10.31:9090',
      imageServer: 'http://192.168.10.31:8080',
    },
    {
      name: 'AR-13',
      meta: 'ROS_DOMAIN_ID 13 · 192.168.10.33',
      status: '확인 필요',
      tone: 'warning' as RobotTone,
      domainId: '13',
      namespace: '/ar13',
      bridge: 'ws://192.168.10.33:9090',
      imageServer: 'http://192.168.10.33:8080',
    },
  ] as Robot[],

  /* Datasets */
  datasets: [
    {
      id: 'pick_place_v3',
      name: 'pick_place_v3',
      desc: 'Pick the red block and place it in the right bin.',
      format: 'LeRobot' as const,
      episodes: '128',
      changed: '1분 전',
      createdAt: now - 60 * 1000,
      robot: 'AR-07',
      task: 'Pick the red block and place it in the right bin.',
      topics: '5개 카메라 토픽',
      qualityStats: [
        { label: '프롬프트 완성도', value: '98.5%' },
        { label: '영상 동기화', value: '99.9%' },
        { label: '관절 데이터 결측', value: '0.1%' },
        { label: '액션 레이블', value: '128 / 128' },
      ],
      lineage: [
        'AR-07 / 실시간 텔레오퍼레이션 수집',
        'LeRobot 변환 v2.1',
        'prompt/tag 품질 검수 완료',
        'pick_place_v3',
      ],
      episodeList: [
        { id: 'EP-0128', title: 'Pick the red block and place it in the right bin.', meta: '5 camera · joint · force · action', time: '01:00', status: '검수 완료', tone: 'success' },
        { id: 'EP-0127', title: 'Pick the red block and place it in the right bin.', meta: '5 camera · joint · force · action', time: '00:58', status: '검수 완료', tone: 'success' },
        { id: 'EP-0126', title: 'Pick the red block and place it in the right bin.', meta: '5 camera · joint · force · action', time: '01:02', status: '검수 완료', tone: 'success' },
        { id: 'EP-0125', title: 'Pick the red block and place it in the right bin.', meta: '5 camera · joint · force · action', time: '00:55', status: '검수 완료', tone: 'success' },
        { id: 'EP-0124', title: 'Pick the red block and place it in the right bin.', meta: '5 camera · joint · force · action', time: '01:04', status: '검수 완료', tone: 'success' },
      ],
      status: '사용 가능',
      tone: 'success' as DatasetTone,
    },
    {
      id: 'warehouse_patrol_v2',
      name: 'warehouse_patrol_v2',
      desc: '물류 창고 내 지정 경로 순찰 및 장애물 회피',
      format: 'LeRobot' as const,
      episodes: '84',
      changed: '2시간 전',
      createdAt: now - 2 * 60 * 60 * 1000,
      robot: 'AR-04',
      task: 'Navigate through warehouse aisles and avoid obstacles.',
      topics: '5개 카메라 토픽',
      qualityStats: [
        { label: '프롬프트 완성도', value: '95.2%' },
        { label: '영상 동기화', value: '99.4%' },
        { label: '관절 데이터 결측', value: '0.4%' },
        { label: '액션 레이블', value: '84 / 84' },
      ],
      lineage: [
        'AR-04 / 자율 순찰 주행 로깅',
        'LeRobot 데이터셋 변환',
        'warehouse_patrol_v2',
      ],
      episodeList: [
        { id: 'EP-0084', title: '창고 3구역 순찰 및 복귀', meta: '5 camera · lidar · odometry', time: '02:15', status: '검수 완료', tone: 'success' },
        { id: 'EP-0083', title: '창고 2구역 순찰', meta: '5 camera · lidar · odometry', time: '01:50', status: '검수 완료', tone: 'success' },
        { id: 'EP-0082', title: '장애물 감지 및 우회 경로 주행', meta: '5 camera · lidar · odometry', time: '02:05', status: '검수 완료', tone: 'success' },
      ],
      status: '사용 가능',
      tone: 'success' as DatasetTone,
    },
    {
      id: 'door_opening_raw',
      name: 'door_opening_raw',
      desc: '문 손잡이를 잡고 당겨서 문 열기',
      format: 'LeRobot' as const,
      episodes: '42',
      changed: '어제',
      createdAt: now - 1 * DAY,
      robot: 'AR-11',
      task: 'Grasp the door handle and pull to open.',
      status: '검수 필요',
      tone: 'warning' as DatasetTone,
    },
    {
      id: 'legacy_rosbag_08',
      name: 'legacy_rosbag_08',
      desc: '변환 대기 중인 원천 ROS Bag 파일',
      format: 'ROS Bag' as const,
      episodes: '—',
      changed: '3일 전',
      createdAt: now - 3 * DAY,
      robot: 'AR-07',
      status: '처리 중',
      tone: 'muted' as DatasetTone,
    },
  ] as Dataset[],

  /* Data collection */
  recording: {
    phase: 'idle' as RecordingPhase,
    episode: 0,
    totalEpisodes: 5,
    elapsed: 0,
    robot: 'AR-07',
    task: 'Pick the red block and place it in the right bin.',
    datasetName: 'dataset_ar07_pick_place',
    topics: '5개 카메라 토픽',
    format: 'LeRobot + ROS Bag',
  } as RecordingState,

  /* Training */
  trainingOptions: {
    policies: ['ACT', 'Diffusion Policy', 'VQ-BeT', 'Pi0'],
    devices:  ['GPU · cuda:0', 'GPU · cuda:1', 'CPU'],
    lossOptions: ['L1', 'MSE', 'Huber', 'Smooth L1'],
  },

  trainingJob: {
    phase: 'idle' as TrainingPhase,
    policy: 'ACT',
    dataset: 'pick_place_v3 · 128 episodes',
    device: 'GPU · cuda:0',
    outputFolder: 'outputs/act_pick_place_v3',
    steps: 100000,
    epoch: 0,
    totalEpochs: 200,
    loss: 0.42,
    checkpoint: 0,
    elapsedSecs: 0,
    trainLossHistory: [],
    valLossHistory:   [],
    logs: [],
  } as TrainingJob,

  /* Inference */
  inferenceOptions: {
    robots:      ['AR-04', 'AR-07', 'AR-11'],
    models:      ['ACT · pick_place_v3', 'Diffusion · pick_place_v3'],
    checkpoints: ['checkpoint 180', 'checkpoint 120', 'checkpoint 90'],
  },

  inference: {
    phase: 'idle' as InferencePhase,
    robot: 'AR-04',
    model: 'ACT · pick_place_v3',
    checkpoint: 'checkpoint 180',
    episode: 0,
    totalEpisodes: 5,
    elapsed: 0,
    latencyMs: 18,
  } as InferenceState,
}

/* ─── Dynamic Pipeline Interlink Helpers ──────────────────── */

/** 실제 데이터셋 목록을 학습용 옵션 리스트로 변환 */
export function getTrainingDatasetOptions(): string[] {
  const lerobotDatasets = store.datasets.filter((d) => d.format === 'LeRobot' && d.status === '사용 가능')
  if (lerobotDatasets.length === 0) {
    return store.datasets.map((d) => `${d.name} · ${d.episodes} episodes`)
  }
  return lerobotDatasets.map((d) => `${d.name} · ${d.episodes} episodes`)
}

/** 데이터 수집 완료 시 실제 녹화된 태스크와 에피소드 리스트로 데이터셋 생성 */
export function createDatasetFromRecording(): Dataset {
  const name = store.recording.datasetName.trim() || `dataset_${store.recording.robot.toLowerCase()}_${Date.now().toString().slice(-4)}`
  const id = name.toLowerCase().replace(/\s+/g, '_')
  const taskDesc = store.recording.task.trim() || 'Pick the red block and place it in the right bin.'
  const count = store.recording.totalEpisodes || 5

  // 동적 에피소드 리스트 생성 (EP-0001, EP-0002, ...)
  const episodes: EpisodeItem[] = Array.from({ length: count }, (_, i) => {
    const epNum = String(i + 1).padStart(4, '0')
    const timeSec = 55 + Math.floor(Math.random() * 8)
    return {
      id: `EP-${epNum}`,
      title: taskDesc,
      meta: `${store.recording.topics} · joint · force · action`,
      time: `00:${String(timeSec).padStart(2, '0')}`,
      status: '수집 완료',
      tone: 'success',
    }
  })

  // 이미 존재하는 데이터셋이면 에피소드 추가 및 정보 갱신
  const existing = store.datasets.find((d) => d.id === id || d.name === name)
  if (existing) {
    const currentEps = parseInt(existing.episodes, 10) || 0
    existing.episodes = String(currentEps + count)
    existing.desc = taskDesc
    existing.task = taskDesc
    existing.robot = store.recording.robot
    existing.changed = '방금'
    existing.status = '사용 가능'
    existing.tone = 'success'
    existing.episodeList = [...episodes, ...(existing.episodeList || [])]
    store.recording.createdDatasetId = existing.id
    return existing
  }

  // 신규 데이터셋 생성
  const newDataset: Dataset = {
    id,
    name,
    desc: taskDesc,
    format: 'LeRobot',
    episodes: String(count),
    changed: '방금',
    createdAt: Date.now(),
    robot: store.recording.robot,
    task: taskDesc,
    topics: store.recording.topics,
    qualityStats: [
      { label: '프롬프트 완성도', value: '100%' },
      { label: '영상 동기화', value: '99.9%' },
      { label: '관절 데이터 결측', value: '0.0%' },
      { label: '액션 레이블', value: `${count} / ${count}` },
    ],
    lineage: [
      `${store.recording.robot} / ${store.recording.topics} 실시간 녹화`,
      'LeRobot HDF5 / zarr 변환 완료',
      `데이터셋 '${name}' 자동 생성`,
    ],
    episodeList: episodes,
    status: '사용 가능',
    tone: 'success',
  }

  store.datasets.unshift(newDataset)
  store.recording.createdDatasetId = id
  return newDataset
}

/** 학습 완료 시 추론 모델 옵션에 등록 */
export function registerInferenceModelFromTraining() {
  const modelName = `${store.trainingJob.policy} · ${store.trainingJob.dataset.split(' ·')[0]}`
  const checkpointName = `checkpoint ${store.trainingJob.totalEpochs}`

  if (!store.inferenceOptions.models.includes(modelName)) {
    store.inferenceOptions.models.unshift(modelName)
  }
  if (!store.inferenceOptions.checkpoints.includes(checkpointName)) {
    store.inferenceOptions.checkpoints.unshift(checkpointName)
  }

  store.inference.model = modelName
  store.inference.checkpoint = checkpointName
}

/** 현재 통계를 overview 형식으로 계산 */
export function computeOverviewStats() {
  const activeRobots = store.robots.filter((r) => r.tone === 'active').length
  const totalDatasets = store.datasets.length
  const lerobot = store.datasets.filter((d) => d.format === 'LeRobot').length
  const rosbag = store.datasets.filter((d) => d.format === 'ROS Bag').length
  const trainingRunning = store.trainingJob.phase === 'running' ? 1 : 0
  const inferenceRunning = store.inference.phase === 'running' ? 1 : 0

  return {
    robots:    { value: `${store.robots.length}대`, hint: activeRobots === store.robots.length ? '모두 데이터 수신 중' : `${activeRobots}대 활성` },
    datasets:  { value: `${totalDatasets}개`, hint: `LeRobot ${lerobot} · ROS Bag ${rosbag}` },
    training:  { value: `${trainingRunning}개`, hint: trainingRunning ? '1개 실행 중' : '대기 중' },
    inference: { value: `${inferenceRunning}개`, hint: inferenceRunning ? `${store.inference.robot}에서 실행 중` : '대기 중' },
  }
}

/** 실시간 활성 작업 목록 동적 생성 */
export function computeActiveTasks() {
  const tasks: { title: string; sub: string; value: string; href: string }[] = []

  if (store.recording.phase !== 'idle') {
    const phaseLabel =
      store.recording.phase === 'warmup' ? 'Warmup'
      : store.recording.phase === 'recording' ? '녹화 중'
      : store.recording.phase === 'resetting' ? '리셋 중'
      : '완료'
    tasks.push({
      title: `${store.recording.robot} 데이터 수집 (${phaseLabel})`,
      sub: `에피소드 ${store.recording.episode}/${store.recording.totalEpisodes} · ${store.recording.datasetName}`,
      value: `${store.recording.elapsed}s`,
      href: '/data-collection',
    })
  }

  if (store.trainingJob.phase === 'running') {
    const pct = Math.round((store.trainingJob.epoch / store.trainingJob.totalEpochs) * 100)
    tasks.push({
      title: `${store.trainingJob.policy} 정책 학습`,
      sub: `${store.trainingJob.dataset.split(' ·')[0]} · epoch ${store.trainingJob.epoch}/${store.trainingJob.totalEpochs}`,
      value: `${pct}%`,
      href: '/training/progress',
    })
  }

  if (store.inference.phase === 'running' || store.inference.phase === 'starting') {
    tasks.push({
      title: `${store.inference.model.split(' ·')[0]} 추론 실행`,
      sub: `${store.inference.robot} · ${store.inference.checkpoint}`,
      value: `${store.inference.latencyMs}ms`,
      href: '/inference',
    })
  }

  return tasks
}
