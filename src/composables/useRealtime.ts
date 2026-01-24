import { onMounted, onUnmounted } from 'vue'

import { supabase } from '@/lib/supabase'

export function useRealtime(table: string, callback: (payload: unknown) => void): void {
  let channel: ReturnType<typeof supabase.channel> | null = null

  onMounted(() => {
    const ch = supabase
      .channel(`${table}-changes`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table,
        },
        callback,
      )
      .subscribe()
    channel = ch
    void ch
  })

  onUnmounted(() => {
    if (channel) {
      void supabase.removeChannel(channel)
    }
  })
}
