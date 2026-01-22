<template>
  <div v-if="currentProject && currentProject.status === 'draft'">
    <div class="card mb-3">
      <div class="card-header">
        <h5>Edit Story Content</h5>
      </div>
      <div class="card-body">
        <button class="btn btn-primary mb-3" @click="showAddSection = true">
          Add Section
        </button>
        <button class="btn btn-primary mb-3 ms-2" @click="showAddChoice = true">
          Add Choice
        </button>

        <div v-if="projectSections.length > 0">
          <h6>Project Sections:</h6>
          <div v-for="section in projectSections" :key="section.id" class="card mb-2">
            <div class="card-body">
              <div class="d-flex justify-content-between">
                <h6>Section {{ section.id }}</h6>
                <button class="btn btn-sm btn-danger" @click="deleteSection(section.id)">
                  Delete
                </button>
              </div>
              <textarea
                class="form-control mt-2"
                v-model="section.content"
                @blur="updateSection(section)"
                rows="3"
              ></textarea>
            </div>
          </div>
        </div>

        <div v-if="projectChoices.length > 0">
          <h6>Project Choices:</h6>
          <div v-for="choice in projectChoices" :key="choice.id" class="card mb-2">
            <div class="card-body">
              <div class="d-flex justify-content-between">
                <h6>Choice {{ choice.id }}</h6>
                <button class="btn btn-sm btn-danger" @click="deleteChoice(choice.id)">
                  Delete
                </button>
              </div>
              <div class="mb-2">
                <label class="form-label">Choice Text</label>
                <input
                  type="text"
                  class="form-control"
                  v-model="choice.text"
                  @blur="updateChoice(choice)"
                />
              </div>
              <div class="row">
                <div class="col-md-6">
                  <label class="form-label">From Section</label>
                  <select class="form-select" v-model="choice.from_section_id" @change="updateChoice(choice)">
                    <option :value="null">Select section...</option>
                    <option
                      v-for="section in allSections"
                      :key="section.id"
                      :value="section.id"
                    >
                      {{ section.id.substring(0, 8) }}...
                    </option>
                  </select>
                </div>
                <div class="col-md-6">
                  <label class="form-label">To Section</label>
                  <select class="form-select" v-model="choice.to_section_id" @change="updateChoice(choice)">
                    <option :value="null">Select section...</option>
                    <option
                      v-for="section in allSections"
                      :key="section.id"
                      :value="section.id"
                    >
                      {{ section.id.substring(0, 8) }}...
                    </option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Add Section Modal -->
    <div
      class="modal fade"
      :class="{ show: showAddSection, 'd-block': showAddSection }"
      v-if="showAddSection"
    >
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Add Section</h5>
            <button type="button" class="btn-close" @click="showAddSection = false"></button>
          </div>
          <div class="modal-body">
            <div class="mb-3">
              <label class="form-label">Content</label>
              <textarea
                class="form-control"
                v-model="newSectionContent"
                rows="5"
                required
              ></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showAddSection = false">
              Cancel
            </button>
            <button type="button" class="btn btn-primary" @click="addSection" :disabled="!newSectionContent">
              Add
            </button>
          </div>
        </div>
      </div>
    </div>
    <div class="modal-backdrop fade show" v-if="showAddSection"></div>

    <!-- Add Choice Modal -->
    <div
      class="modal fade"
      :class="{ show: showAddChoice, 'd-block': showAddChoice }"
      v-if="showAddChoice"
    >
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Add Choice</h5>
            <button type="button" class="btn-close" @click="showAddChoice = false"></button>
          </div>
          <div class="modal-body">
            <div class="mb-3">
              <label class="form-label">Choice Text</label>
              <input
                type="text"
                class="form-control"
                v-model="newChoiceText"
                required
              />
            </div>
            <div class="mb-3">
              <label class="form-label">From Section</label>
              <select class="form-select" v-model="newChoiceFrom">
                <option :value="null">Select section...</option>
                <option
                  v-for="section in allSections"
                  :key="section.id"
                  :value="section.id"
                >
                  {{ section.id.substring(0, 8) }}...
                </option>
              </select>
            </div>
            <div class="mb-3">
              <label class="form-label">To Section</label>
              <select class="form-select" v-model="newChoiceTo">
                <option :value="null">Select section...</option>
                <option
                  v-for="section in allSections"
                  :key="section.id"
                  :value="section.id"
                >
                  {{ section.id.substring(0, 8) }}...
                </option>
              </select>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showAddChoice = false">
              Cancel
            </button>
            <button type="button" class="btn btn-primary" @click="addChoice" :disabled="!newChoiceText">
              Add
            </button>
          </div>
        </div>
      </div>
    </div>
    <div class="modal-backdrop fade show" v-if="showAddChoice"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAuth } from '@/composables/useAuth'
