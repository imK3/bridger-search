let container: HTMLDivElement | null = null

function getContainer() {
  if (!container) {
    container = document.createElement('div')
    container.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:9999;display:flex;flex-direction:column;gap:6px;pointer-events:none;'
    document.body.appendChild(container)
  }
  return container
}

export function toast(message: string, type: 'success' | 'error' = 'success') {
  const el = document.createElement('div')
  const bg = type === 'success' ? '#0f172a' : '#dc2626'
  el.style.cssText = `
    background:${bg};color:white;padding:8px 16px;border-radius:8px;font-size:13px;font-weight:500;
    font-family:DM Sans,-apple-system,sans-serif;box-shadow:0 4px 12px rgba(0,0,0,0.15);
    opacity:0;transform:translateY(8px);transition:all 0.2s ease;pointer-events:auto;
  `
  el.textContent = message
  getContainer().appendChild(el)
  requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translateY(0)' })
  setTimeout(() => {
    el.style.opacity = '0'
    el.style.transform = 'translateY(8px)'
    setTimeout(() => el.remove(), 200)
  }, 1500)
}

export function copyToClipboard(text: string, label = 'Copied') {
  navigator.clipboard.writeText(text)
  toast(`${label}: ${text.length > 20 ? text.slice(0, 8) + '...' + text.slice(-6) : text}`)
}
