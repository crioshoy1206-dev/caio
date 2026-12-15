// 넓은 화면(PC)용 왼쪽 사이드바, 미니 달력, 캘린더 표시 설정, 단축키 도움말
import { useEffect, useState } from 'react'
import { monthCells, toKey, WEEKDAYS } from './date.js'
import { holidayOn } from './holidays.js'

// 화면 폭이 넓은지 (사이드바와 오른쪽 날짜 패널을 쓰는 레이아웃)
const WIDE = '(min-width: 1100px)'
export function useWide() {
  const [wide, setWide] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(WIDE).matches)
  useEffect(() => {
    const mq = matchMedia(WIDE)
    const fn = () => setWide(mq.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [])
  return wide
}

// 달력에 무엇을 보여 줄지 (이 기기에만 저장)
export const LAYERS = [
  ['events', '내 일정'],
  ['slots', '시간표 · 고정 일정'],
  ['shared', '친구와 약속'],
  ['birthdays', '생일'],
  ['todos', '할 일 진행률'],
  ['holidays', '공휴일 · 기념일'],
  ['lunar', '음력 날짜'],
]
const LAYER_KEY = 'caio-layers'
const DEFAULT_LAYERS = Object.fromEntries(LAYERS.map(([id]) => [id, true]))
export function useLayers() {
  const [layers, setLayers] = useState(() => {
    try { return { ...DEFAULT_LAYERS, ...JSON.parse(localStorage.getItem(LAYER_KEY) || '{}') } } catch { return DEFAULT_LAYERS }
  })
  const toggle = (id) => setLayers((prev) => {
    const next = { ...prev, [id]: !prev[id] }
    try { localStorage.setItem(LAYER_KEY, JSON.stringify(next)) } catch { /* 저장 불가 환경 */ }
    return next
  })
  return [layers, toggle]
}

const LAYER_COLORS = {
  events: 'var(--accent)', slots: '#3aa675', shared: '#e93d82', birthdays: 'var(--birthday)',
  todos: 'var(--muted)', holidays: 'var(--sun)', lunar: 'var(--muted)',
}

export function LayerToggles({ layers, onToggle }) {
  return (
    <ul className="layer-list">
      {LAYERS.map(([id, label]) => (
        <li key={id}>
          <label className="layer-row">
            <input type="checkbox" id={'layer-' + id} checked={layers[id]} onChange={() => onToggle(id)} />
            <span className="layer-box" style={{ '--c': LAYER_COLORS[id] }} aria-hidden="true" />
            <span>{label}</span>
          </label>
        </li>
      ))}
    </ul>
  )
}

export function MiniCalendar({ cursor, selected, today, onPick, marks }) {
  const [view, setView] = useState(cursor)
  // 큰 달력의 달이 바뀌면 미니 달력도 따라갑니다
  useEffect(() => setView(cursor), [cursor.year, cursor.month])
  const move = (delta) => {
    const d = new Date(view.year, view.month + delta, 1)
    setView({ year: d.getFullYear(), month: d.getMonth() })
  }
  const cells = monthCells(view.year, view.month)
  return (
    <div className="mini-cal">
      <div className="mini-head">
        <strong>{view.year}년 {view.month + 1}월</strong>
        <div>
          <button className="icon-btn sm" onClick={() => move(-1)} aria-label="이전 달">‹</button>
          <button className="icon-btn sm" onClick={() => move(1)} aria-label="다음 달">›</button>
        </div>
      </div>
      <div className="mini-grid" role="grid" aria-label="날짜 고르기">
        {WEEKDAYS.map((w, i) => <span key={w} className={'mini-dow' + (i === 0 ? ' sun' : i === 6 ? ' sat' : '')}>{w}</span>)}
        {cells.map((d) => {
          const k = toKey(d)
          const cls = [
            'mini-day',
            d.getMonth() !== view.month && 'other',
            (d.getDay() === 0 || holidayOn(k)) && 'sun',
            d.getDay() === 6 && 'sat',
            k === today && 'today',
            k === selected && 'selected',
            marks?.has(k) && 'marked',
          ].filter(Boolean).join(' ')
          return (
            <button key={k} className={cls} onClick={() => onPick(k)} aria-label={`${d.getMonth() + 1}월 ${d.getDate()}일`}>
              {d.getDate()}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export const SHORTCUTS = [
  ['T', '오늘로 이동'],
  ['N', '선택한 날짜에 새 일정'],
  ['/', '일정 검색'],
  ['[  ]', '이전 · 다음 달 (시간표는 주)'],
  ['← →', '날짜 패널에서 전날 · 다음 날'],
  ['1 – 5', '캘린더 · 시간표 · 친구 · 공부 · 내 정보'],
  ['Esc', '열린 창 닫기'],
]

export function ShortcutHelp({ onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' || e.key === '?') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal small-modal shortcut-modal" role="dialog" aria-label="단축키" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>단축키</h3>
          <button className="del big" onClick={onClose} aria-label="닫기">×</button>
        </div>
        <dl className="shortcut-list">
          {SHORTCUTS.map(([k, label]) => (
            <div key={k}><dt><kbd>{k}</kbd></dt><dd>{label}</dd></div>
          ))}
        </dl>
      </div>
    </div>
  )
}
