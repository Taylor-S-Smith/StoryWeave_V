import { ref, onMounted } from 'vue'
import { supabase } from '@/lib/supabase'
import type { User } from '@supabase/supabase-js'
import type { UserProfile } from '@/types'

export function useAuth() {
  const user = ref<User | null>(null)
  const userProfile = ref<UserProfile | null>(null)
  const loading = ref(true)

  const loadUser = async () => {
    const { data: { session } } = await supabase.auth.getSession()
    user.value = session?.user ?? null

    if (session?.user) {
      await loadProfile(session.user.id)
    }
    loading.value = false
  }

  const loadProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (error && error.code !== 'PGRST116') {
      console.error('Error loading profile:', error)
      return
    }

    userProfile.value = data
  }

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    if (error) throw error
    if (data.user) {
      user.value = data.user
      await loadProfile(data.user.id)
    }
    return data
  }

  const signUp = async (email: string, password: string, displayName: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password
    })

    if (error) throw error

    if (data.user) {
      // Create user profile
      const { error: profileError } = await supabase
        .from('user_profiles')
        .insert({
          id: data.user.id,
          role: 'user',
          display_name: displayName
        })

      if (profileError) {
        console.error('Error creating profile:', profileError)
      }

      user.value = data.user
      await loadProfile(data.user.id)
    }

    return data
  }

  const logout = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    user.value = null
    userProfile.value = null
  }

  onMounted(() => {
    loadUser()

    supabase.auth.onAuthStateChange((_event, session) => {
      user.value = session?.user ?? null
      if (session?.user) {
        loadProfile(session.user.id)
      } else {
        userProfile.value = null
      }
    })
  })

  return {
    user,
    userProfile,
    loading,
    signIn,
    signUp,
    logout
  }
}
