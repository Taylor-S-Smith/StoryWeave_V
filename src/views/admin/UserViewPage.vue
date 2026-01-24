<template>
  <div class="container mt-4">
    <h2>User View</h2>

    <div class="mb-3">
      <input type="text" class="form-control" placeholder="Search users..." v-model="searchQuery" />
    </div>

    <div v-if="loading" class="text-center">
      <div class="spinner-border" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
    </div>

    <div v-else>
      <table class="table table-striped">
        <thead>
          <tr>
            <th>Display Name</th>
            <th>Email</th>
            <th>Role</th>
            <th>Contributions</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in filteredUsers" :key="user.id">
            <td>{{ user.display_name || 'N/A' }}</td>
            <td>{{ user.email || 'N/A' }}</td>
            <td>
              <span class="badge" :class="user.role === 'admin' ? 'bg-danger' : 'bg-secondary'">
                {{ user.role }}
              </span>
            </td>
            <td>{{ user.contributions || 0 }}</td>
            <td>
              <button class="btn btn-sm btn-primary" @click="viewUserContributions(user.id)">
                View Contributions
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- User Contributions Modal -->
    <div
      class="modal fade"
      :class="{ show: showContributionsModal, 'd-block': showContributionsModal }"
      v-if="showContributionsModal"
    >
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Contributions by {{ selectedUserName }}</h5>
            <button
              type="button"
              class="btn-close"
              @click="showContributionsModal = false"
            ></button>
          </div>
          <div class="modal-body">
            <div v-if="userContributions.length === 0" class="alert alert-info">
              No contributions found.
            </div>
            <div v-else>
              <h6>Projects:</h6>
              <ul>
                <li v-for="project in userContributions" :key="project.id">
                  {{ project.name }} ({{ project.status }})
                </li>
              </ul>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showContributionsModal = false">
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
    <div class="modal-backdrop fade show" v-if="showContributionsModal"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

import { supabase } from '@/lib/supabase'
import type { Project, UserProfile } from '@/types'

interface UserWithContributions {
  id: string
  display_name: string | null
  email: string | null
  role: 'admin' | 'user'
  contributions: number
}

const users = ref<UserWithContributions[]>([])
const loading = ref(true)
const searchQuery = ref('')
const showContributionsModal = ref(false)
const userContributions = ref<Project[]>([])
const selectedUserName = ref('')

const filteredUsers = computed((): UserWithContributions[] => {
  if (!searchQuery.value) return users.value

  const query = searchQuery.value.toLowerCase()
  return users.value.filter(
    user =>
      user.display_name?.toLowerCase().includes(query) || user.email?.toLowerCase().includes(query),
  )
})

const loadUsers = async (): Promise<void> => {
  loading.value = true
  try {
    // Get all user profiles
    const { data: profiles, error: profilesError } = await supabase
      .from('user_profiles')
      .select('*')

    if (profilesError) throw profilesError

    // Get user emails from auth (we'll need to query this differently)
    // For now, just use profiles (|| [] for runtime null; Supabase types don't include null after error check)
    const usersWithContributions = await Promise.all(
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- data can be null at runtime
      ((profiles || []) as UserProfile[]).map(async (profile): Promise<UserWithContributions> => {
        // Count contributions (sections + choices)
        const { count: sectionsCount } = await supabase
          .from('story_sections')
          .select('*', { count: 'exact', head: true })
          .eq('author_id', profile.id)

        const { count: choicesCount } = await supabase
          .from('choices')
          .select('*', { count: 'exact', head: true })
          .eq('author_id', profile.id)

        return {
          id: profile.id,
          display_name: profile.display_name,
          email: null as string | null, // Would need to get from auth.users
          role: profile.role,
          contributions: (sectionsCount ?? 0) + (choicesCount ?? 0),
        }
      }),
    )

    users.value = usersWithContributions
  } catch (error) {
    console.error('Error loading users:', error)
  } finally {
    loading.value = false
  }
}

const viewUserContributions = async (userId: string): Promise<void> => {
  try {
    const { data, error } = await supabase.from('projects').select('*').eq('user_id', userId)

    if (error) throw error

    userContributions.value = data as Project[]
    const user = users.value.find(u => u.id === userId)
    selectedUserName.value = user?.display_name ?? 'User'
    showContributionsModal.value = true
  } catch (error) {
    console.error('Error loading user contributions:', error)
  }
}

onMounted(() => {
  void loadUsers()
})
</script>
