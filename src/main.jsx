import React from 'react'
import ReactDOM from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import App from './App.jsx'
import UpdatePrompt from './UpdatePrompt.jsx'
import './styles.css'

// 홈 화면에 설치할 수 있게 서비스 워커를 등록합니다 (배포된 사이트에서만)
if ('serviceWorker' in navigator && location.protocol === 'https:' && !Capacitor.isNativePlatform()) {
  navigator.serviceWorker.register('/sw.js').catch(() => {})
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <UpdatePrompt />
  </React.StrictMode>
)
