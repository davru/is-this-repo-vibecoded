import { Analytics } from '@vercel/analytics/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import './index.css'

// A hello for the curious who open the console.
console.log(
  '%c✨ Yes, I have been %cVIBE CODED%c ✨\n%cExplore more at %chttps://davru.dev',
  'background:linear-gradient(90deg,#111827,#3b82f6);color:#fff;padding:10px 14px;border-radius:8px;font-weight:700;font-size:13px',
  'background:linear-gradient(90deg,#06b6d4,#8b5cf6);-webkit-background-clip:text;color:transparent;padding:10px 8px;font-weight:800;font-size:13px',
  'color:#fff;padding:10px 6px;font-weight:700;font-size:13px',
  'color:#9ca3af;font-size:12px;padding-top:8px',
  'color:#fff;font-weight:700;text-decoration:underline',
)

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root')
createRoot(root).render(
  <StrictMode>
    <App />
    <Analytics />
  </StrictMode>,
)
