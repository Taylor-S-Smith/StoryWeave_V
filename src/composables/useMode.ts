import { ref } from 'vue'

import type { ViewMode } from '@/types'

const mode = ref<ViewMode>('read')

export function useMode(): {
  mode: typeof mode
  setMode: (newMode: ViewMode) => void
  toggleMode: () => void
} {
  const setMode = (newMode: ViewMode): void => {
    mode.value = newMode
    localStorage.setItem('viewMode', newMode)
  }

  const toggleMode = (): void => {
    setMode(mode.value === 'read' ? 'write' : 'read')
  }

  // Load from localStorage on init
  const savedMode = localStorage.getItem('viewMode')
  if (savedMode === 'read' || savedMode === 'write') {
    mode.value = savedMode
  }

  return {
    mode,
    setMode,
    toggleMode,
  }
}
