import type { Ref } from 'vue'
import { ref } from 'vue'

import { supabase } from '@/lib/supabase'
import type { Project, StorySection, Choice } from '@/types'

export function useProject(): {
  currentProject: Ref<Project | null>
  projectSections: Ref<StorySection[]>
  projectChoices: Ref<Choice[]>
  loadProjects: (userId: string) => Promise<Project[]>
  createProject: (userId: string, name: string, description: string | null) => Promise<Project>
  openProject: (projectId: string) => Promise<void>
  saveProject: (lastEditedSectionId?: string | null) => Promise<void>
  submitProject: () => Promise<void>
  getApprovedContent: () => Promise<{ sections: StorySection[]; choices: Choice[] }>
  getProjectContent: (projectId: string) => Promise<{ sections: StorySection[]; choices: Choice[] }>
  closeProject: () => void
} {
  const currentProject = ref<Project | null>(null)
  const projectSections = ref<StorySection[]>([])
  const projectChoices = ref<Choice[]>([])

  const loadProjects = async (userId: string): Promise<Project[]> => {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('user_id', userId)
      .order('name')

    if (error) throw error
    return data as Project[]
  }

  const createProject = async (
    userId: string,
    name: string,
    description: string | null,
  ): Promise<Project> => {
    const { data, error } = await supabase
      .from('projects')
      .insert({
        user_id: userId,
        name,
        description,
        status: 'draft',
        last_edited_section_id: null,
      })
      .select()
      .single<Project>()

    if (error) throw error
    return data
  }

  const openProject = async (projectId: string): Promise<void> => {
    // Load project
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single<Project>()

    if (projectError) throw projectError
    currentProject.value = project

    // Load sections
    const { data: sections, error: sectionsError } = await supabase
      .from('story_sections')
      .select('*')
      .eq('project_id', projectId)

    if (sectionsError) throw sectionsError
    projectSections.value = sections as StorySection[]

    // Load choices
    const { data: choices, error: choicesError } = await supabase
      .from('choices')
      .select('*')
      .eq('project_id', projectId)

    if (choicesError) throw choicesError
    projectChoices.value = choices as Choice[]
  }

  const saveProject = async (lastEditedSectionId?: string | null): Promise<void> => {
    if (!currentProject.value || currentProject.value.status !== 'draft') {
      throw new Error('Cannot save project: not in draft status')
    }

    const updateData: { last_edited_section_id?: string | null } = {}
    if (lastEditedSectionId !== undefined) {
      updateData.last_edited_section_id = lastEditedSectionId
    } else {
      updateData.last_edited_section_id = currentProject.value.last_edited_section_id
    }

    const { error } = await supabase
      .from('projects')
      .update(updateData)
      .eq('id', currentProject.value.id)

    if (error) throw error

    currentProject.value.last_edited_section_id = updateData.last_edited_section_id
  }

  const submitProject = async (): Promise<void> => {
    if (!currentProject.value) {
      throw new Error('No project open')
    }

    const { error } = await supabase
      .from('projects')
      .update({ status: 'submitted' })
      .eq('id', currentProject.value.id)

    if (error) throw error
    currentProject.value.status = 'submitted'
  }

  const getApprovedContent = async (): Promise<{
    sections: StorySection[]
    choices: Choice[]
  }> => {
    // Get approved project IDs first
    const { data: approvedProjects, error: projectsError } = await supabase
      .from('projects')
      .select('id')
      .eq('status', 'approved')

    if (projectsError) throw projectsError

    const approvedProjectIds = approvedProjects.map((p: { id: string }) => p.id)

    if (approvedProjectIds.length === 0) {
      return { sections: [], choices: [] }
    }

    const { data: sections, error: sectionsError } = await supabase
      .from('story_sections')
      .select('*')
      .in('project_id', approvedProjectIds)

    if (sectionsError) throw sectionsError

    const { data: choices, error: choicesError } = await supabase
      .from('choices')
      .select('*')
      .in('project_id', approvedProjectIds)

    if (choicesError) throw choicesError

    return {
      sections: sections as StorySection[],
      choices: choices as Choice[],
    }
  }

  const getProjectContent = async (
    projectId: string,
  ): Promise<{ sections: StorySection[]; choices: Choice[] }> => {
    const { data: sections, error: sectionsError } = await supabase
      .from('story_sections')
      .select('*')
      .eq('project_id', projectId)

    if (sectionsError) throw sectionsError

    const { data: choices, error: choicesError } = await supabase
      .from('choices')
      .select('*')
      .eq('project_id', projectId)

    if (choicesError) throw choicesError

    return {
      sections: sections as StorySection[],
      choices: choices as Choice[],
    }
  }

  const closeProject = (): void => {
    currentProject.value = null
    projectSections.value = []
    projectChoices.value = []
  }

  return {
    currentProject,
    projectSections,
    projectChoices,
    loadProjects,
    createProject,
    openProject,
    saveProject,
    submitProject,
    getApprovedContent,
    getProjectContent,
    closeProject,
  }
}
