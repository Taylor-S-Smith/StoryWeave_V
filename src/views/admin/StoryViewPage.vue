<template>
  <div class="container mt-4">
    <h2>Story View</h2>

    <div class="mb-3">
      <label class="form-label">Filter by Project:</label>
      <select class="form-select" v-model="selectedProjectId" @change="loadStory">
        <option :value="null">All Projects</option>
        <option v-for="project in approvedProjects" :key="project.id" :value="project.id">
          {{ project.name }}
        </option>
      </select>
    </div>

    <div v-if="loading" class="text-center">
      <div class="spinner-border" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
    </div>

    <div id="story-network" style="height: 600px; border: 1px solid #ccc"></div>
  </div>
</template>

<script setup lang="ts">
import { Network, Data } from 'vis-network'
import { ref, onMounted, onUnmounted } from 'vue'

import { useProject } from '@/composables/useProject'
import { supabase } from '@/lib/supabase'
import type { Project, StorySection, Choice } from '@/types'

const { getApprovedContent, getProjectContent } = useProject()

const approvedProjects = ref<Project[]>([])
const selectedProjectId = ref<string | null>(null)
const loading = ref(true)
let network: Network | null = null

const loadStory = async (): Promise<void> => {
  loading.value = true
  try {
    let sections: StorySection[] = []
    let choices: Choice[] = []

    if (selectedProjectId.value) {
      const content = await getProjectContent(selectedProjectId.value)
      sections = content.sections
      choices = content.choices
    } else {
      const content = await getApprovedContent()
      sections = content.sections
      choices = content.choices
    }

    // Create nodes and edges for vis-network
    const nodes = sections.map(section => ({
      id: section.id,
      label: section.content.substring(0, 50) + (section.content.length > 50 ? '...' : ''),
      title: section.content,
      color: selectedProjectId.value ? '#97C2FC' : '#FFE6CC',
    }))

    const edges = choices
      .filter(c => c.from_section_id && c.to_section_id)
      .map(choice => ({
        id: choice.id,
        from: choice.from_section_id ?? '',
        to: choice.to_section_id ?? '',
        label: choice.text,
        arrows: 'to',
      }))

    const data: Data = { nodes, edges }
    const options = {
      nodes: {
        shape: 'box',
        font: { size: 12 },
      },
      edges: {
        font: { size: 10, align: 'middle' },
        smooth: true,
      },
      layout: {
        hierarchical: false,
      },
      physics: {
        enabled: true,
      },
    }

    const container = document.getElementById('story-network')
    if (container) {
      network = new Network(container, data, options)
    }
  } catch (error) {
    console.error('Error loading story:', error)
  } finally {
    loading.value = false
  }
}

const loadApprovedProjects = async (): Promise<void> => {
  try {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('status', 'approved')
      .order('name')

    if (error) throw error
    approvedProjects.value = data as Project[]
  } catch (error) {
    console.error('Error loading approved projects:', error)
  }
}

onMounted(async () => {
  await loadApprovedProjects()
  await loadStory()
})

onUnmounted(() => {
  if (network) {
    network.destroy()
    network = null
  }
})
</script>
