// 안드로이드 앱에서만: 앞으로 30일 동안 시간이 정해진 일정을 시작 10분 전에 휴대폰 알림으로 보냅니다.
import { LocalNotifications } from '@capacitor/local-notifications'
import { isApp, watchDays } from './store.js'
import { addDays, toKey } from './date.js'
import { spanKey } from './events.js'

const BEFORE_MIN = 10

export function reminderList(days, now = new Date()) {
  const out = []
  for (const [key, day] of Object.entries(days)) {
    for (const ev of day.events || []) {
      // 여러 날에 걸친 일정은 첫날 사본만 알립니다
      if (!ev.startTime || (spanKey(ev) && !ev.id.endsWith('-0'))) continue
      const at = new Date(`${key}T${ev.startTime}`)
      at.setMinutes(at.getMinutes() - BEFORE_MIN)
      if (at > now) out.push({ title: ev.title || '일정', body: `${ev.startTime} 시작`, schedule: { at, allowWhileIdle: true } })
    }
  }
  // 안드로이드는 앱당 예약 알람 수가 제한돼 있어 가까운 것부터 300개만 둡니다
  return out.sort((a, b) => a.schedule.at - b.schedule.at).slice(0, 300).map((n, i) => ({ ...n, id: i + 1 }))
}

export function watchReminders(uid) {
  if (!isApp) return () => {}
  LocalNotifications.requestPermissions().catch(() => {})
  const from = toKey(new Date())
  let chain = Promise.resolve()
  return watchDays(uid, from, addDays(from, 30), (days) => {
    // 스냅샷이 연달아 와도 취소와 예약이 섞이지 않게 차례로 처리합니다
    chain = chain.then(async () => {
      const pending = await LocalNotifications.getPending()
      if (pending.notifications.length) await LocalNotifications.cancel(pending)
      const notifications = reminderList(days)
      if (notifications.length) await LocalNotifications.schedule({ notifications })
    }).catch((e) => console.warn('알림 예약 실패', e))
  })
}
