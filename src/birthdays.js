// 생일: birthdays/{uid} = { month, day, lunar }  (본인과, 친구 수락한 사람만 읽을 수 있음)
import { deleteDoc, doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore'
import { db, demoGet, demoSet, demoListeners, hasFirebase } from './store.js'
import { solarOfLunar } from './lunar.js'
import { pad } from './date.js'

const DEMO_KEY = 'my-calendar-demo-birthday'
// 체험 모드의 가상 친구 생일
const DEMO_FRIEND_BIRTHDAYS = {
  minji: { month: 12, day: 17, lunar: false },
  seojun: { month: 11, day: 15, lunar: true },
  haeun: { month: 1, day: 3, lunar: false },
}

export function watchMyBirthday(uid, callback) {
  if (!hasFirebase) {
    const emit = () => callback(demoGet(DEMO_KEY, null))
    emit()
    demoListeners.add(emit)
    return () => demoListeners.delete(emit)
  }
  return onSnapshot(doc(db, 'birthdays', uid), (snap) => callback(snap.exists() ? snap.data() : null), () => callback(null))
}

export async function saveMyBirthday(uid, bday) {
  if (!hasFirebase) return demoSet(DEMO_KEY, bday)
  const ref = doc(db, 'birthdays', uid)
  if (!bday) await deleteDoc(ref)
  else await setDoc(ref, { month: bday.month, day: bday.day, lunar: Boolean(bday.lunar) })
}

// 친구로 수락된 사람들의 생일을 읽어 옵니다 (공개하지 않은 친구는 빠짐)
export async function loadFriendBirthdays(friends) {
  const accepted = friends.filter((f) => f.status === 'accepted')
  if (!hasFirebase) {
    return accepted.map((f) => {
      const b = DEMO_FRIEND_BIRTHDAYS[f.uid]
      return b && { uid: f.uid, name: f.name, ...b }
    }).filter(Boolean)
  }
  const out = await Promise.all(accepted.map(async (f) => {
    try {
      const snap = await getDoc(doc(db, 'birthdays', f.uid))
      return snap.exists() ? { uid: f.uid, name: f.name, ...snap.data() } : null
    } catch { return null }
  }))
  return out.filter(Boolean)
}

// 'YYYY-MM-DD' 범위 안의 생일을 날짜별로 모읍니다: { [key]: [{ uid, name, lunar }] }
export function birthdaysBetween(people, from, to) {
  const out = {}
  const y0 = Number(from.slice(0, 4)), y1 = Number(to.slice(0, 4))
  for (const p of people) {
    const keys = new Set()
    for (let y = y0 - 1; y <= y1; y++) {
      let k
      if (p.lunar) k = solarOfLunar(y, p.month, p.day)
      else {
        // 2월 29일생은 평년에 2월 28일로
        const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
        const day = p.month === 2 && p.day === 29 && !leap ? 28 : p.day
        k = `${y}-${pad(p.month)}-${pad(day)}`
      }
      if (k && k >= from && k <= to) keys.add(k)
    }
    for (const k of keys) (out[k] ||= []).push({ uid: p.uid, name: p.name, lunar: p.lunar, me: p.me })
  }
  return out
}

export const birthdayText = (b) => (b ? `${b.lunar ? '음력' : '양력'} ${b.month}월 ${b.day}일` : '')
