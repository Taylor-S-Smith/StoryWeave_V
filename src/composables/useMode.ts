import { ref } from 'vue'
import type { ViewMode } from '@/types'

const mode = ref<ViewMode>('read')

export function useMode() {
  const setMode = (newMode: ViewMode) => {
    mode.value = newMode
    localStorage.setItem('viewMode', newMode)
  }

  const toggleMode = () => {
    setMode(mode.value === 'read' ? 'write' : 'read')
  }

  // Load from localStorage on init
  const savedMode = localStorage.getItem('viewMode') as ViewMode | null
  if (savedMode && (savedMode === 'read' || savedMode === 'write')) {
    mode.value = savedMode
  }

  return {
    mode,
    setMode,
    toggleMode
  }
}
