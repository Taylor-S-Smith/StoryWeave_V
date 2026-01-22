import { onMounted, onUnmounted } from 'vue'
import { supabase } from '@/lib/supabase'

export function useRealtime(
  table: string,
  callback: (payload: any) => void
) {
  let channel: any = null

  onMounted(() => {
    channel = supabase
      .channel(`${table}-changes`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table
        },
        callback
      )
      .subscribe()
  })

  onUnmounted(() => {
    if (channel) {
      supabase.removeChannel(channel)
    }
  })
}
