// 공부 탭 계산: 저장소를 건드리지 않는 순수 함수만 둡니다 (study.test.js에서 점검)
import { toMinutes } from './date.js'

export const STUDY = { id: 'study', name: '공부', color: '#30a46c', fixed: true }

// 공부 카테고리는 모두에게 하나씩 고정. 이미 '공부'라는 카테고리가 있으면 그것을 고정으로 바꿔 기존 블록을 잇습니다
export function withStudy(categories) {
  if (categories.some((c) => c.fixed)) return categories
  const i = categories.findIndex((c) => c.name.trim() === '공부')
  if (i < 0) return [...categories, STUDY]
  return categories.map((c, j) => (j === i ? { ...c, name: '공부', fixed: true } : c))
}
export const studyIdOf = (categories) => categories.find((c) => c.fixed)?.id

// 계획: 그날 시간표(직접 넣은 것 + 건너뛰지 않은 고정 일정) 중 공부 블록 길이의 합
export function plannedMin(day, recurringToday, studyId) {
  const skipped = day.skipRecurring || []
  const blocks = [...(day.timetable || []), ...recurringToday.filter((r) => !skipped.includes(r.id))]
  return blocks.filter((b) => b.categoryId === studyId)
    .reduce((s, b) => s + Math.max(0, toMinutes(b.end) - toMinutes(b.start)), 0)
}
// 실행: 공부 할 일에 기록된 분의 합
export const doneMin = (day, studyId) =>
  (day.todos || []).filter((t) => t.categoryId === studyId).reduce((s, t) => s + (t.min || 0), 0)

// 타이머 기록: 시작 시각부터 지금까지를 초 단위까지 분으로 (1분 미만도 버리지 않음)
export const elapsedMin = (timer, now = Date.now()) => Math.max(0, Math.round((now - timer.startedAt) / 1000)) / 60
export const addMin = (todos, id, min) => todos.map((t) => (t.id === id ? { ...t, min: (t.min || 0) + min } : t))

// 1분이 안 되면 초로 보여 줘서 기록이 안 된 것처럼 보이지 않게 합니다
export const short = (min) => (min > 0 && min < 1 ? `${Math.round(min * 60)}초` : hm(min))
export const hm = (min) => {
  const m = Math.round(min)
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`
}

// 가장 가까운 순으로, 지난 D-day는 뺍니다
export const upcoming = (ddays, today) =>
  ddays.filter((d) => d.date >= today).sort((a, b) => a.date.localeCompare(b.date))

// 가져오기 파일의 todos: [{ id, date, text, categoryId? }] → 잘못된 항목은 버리고, 카테고리를 안 주면 공부
export const importTodos = (todos) => (Array.isArray(todos) ? todos : [])
  .filter((t) => t?.id && typeof t.text === 'string' && t.text.trim() && /^\d{4}-\d{2}-\d{2}$/.test(t.date || ''))
  .map((t) => ({ date: t.date, id: String(t.id), text: t.text.trim().slice(0, 200), done: false, categoryId: t.categoryId || STUDY.id }))
