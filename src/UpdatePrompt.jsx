import { useEffect, useState } from 'react'
import { isApp } from './store.js'

// CI가 APK를 만들 때 넣는 빌드 번호(= 릴리스 apk-N 의 N). 로컬 빌드는 0이라 확인을 건너뜁니다
const BUILD = Number(import.meta.env.VITE_APP_BUILD) || 0
const RELEASES = 'https://api.github.com/repos/crioshoy1206-dev/caio/releases?per_page=5'

// 릴리스 목록에서 caio.apk 가 붙은 가장 최신 빌드를 고릅니다
export function latestApk(releases) {
  let best = null
  for (const r of releases || []) {
    const n = Number(/^apk-(\d+)$/.exec(r.tag_name || '')?.[1])
    const url = r.assets?.find((a) => a.name === 'caio.apk')?.browser_download_url
    if (n && url && (!best || n > best.n)) best = { n, url }
  }
  return best
}

export default function UpdatePrompt() {
  const [update, setUpdate] = useState(null)
  useEffect(() => {
    if (!isApp || !BUILD) return
    fetch(RELEASES).then((r) => (r.ok ? r.json() : [])).then((list) => {
      const best = latestApk(list)
      if (best && best.n > BUILD && sessionStorage.getItem('skip-update') !== String(best.n)) setUpdate(best)
    }).catch(() => { /* 오프라인 등: 다음 실행 때 다시 확인 */ })
  }, [])
  if (!update) return null

  const cancel = () => { sessionStorage.setItem('skip-update', String(update.n)); setUpdate(null) }
  return (
    <div className="modal-backdrop" onClick={cancel}>
      <div className="modal update-modal" role="alertdialog" aria-labelledby="update-title" onClick={(e) => e.stopPropagation()}>
        <h3 id="update-title">새 버전이 나왔어요</h3>
        <p className="muted small">업데이트를 누르면 새 APK를 내려받아요. 받은 파일을 열어 설치하면 데이터는 그대로 남아요.</p>
        <div className="row-actions end">
          <button className="ghost-btn" onClick={cancel}>취소</button>
          {/* 앱 밖 주소로 이동하면 Capacitor가 시스템 브라우저로 넘겨 다운로드합니다 */}
          <button className="primary-btn" autoFocus onClick={() => { location.href = update.url }}>업데이트</button>
        </div>
      </div>
    </div>
  )
}
