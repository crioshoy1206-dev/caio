import { useEffect, useState } from 'react'
import { mutateDays, saveDay, saveSetting, watchDays, watchSetting } from './store.js'
import { addDays, daysBetween, formatLong, fromKey, mondayOf, recurringFor, WEEKDAYS } from './date.js'
import { newId } from './categories.jsx'
import { Todos } from './DayPanel.jsx'
import { addMin, doneMin, elapsedMin, hm, plannedMin, upcoming } from './study.js'

// 타이머는 시작 시각만 설정에 저장합니다: 앱이 꺼져도 시간이 맞고 폰과 PC에서 같은 타이머가 보여요
export function useStudy(uid) {
  const [raw, setRaw] = useState(null)
  useEffect(() => watchSetting(uid, 'timer', null, setRaw), [uid])
  const timer = raw?.startedAt ? raw : null
  const fail = (e) => alert('저장하지 못했어요: ' + e.message)

  // 기록을 먼저 날짜에 더하고 나서 타이머를 지웁니다 (중간에 실패해도 잰 시간이 사라지지 않게)
  const stop = async (t = timer) => {
    if (!t) return
    const min = elapsedMin(t)
    if (min) await mutateDays(uid, [t.date], (k, d) => ({ ...d, todos: addMin(d.todos, t.todoId, min) }))
    await saveSetting(uid, 'timer', null)
  }
  const start = (date, todo) => stop()
    .then(() => saveSetting(uid, 'timer', { date, todoId: todo.id, text: todo.text, startedAt: Date.now() }))
    .catch(fail)
  const postpone = (date, todo) => mutateDays(uid, [date, addDays(date, 1)], (k, d) => ({
    ...d,
    todos: k === date ? d.todos.filter((t) => t.id !== todo.id) : [...d.todos, { ...todo, done: false }],
  })).catch(fail)
  return { timer, start, stop: () => stop().catch(fail), postpone }
}

const clock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':')
}

// 공부 중일 때만 하단 메뉴 위에 뜨는 바
export function TimerBar({ timer, onStop }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <div className="timer-bar" role="status">
      <span className="timer-dot" aria-hidden="true" />
      <span className="timer-name">공부 중 · {timer.text}</span>
      <span className="timer-time">{clock(now - timer.startedAt)}</span>
      <button className="timer-stop" onClick={onStop} aria-label="공부 끝내기">■</button>
    </div>
  )
}

export function StudyView({ uid, today, recurring, studyId, study }) {
  const week = mondayOf(today)
  const [days, setDays] = useState({})
  useEffect(() => watchDays(uid, week, addDays(week, 6), setDays), [uid, week])
  const [ddays, setDdays] = useState([])
  useEffect(() => watchSetting(uid, 'ddays', [], setDdays), [uid])

  const empty = { events: [], todos: [], timetable: [] }
  const dayOf = (k) => ({ ...empty, ...days[k] })
  const day = dayOf(today)
  const plan = plannedMin(day, recurringFor(recurring, today), studyId)
  const done = doneMin(day, studyId)
  const saveDdays = (items) => { setDdays(items); saveSetting(uid, 'ddays', items).catch((e) => alert('저장하지 못했어요: ' + e.message)) }

  const weekRows = Array.from({ length: 7 }, (_, i) => {
    const k = addDays(week, i)
    return { k, plan: plannedMin(dayOf(k), recurringFor(recurring, k), studyId), done: doneMin(dayOf(k), studyId) }
  })
  const scale = Math.max(60, ...weekRows.map((r) => Math.max(r.plan, r.done)))
  const weekDone = weekRows.reduce((s, r) => s + r.done, 0)
  const weekPlan = weekRows.reduce((s, r) => s + r.plan, 0)

  return (
    <div className="study">
      <div className="study-head">
        <h2>공부</h2>
        <span className="muted small">{formatLong(today)}</span>
      </div>

      <Ddays items={upcoming(ddays, today)} today={today}
        onAdd={(d) => saveDdays([...ddays, d])} onRemove={(id) => saveDdays(ddays.filter((d) => d.id !== id))} />

      <section className="card study-sum">
        <div>오늘 &nbsp;계획 <b>{hm(plan)}</b> · 실행 <b>{hm(done)}</b></div>
        <div className="bar"><div style={{ width: `${plan ? Math.min(100, (done / plan) * 100) : done ? 100 : 0}%` }} /></div>
        <p className="muted small">계획은 시간표의 공부 블록, 실행은 공부 할 일에서 잰 시간이에요.</p>
      </section>

      <section className="card">
        <h3 className="study-h">오늘 공부할 일</h3>
        <Todos items={day.todos} onChange={(todos) => saveDay(uid, today, { ...day, todos })}
          dateKey={today} studyId={studyId} study={study} only />
      </section>

      <section className="card">
        <h3 className="study-h">이번 주 <span className="study-total">{hm(weekDone)}</span></h3>
        <ul className="week-bars">
          {weekRows.map((r) => (
            <li key={r.k} className={r.k === today ? 'today' : ''}>
              <span>{WEEKDAYS[fromKey(r.k).getDay()]}</span>
              <div className="wb">
                <i className="plan" style={{ width: `${(r.plan / scale) * 100}%` }} />
                <i className="done" style={{ width: `${(r.done / scale) * 100}%` }} />
              </div>
              <span className="wb-num">{hm(r.done)}</span>
            </li>
          ))}
        </ul>
        <p className="muted small">진한 막대는 실행, 옅은 막대는 계획{weekPlan > 0 && ` · 계획 대비 ${Math.round((weekDone / weekPlan) * 100)}%`}</p>
      </section>
    </div>
  )
}

function Ddays({ items, today, onAdd, onRemove }) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const submit = (e) => {
    e.preventDefault()
    if (!title.trim() || !date) return
    onAdd({ id: newId(), title: title.trim(), date })
    setTitle(''); setDate(''); setOpen(false)
  }
  return (
    <section className="ddays">
      {items.map((d) => {
        const n = daysBetween(today, d.date)
        return (
          <div key={d.id} className="dday-card">
            <div>
              <strong>{d.title}</strong>
              <span className="muted small">{formatLong(d.date)}</span>
            </div>
            <span className="dday-num">{n === 0 ? 'D-day' : `D-${n}`}</span>
            <button className="del" aria-label={`${d.title} D-day 삭제`} onClick={() => onRemove(d.id)}>×</button>
          </div>
        )
      })}
      {open ? (
        <form className="form inline dday-form" onSubmit={submit}>
          <input placeholder="시험 이름 (예: 편입 수학)" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="D-day 이름" />
          <input type="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} aria-label="날짜" />
          <button className="primary-btn">추가</button>
        </form>
      ) : (
        <button className="tag" onClick={() => setOpen(true)}>+ D-day</button>
      )}
    </section>
  )
}
