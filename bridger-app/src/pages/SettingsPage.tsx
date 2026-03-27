import { useState, useEffect } from 'react'
import { TopBar } from '@/components/layout/TopBar'
import { useConfigStore } from '@/stores/configStore'
import { Settings, Shield, CheckCircle, XCircle } from 'lucide-react'

export default function SettingsPage() {
  const { connected, hasCookie, hasPayload, loading, saveConfig, testConnection, checkAuth } = useConfigStore()
  const [cookie, setCookie] = useState('')
  const [xPayload, setXPayload] = useState('')
  const [xTimestamp, setXTimestamp] = useState('')
  const [testResult, setTestResult] = useState<boolean | null>(null)

  useEffect(() => { checkAuth() }, [checkAuth])

  async function handleSave() {
    await saveConfig(cookie, xPayload, xTimestamp)
  }

  async function handleTest() {
    setTestResult(null)
    const ok = await testConnection()
    setTestResult(ok)
  }

  return (
    <div className="flex flex-col flex-1">
      <TopBar />
      <div className="flex-1 overflow-y-auto px-7 py-6">
        <div className="max-w-2xl">
          <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
            <Settings className="w-5 h-5 text-slate-400" />
            Settings
          </h2>

          {/* Auth Config */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6">
            <h3 className="text-sm font-bold text-slate-900 mb-1 flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-500" />
              Arkham Authentication
            </h3>
            <p className="text-[12px] text-slate-400 mb-4">
              Extract these values from your browser DevTools when logged into intel.arkm.com
            </p>

            {/* Status */}
            <div className="flex items-center gap-2 mb-4 p-3 rounded-lg bg-slate-50">
              <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`} />
              <span className="text-[12px] text-slate-600">
                {connected ? 'Connected to Arkham' : 'Not connected'}
              </span>
              {hasCookie && <span className="text-[10px] bg-green-50 text-green-600 px-1.5 py-0.5 rounded">Cookie ✓</span>}
              {hasPayload && <span className="text-[10px] bg-green-50 text-green-600 px-1.5 py-0.5 rounded">Payload ✓</span>}
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1 block">Cookie</label>
                <textarea
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-[11px] font-mono text-slate-900 outline-none focus:border-blue-500 resize-y h-[60px]"
                  value={cookie}
                  onChange={(e) => setCookie(e.target.value)}
                  placeholder="Paste cookie string..."
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1 block">x-payload</label>
                  <input
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-[11px] font-mono text-slate-900 outline-none focus:border-blue-500"
                    value={xPayload}
                    onChange={(e) => setXPayload(e.target.value)}
                    placeholder="x-payload hex string"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1 block">x-timestamp</label>
                  <input
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-[11px] font-mono text-slate-900 outline-none focus:border-blue-500"
                    value={xTimestamp}
                    onChange={(e) => setXTimestamp(e.target.value)}
                    placeholder="timestamp in seconds"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shadow-sm shadow-blue-600/20 transition-all disabled:opacity-50"
                  onClick={handleSave}
                  disabled={loading}
                >
                  {loading ? 'Saving...' : 'Save Config'}
                </button>
                <button
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-xs font-semibold hover:border-blue-400 hover:text-blue-500 transition-all"
                  onClick={handleTest}
                >
                  Test Connection
                </button>
                {testResult !== null && (
                  <span className={`flex items-center gap-1 text-xs font-medium ${testResult ? 'text-green-600' : 'text-red-500'}`}>
                    {testResult ? <CheckCircle className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                    {testResult ? 'Connected!' : 'Failed'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Info */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-sm font-bold text-slate-900 mb-2">About</h3>
            <div className="text-[12px] text-slate-500 space-y-1">
              <p>Bridger Search v2.0 — Cross-chain Fund Tracer</p>
              <p>Part of On-chain Toolkit</p>
              <p className="text-slate-400">Data provided by Arkham Intelligence API</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
