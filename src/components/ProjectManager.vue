<template>
  <div>
    <button class="btn btn-primary" @click="showCreateModal = true" v-if="!currentProject">
      Create Project
    </button>

    <button class="btn btn-secondary" @click="showOpenModal = true" v-if="!currentProject">
      Open Project
    </button>

    <div v-if="currentProject" class="d-inline-block">
      <span class="badge me-2" :class="getStatusBadgeClass(currentProject.status)">
        {{ currentProject.status }}
      </span>
      <span class="me-2">{{ currentProject.name }}</span>
      <button
        class="btn btn-sm btn-outline-secondary me-2"
        @click="handleSave"
        :disabled="currentProject.status !== 'draft'"
      >
        Save
      </button>
      <button
        class="btn btn-sm btn-success me-2"
        @click="handleSubmit"
        :disabled="currentProject.status !== 'draft'"
      >
        Submit
      </button>
      <button class="btn btn-sm btn-outline-danger" @click="handleClose">Close</button>
    </div>

    <!-- Create Project Modal -->
    <div
      class="modal fade"
      :class="{ show: showCreateModal, 'd-block': showCreateModal }"
      tabindex="-1"
      v-if="showCreateModal"
    >
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Create New Project</h5>
            <button type="button" class="btn-close" @click="showCreateModal = false"></button>
          </div>
          <div class="modal-body">
            <div class="mb-3">
              <label for="projectName" class="form-label">Project Name</label>
              <input
                type="text"
                class="form-control"
                id="projectName"
                v-model="newProjectName"
                required
              />
            </div>
            <div class="mb-3">
              <label for="projectDescription" class="form-label">Description (optional)</label>
              <textarea
                class="form-control"
                id="projectDescription"
                v-model="newProjectDescription"
                rows="3"
              ></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showCreateModal = false">
              Cancel
            </button>
            <button
              type="button"
              class="btn btn-primary"
              @click="handleCreate"
              :disabled="!newProjectName"
            >
              Create
            </button>
          </div>
        </div>
      </div>
    </div>
    <div class="modal-backdrop fade show" v-if="showCreateModal"></div>

    <!-- Open Project Modal -->
    <div
      class="modal fade"
      :class="{ show: showOpenModal, 'd-block': showOpenModal }"
      tabindex="-1"
      v-if="showOpenModal"
    >
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Open Project</h5>
            <button type="button" class="btn-close" @click="showOpenModal = false"></button>
          </div>
          <div class="modal-body">
            <div v-if="loadingProjects" class="text-center">
              <div class="spinner-border" role="status">
                <span class="visually-hidden">Loading...</span>
              </div>
            </div>
            <div v-else-if="projects.length === 0" class="alert alert-info">
              No projects found. Create a new project to get started.
            </div>
            <div v-else class="list-group">
              <button
                v-for="project in projects"
                :key="project.id"
                class="list-group-item list-group-item-action"
                @click="handleOpen(project.id)"
              >
                <div class="d-flex w-100 justify-content-between">
                  <h5 class="mb-1">{{ project.name }}</h5>
                  <span class="badge" :class="getStatusBadgeClass(project.status)">
                    {{ project.status }}
                  </span>
                </div>
                <p class="mb-1" v-if="project.description">{{ project.description }}</p>
              </button>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showOpenModal = false">
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
    <div class="modal-backdrop fade show" v-if="showOpenModal"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'

import { useAuth } from '@/composables/useAuth'
import { useMode } from '@/composables/useMode'
import { useProject } from '@/composables/useProject'
import { errorMessage } from '@/lib/errorMessage'
import type { Project } from '@/types'

const { user } = useAuth()
const {
  currentProject,
  loadProjects,
  createProject,
  openProject,
  saveProject,
  submitProject,
  closeProject,
} = useProject()
const { setMode } = useMode()

const showCreateModal = ref(false)
const showOpenModal = ref(false)
const projects = ref<Project[]>([])
const loadingProjects = ref(false)
const newProjectName = ref('')
const newProjectDescription = ref('')

const getStatusBadgeClass = (status: string): string => {
  switch (status) {
    case 'draft':
      return 'bg-secondary'
    case 'submitted':
      return 'bg-warning'
    case 'approved':
      return 'bg-success'
    default:
      return 'bg-secondary'
  }
}

const handleCreate = async (): Promise<void> => {
  if (!user.value || !newProjectName.value) return

  try {
    const project = await createProject(
      user.value.id,
      newProjectName.value,
      newProjectDescription.value || null,
    )
    await openProject(project.id)
    setMode('write')
    showCreateModal.value = false
    newProjectName.value = ''
    newProjectDescription.value = ''
  } catch (error: unknown) {
    alert('Error creating project: ' + errorMessage(error))
  }
}

const handleOpen = async (projectId: string): Promise<void> => {
  try {
    await openProject(projectId)
    setMode('write')
    showOpenModal.value = false

    // Navigate to last edited section if available
    if (currentProject.value?.last_edited_section_id) {
      // This will be handled by ReadingPage
    }
  } catch (error: unknown) {
    alert('Error opening project: ' + errorMessage(error))
  }
}

const handleSave = async (): Promise<void> => {
  if (!currentProject.value) return

  try {
    // Get current section from ReadingPage if available
    // For now, just save with current last_edited_section_id
    await saveProject()
    alert('Project saved successfully')
  } catch (error: unknown) {
    alert('Error saving project: ' + errorMessage(error))
  }
}

const handleSubmit = async (): Promise<void> => {
  if (!currentProject.value) return

  if (
    !confirm(
      'Are you sure you want to submit this project for review? It will be locked from further edits.',
    )
  ) {
    return
  }

  try {
    await submitProject()
    alert('Project submitted for review')
  } catch (error: unknown) {
    alert('Error submitting project: ' + errorMessage(error))
  }
}

const handleClose = (): void => {
  closeProject()
  setMode('read')
}

const loadUserProjects = async (): Promise<void> => {
  if (!user.value) return

  loadingProjects.value = true
  try {
    projects.value = await loadProjects(user.value.id)
  } catch (error: unknown) {
    console.error('Error loading projects:', error)
  } finally {
    loadingProjects.value = false
  }
}

onMounted(() => {
  if (showOpenModal.value) {
    void loadUserProjects()
  }
})

// Reload projects when modal opens
watch(showOpenModal, (isOpen): void => {
  if (isOpen) {
    void loadUserProjects()
  }
})
</script>