import { useProject } from '@/composables/useProject'
import { supabase } from '@/lib/supabase'
import type { StorySection, Choice } from '@/types'

const { user } = useAuth()
const { currentProject, projectSections, projectChoices, getApprovedContent } = useProject()

const showAddSection = ref(false)
const showAddChoice = ref(false)
const newSectionContent = ref('')
const newChoiceText = ref('')
const newChoiceFrom = ref<string | null>(null)
const newChoiceTo = ref<string | null>(null)

const approvedSections = ref<StorySection[]>([])

const allSections = computed(() => {
  return [...approvedSections.value, ...projectSections.value]
})

const loadApprovedSections = async () => {
  const content = await getApprovedContent()
  approvedSections.value = content.sections
}

const addSection = async () => {
  if (!currentProject.value || !user.value || !newSectionContent.value) return

  try {
    const { data, error } = await supabase
      .from('story_sections')
      .insert({
        project_id: currentProject.value.id,
        content: newSectionContent.value,
        author_id: user.value.id
      })
      .select()
      .single()

    if (error) throw error

    projectSections.value.push(data)
    newSectionContent.value = ''
    showAddSection.value = false
  } catch (error: any) {
    alert('Error adding section: ' + (error.message || 'Unknown error'))
  }
}

const updateSection = async (section: StorySection) => {
  try {
    const { error } = await supabase
      .from('story_sections')
      .update({ content: section.content })
      .eq('id', section.id)

    if (error) throw error
  } catch (error: any) {
    alert('Error updating section: ' + (error.message || 'Unknown error'))
  }
}

const deleteSection = async (sectionId: string) => {
  if (!confirm('Are you sure you want to delete this section?')) return

  try {
    const { error } = await supabase
      .from('story_sections')
      .delete()
      .eq('id', sectionId)

    if (error) throw error

    projectSections.value = projectSections.value.filter(s => s.id !== sectionId)
  } catch (error: any) {
    alert('Error deleting section: ' + (error.message || 'Unknown error'))
  }
}

const addChoice = async () => {
  if (!currentProject.value || !user.value || !newChoiceText.value) return

  try {
    const { data, error } = await supabase
      .from('choices')
      .insert({
        project_id: currentProject.value.id,
        text: newChoiceText.value,
        from_section_id: newChoiceFrom.value,
        to_section_id: newChoiceTo.value,
        author_id: user.value.id
      })
      .select()
      .single()

    if (error) throw error

    projectChoices.value.push(data)
    newChoiceText.value = ''
    newChoiceFrom.value = null
    newChoiceTo.value = null
    showAddChoice.value = false
  } catch (error: any) {
    alert('Error adding choice: ' + (error.message || 'Unknown error'))
  }
}

const updateChoice = async (choice: Choice) => {
  try {
    const { error } = await supabase
      .from('choices')
      .update({
        text: choice.text,
        from_section_id: choice.from_section_id,
        to_section_id: choice.to_section_id
      })
      .eq('id', choice.id)

    if (error) throw error
  } catch (error: any) {
    alert('Error updating choice: ' + (error.message || 'Unknown error'))
  }
}

const deleteChoice = async (choiceId: string) => {
  if (!confirm('Are you sure you want to delete this choice?')) return

  try {
    const { error } = await supabase
      .from('choices')
      .delete()
      .eq('id', choiceId)

    if (error) throw error

    projectChoices.value = projectChoices.value.filter(c => c.id !== choiceId)
  } catch (error: any) {
    alert('Error deleting choice: ' + (error.message || 'Unknown error'))
  }
}

loadApprovedSections()
</script>
