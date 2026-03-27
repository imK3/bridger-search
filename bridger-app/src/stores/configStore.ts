import { create } from 'zustand'
import { fetchConfig, saveConfig as apiSaveConfig, testConnection } from '@/services/arkhamApi'

interface ConfigState {
  hasCookie: boolean
  hasPayload: boolean
  connected: boolean
  loading: boolean
  checkAuth: () => Promise<void>
  saveConfig: (cookie: string, xPayload: string, xTimestamp: string) => Promise<void>
  testConnection: () => Promise<boolean>
}

export const useConfigStore = create<ConfigState>((set) => ({
  hasCookie: false,
  hasPayload: false,
  connected: false,
  loading: false,

  checkAuth: async () => {
    try {
      const data = await fetchConfig()
      const ok = data.hasCookie && data.hasPayload
      set({ hasCookie: data.hasCookie, hasPayload: data.hasPayload, connected: ok })
    } catch {
      set({ connected: false })
    }
  },

  saveConfig: async (cookie, xPayload, xTimestamp) => {
    set({ loading: true })
    try {
      await apiSaveConfig({ cookie, xPayload, xTimestamp })
      const data = await fetchConfig()
      set({ hasCookie: data.hasCookie, hasPayload: data.hasPayload, connected: data.hasCookie && data.hasPayload })
    } finally {
      set({ loading: false })
    }
  },

  testConnection: async () => {
    const ok = await testConnection()
    set({ connected: ok })
    return ok
  },
}))
