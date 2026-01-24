<template>
  <div class="container mt-4">
    <div class="row mb-3">
      <div class="col">
        <div class="btn-group" role="group">
          <button
            type="button"
            class="btn"
            :class="mode === 'read' ? 'btn-primary' : 'btn-outline-primary'"
            @click="setMode('read')"
          >
            Read Mode
          </button>
          <button
            type="button"
            class="btn"
            :class="mode === 'write' ? 'btn-primary' : 'btn-outline-primary'"
            @click="setMode('write')"
          >
            Write Mode
          </button>
        </div>

        <div class="float-end" v-if="mode === 'write'">
          <ProjectManager />
        </div>
      </div>
    </div>

    <div v-if="loading" class="text-center">
      <div class="spinner-border" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
    </div>

    <div v-else-if="currentSection">
      <div class="card mb-4">
        <div class="card-body">
          <div
            v-if="mode === 'write' && isProjectSection(currentSection)"
            class="badge bg-warning mb-2"
          >
            Project Content
          </div>
          <div v-else-if="mode === 'write'" class="badge bg-success mb-2">Approved Content</div>

          <!-- eslint-disable-next-line vue/no-v-html -->
          <div class="story-content" v-html="formatContent(currentSection.content)"></div>
        </div>
      </div>

      <div class="choices">
        <h5>Choices:</h5>
        <div v-if="availableChoices.length === 0" class="alert alert-info">
          No choices available from this section.
        </div>
        <div v-else>
          <button
            v-for="choice in availableChoices"
            :key="choice.id"
            class="btn btn-outline-primary me-2 mb-2"
            @click="selectChoice(choice)"
          >
            <span v-if="mode === 'write' && isProjectChoice(choice)" class="badge bg-warning me-1">
              P
            </span>
            {{ choice.text }}
          </button>
        </div>
      </div>
    </div>

    <div v-else class="alert alert-info">
      No story content available. Start by creating a project and adding sections!
    </div>

    <StoryEditor v-if="mode === 'write' && currentProject" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'

import ProjectManager from '@/components/ProjectManager.vue'
import StoryEditor from '@/components/StoryEditor.vue'
import { useMode } from '@/composables/useMode'
import { useProject } from '@/composables/useProject'
import { useRealtime } from '@/composables/useRealtime'
import type { StorySection, Choice } from '@/types'

const { mode, setMode } = useMode()
const { currentProject, projectSections, projectChoices, getApprovedContent } = useProject()

const approvedSections = ref<StorySection[]>([])
const approvedChoices = ref<Choice[]>([])
const currentSectionId = ref<string | null>(null)
const readingPath = ref<string[]>([])
const loading = ref(true)

const currentSection = computed(() => {
  if (!currentSectionId.value) {
    // Find first section (start of story)
    const allSections =
      mode.value === 'write' && currentProject.value
        ? [...approvedSections.value, ...projectSections.value]
        : approvedSections.value

    if (allSections.length > 0) {
      return allSections[0] ?? null
    }
    return null
  }

  const allSections =
    mode.value === 'write' && currentProject.value
      ? [...approvedSections.value, ...projectSections.value]
      : approvedSections.value

  return allSections.find(s => s.id === currentSectionId.value) || null
})

const availableChoices = computed(() => {
  if (!currentSection.value) return []

  const allChoices =
    mode.value === 'write' && currentProject.value
      ? [...approvedChoices.value, ...projectChoices.value]
      : approvedChoices.value

  return allChoices.filter(c => c.from_section_id === currentSection.value?.id)
})

const isProjectSection = (section: StorySection): boolean => {
  return !!(currentProject.value && section.project_id === currentProject.value.id)
}

const isProjectChoice = (choice: Choice): boolean => {
  return !!(currentProject.value && choice.project_id === currentProject.value.id)
}

const formatContent = (content: string): string => {
  return content.replace(/\n/g, '<br>')
}

const selectChoice = (choice: Choice): void => {
  if (choice.to_section_id) {
    readingPath.value.push(currentSectionId.value || '')
    currentSectionId.value = choice.to_section_id
  }
}

const loadContent = async (): Promise<void> => {
  loading.value = true
  try {
    const content = await getApprovedContent()
    approvedSections.value = content.sections
    approvedChoices.value = content.choices

    // Reset to start if no current section
    if (!currentSectionId.value && approvedSections.value.length > 0) {
      currentSectionId.value = null // Will trigger computed to find first section
    }
  } catch (error) {
    console.error('Error loading content:', error)
  } finally {
    loading.value = false
  }
}

// Watch for project changes in write mode
watch(
  [(): typeof currentProject.value => currentProject.value, (): typeof mode.value => mode.value],
  async (): Promise<void> => {
    if (mode.value === 'write' && currentProject.value) {
      // Project content is already loaded in useProject
      // Navigate to last edited section if available
      if (currentProject.value.last_edited_section_id) {
        currentSectionId.value = currentProject.value.last_edited_section_id
      }
    }
    await loadContent()
  },
  { immediate: false },
)

// Real-time updates
useRealtime('projects', () => {
  void loadContent()
})

useRealtime('story_sections', () => {
  void loadContent()
})

useRealtime('choices', () => {
  void loadContent()
})

onMounted(async (): Promise<void> => {
  await loadContent()

  // Auto-switch to write mode when project is opened
  if (currentProject.value) {
    setMode('write')
    // Navigate to last edited section if available
    if (currentProject.value.last_edited_section_id) {
      currentSectionId.value = currentProject.value.last_edited_section_id
    }
  }
})
</script>

<style scoped>
.story-content {
  font-size: 1.1rem;
  line-height: 1.8;
  white-space: pre-wrap;
}
</style>
