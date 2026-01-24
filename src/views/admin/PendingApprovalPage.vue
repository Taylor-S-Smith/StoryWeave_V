<template>
  <div class="container mt-4">
    <h2>Pending Approval</h2>

    <div v-if="loading" class="text-center">
      <div class="spinner-border" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
    </div>

    <div v-else-if="pendingProjects.length === 0" class="alert alert-info">
      No projects pending approval.
    </div>

    <div v-else>
      <div v-for="project in pendingProjects" :key="project.id" class="card mb-4">
        <div class="card-header d-flex justify-content-between align-items-center">
          <div>
            <h5 class="mb-0">{{ project.name }}</h5>
            <small class="text-muted">Author: {{ project.user_id }}</small>
          </div>
          <div>
            <button
              class="btn btn-success me-2"
              @click="approveProject(project.id)"
              :disabled="processing"
            >
              Approve
            </button>
            <button
              class="btn btn-danger"
              @click="rejectProject(project.id)"
              :disabled="processing"
            >
              Reject
            </button>
          </div>
        </div>
        <div class="card-body">
          <p v-if="project.description">{{ project.description }}</p>

          <div v-if="projectContent[project.id]">
            <h6>Sections:</h6>
            <div
              v-for="section in projectContent[project.id]?.sections ?? []"
              :key="section.id"
              class="card mb-2"
            >
              <div class="card-body">
                <p>{{ section.content }}</p>
              </div>
            </div>

            <h6 class="mt-3">Choices:</h6>
            <div
              v-for="choice in projectContent[project.id]?.choices ?? []"
              :key="choice.id"
              class="card mb-2"
            >
              <div class="card-body">
                <p>
                  <strong>{{ choice.text }}</strong>
                </p>
                <small class="text-muted">
                  From: {{ choice.from_section_id?.substring(0, 8) }}... To:
                  {{ choice.to_section_id?.substring(0, 8) }}...
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

import { useProject } from '@/composables/useProject'
import { errorMessage } from '@/lib/errorMessage'
import { supabase } from '@/lib/supabase'
import type { Project, StorySection, Choice } from '@/types'

const { getProjectContent } = useProject()

const pendingProjects = ref<Project[]>([])
const projectContent = ref<Record<string, { sections: StorySection[]; choices: Choice[] }>>({})
const loading = ref(true)
const processing = ref(false)

const loadPendingProjects = async (): Promise<void> => {
  loading.value = true
  try {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('status', 'submitted')
      .order('name')

    if (error) throw error
    pendingProjects.value = data as Project[]

    // Load content for each project
    for (const project of pendingProjects.value) {
      const content = await getProjectContent(project.id)
      projectContent.value[project.id] = content
    }
  } catch (error) {
    console.error('Error loading pending projects:', error)
  } finally {
    loading.value = false
  }
}

const approveProject = async (projectId: string): Promise<void> => {
  if (!confirm('Are you sure you want to approve this project?')) return

  processing.value = true
  try {
    const { error } = await supabase
      .from('projects')
      .update({ status: 'approved' })
      .eq('id', projectId)

    if (error) throw error

    await loadPendingProjects()
    alert('Project approved successfully')
  } catch (error: unknown) {
    alert('Error approving project: ' + errorMessage(error))
  } finally {
    processing.value = false
  }
}

const rejectProject = async (projectId: string): Promise<void> => {
  if (!confirm('Are you sure you want to reject this project? It will be set back to draft.'))
    return

  processing.value = true
  try {
    const { error } = await supabase
      .from('projects')
      .update({ status: 'draft' })
      .eq('id', projectId)

    if (error) throw error

    await loadPendingProjects()
    alert('Project rejected and set back to draft')
  } catch (error: unknown) {
    alert('Error rejecting project: ' + errorMessage(error))
  } finally {
    processing.value = false
  }
}

onMounted(() => {
  void loadPendingProjects()
})
</script>
