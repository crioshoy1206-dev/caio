// 음력 변환 (한국천문연구원 기준 데이터, 1391~2050년). 범위를 벗어나면 null을 돌려줍니다.
import KoreanLunarCalendar from 'korean-lunar-calendar'

const cal = new KoreanLunarCalendar()
const cache = new Map()

// 'YYYY-MM-DD' → { year, month, day, leap } (음력)
export function lunarOf(key) {
  if (cache.has(key)) return cache.get(key)
  const [y, m, d] = key.split('-').map(Number)
  let out = null
  try {
    if (cal.setSolarDate(y, m, d)) {
      const l = cal.getLunarCalendar()
      if (l.year) out = { year: l.year, month: l.month, day: l.day, leap: l.intercalation }
    }
  } catch { /* 지원하지 않는 날짜 */ }
  cache.set(key, out)
  return out
}

// 음력 날짜 → 'YYYY-MM-DD' (양력). 그해에 없는 날짜(예: 작은달 30일)는 그 달 마지막 날로 맞춥니다.
export function solarOfLunar(year, month, day) {
  for (const dd of day === 30 ? [30, 29] : [day]) {
    try {
      if (cal.setLunarDate(year, month, dd, false)) {
        const s = cal.getSolarCalendar()
        if (s.year) return `${s.year}-${String(s.month).padStart(2, '0')}-${String(s.day).padStart(2, '0')}`
      }
    } catch { /* 지원하지 않는 날짜 */ }
  }
  return null
}

export const lunarLabel = (l) => (l ? `음 ${l.leap ? '윤' : ''}${l.month}.${l.day}` : '')
