// node src/study.test.js
import assert from 'node:assert/strict'
import { importTodos, short, addMin, doneMin, elapsedMin, hm, plannedMin, studyIdOf, upcoming, withStudy } from './study.js'

const base = [{ id: 'a', name: '학교' }]
assert.equal(studyIdOf(withStudy(base)), 'study')
assert.equal(withStudy(withStudy(base)).length, 2) // 두 번 불러도 하나만
const own = withStudy([{ id: 'x1', name: '공부 ' }, { id: 'b', name: '학교' }])
assert.equal(studyIdOf(own), 'x1') // 기존 '공부' 카테고리를 고정으로
assert.equal(own.length, 2)

const day = {
  timetable: [{ start: '09:00', end: '11:00', categoryId: 's' }, { start: '11:00', end: '12:00', categoryId: 'o' }],
  skipRecurring: ['r2'],
  todos: [{ id: 't1', categoryId: 's', min: 30 }, { id: 't2', categoryId: 's' }, { id: 't3', min: 99 }],
}
const rec = [{ id: 'r1', start: '20:00', end: '21:30', categoryId: 's' }, { id: 'r2', start: '13:00', end: '14:00', categoryId: 's' }]
assert.equal(plannedMin(day, rec, 's'), 210)
assert.equal(plannedMin({}, [], 's'), 0)
assert.equal(doneMin(day, 's'), 30)
assert.equal(doneMin({ ...day, todos: addMin(day.todos, 't2', 15) }, 's'), 45)
assert.equal(elapsedMin({ startedAt: 0 }, 30_000), 0.5) // 1분 미만도 기록
assert.equal(elapsedMin({ startedAt: 0 }, 125_000), 125 / 60)
assert.equal(elapsedMin({ startedAt: 10 }, 0), 0)
assert.equal(hm(125 / 60 + 0.5), '0:03')
assert.equal(hm(0), '0:00')
assert.equal(hm(125), '2:05')
assert.deepEqual(upcoming([{ date: '2027-02-01' }, { date: '2026-12-01' }, { date: '2027-01-26' }], '2026-12-16').map((d) => d.date),
  ['2027-01-26', '2027-02-01'])
assert.equal(short(5 / 60), '5초')
assert.equal(short(0), '0:00')
assert.equal(short(61 / 60), '0:01')
assert.deepEqual(importTodos([
  { id: 'p1', date: '2027-01-15', text: ' 미적분 1단원 ' },
  { id: 'p2', date: '2027-1-5', text: '날짜 형식 틀림' },
  { date: '2027-01-15', text: 'id 없음' },
  { id: 'p3', date: '2027-01-16', text: '' },
  { id: 'p4', date: '2027-01-16', text: '선형대수', categoryId: 'etc' },
]), [
  { date: '2027-01-15', id: 'p1', text: '미적분 1단원', done: false, categoryId: 'study' },
  { date: '2027-01-16', id: 'p4', text: '선형대수', done: false, categoryId: 'etc' },
])
assert.deepEqual(importTodos(undefined), [])
console.log('study ok')
