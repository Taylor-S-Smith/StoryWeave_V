export interface StorySection {
  id: string
  project_id: string
  content: string
  author_id: string
}

export interface Choice {
  id: string
  project_id: string
  text: string
  from_section_id: string | null
  to_section_id: string | null
  author_id: string
}

export type ProjectStatus = 'draft' | 'submitted' | 'approved'

export interface Project {
  id: string
  user_id: string
  name: string
  description: string | null
  status: ProjectStatus
  last_edited_section_id: string | null
}

export interface UserProfile {
  id: string
  role: 'admin' | 'user'
  display_name: string | null
}

export type ViewMode = 'read' | 'write'
