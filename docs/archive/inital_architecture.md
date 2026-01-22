# StoryWeave Application Implementation Plan - 01/22/2026

## Architecture Overview

The application will be built as a Vue.js 3 single-page application with TypeScript, using Bootstrap for styling and Supabase for backend services (authentication, database, and real-time subscriptions).

### Data Model

The story structure will be represented as a graph:

- **Story Sections**: Text content nodes that users read (can have multiple parents and children)
- **Choices**: First-class entities that link sections together (from_section_id → to_section_id)
- **Projects**: User-owned workspaces containing draft sections and choices that can be edited, locked for review, and approved to become part of the main story
- **Users**: Managed by Supabase Auth with role-based access (admin/user)

### Viewing Modes

- **Read Mode**: Displays only approved story_sections and choices. Users navigate through the story by selecting choices.
- **Write Mode**: Displays approved content plus the user's current project edits. Users can add/edit sections and choices within their open project. When attempting to edit without a project, users are prompted to create a new project or open an existing one.

## Implementation Structure

### 1. Project Setup (`package.json`, `tsconfig.json`, `vite.config.ts`)

- Initialize Vue 3 project with TypeScript and Vite
- Install dependencies: Vue 3, TypeScript, Bootstrap 5, Supabase client
- Configure TypeScript for Vue components
- Set up environment variables for Supabase credentials (`.env`)

### 2. Supabase Database Schema

Create tables in Supabase:

**Unified Content Tables:**

- `story_sections`: id, project_id (references projects.id), content, author_id
- `choices`: id, project_id (references projects.id), text, from_section_id (references story_sections.id), to_section_id (references story_sections.id), author_id

**Project Tables:**

- `projects`: id, user_id, name, description, status (draft/submitted/approved), last_edited_section_id (nullable, tracks last location)

**User Management:**

- `user_profiles`: id (references auth.users.id), role (admin/user), display_name

**Project Status Workflow:**

- A `project` is a user-owned workspace that can contain multiple sections and choices
- All sections and choices belong to a project (project_id is always set, never NULL)
- Project status values:
  - `draft`: Project is editable by the user, content is NOT visible in read mode
  - `submitted`: Project is locked for editing and awaiting admin review, content is NOT visible in read mode
  - `approved`: Project has been approved and its content IS visible in read mode (part of the main story)
- Content visibility is determined by joining with projects table: `WHERE projects.status = 'approved'`
- `choices` link sections via `from_section_id` and `to_section_id` (both reference `story_sections.id`)
- Choices can link any two sections (approved or draft) - visibility is determined by the project status of each section
- When a user submits a project for review: set status to `submitted`, lock project from further edits
- When an admin approves a project: 
  - Set project status to `approved` (this makes all sections/choices in the project visible in read mode)
  - Operation is atomic (transaction)
  - No data migration needed - choices already reference section IDs directly
- When an admin rejects a project: set status back to `draft`, project becomes editable again
- Projects with status `draft` can be edited and resubmitted

### 3. Core Application Structure

**Main App** (`src/App.vue`)

- Router setup
- Navigation bar with login/logout
- Bootstrap styling integration

**Router Configuration** (`src/router/index.ts`)

- Route definitions for all pages
- Auth guards for protected routes
- Admin-only route guards

**Supabase Client** (`src/lib/supabase.ts`)

- Initialize Supabase client
- Export typed client for use across app

### 4. Authentication (`src/views/LoginPage.vue`, `src/composables/useAuth.ts`)

- Login/signup form using Supabase Auth
- Session management
- User state composable for Vue reactivity

### 5. Story Reading Page (`src/views/ReadingPage.vue`)

**Read Mode:**

- Display current approved story section content (sections from projects with status = 'approved')
- Show available approved choices as buttons/links (choices from projects with status = 'approved')
- Query: JOIN story_sections/choices with projects WHERE projects.status = 'approved'
- Navigate through story by selecting choices
- Track reading path/history
- Real-time updates when new projects are approved (subscribe to projects table status changes)
- Toggle button to switch to Write Mode

**Write Mode:**

- Display approved content (sections/choices from projects with status = 'approved') plus current project's content overlaid
- Show both approved choices and current project's choices (visually distinguished)
- Navigate through story (approved + current project content)
- When user attempts to add/edit content:
  - If no project open: Show modal to create new project or open existing project
  - If project open: Allow editing within that project (only if status is 'draft')
- Display current project's sections and choices in addition to approved content
- Toggle button to switch to Read Mode
- Project management controls (create, open, save, submit project)

**Project Management:**

- Modal/dialog for creating new project (name, description)
- Modal/dialog for opening existing project (list user's projects)
- When opening a project: automatically switch to write mode and navigate to `last_edited_section_id` (or start of story if null)
- Auto-save project changes (optional, with manual save button as well)
- Save project button (updates project and sets last_edited_section_id to current location, only if status is `draft`)
- Submit project button (sets project status to `submitted`, locks project from further edits)
- Track last edited location in project (for resuming)
- Disable editing controls when project status is `submitted` or `approved`

### 6. Project Management (`src/composables/useProject.ts`, `src/components/ProjectManager.vue`)

**Project Composable:**

- Load user's projects
- Create new project (creates project, then sections/choices are created with this project_id)
- Open project (loads project sections and choices: WHERE project_id = current_project.id)
- Save project (updates story_sections and choices WHERE project_id = current_project.id)
- Submit project (sets project status to 'submitted', locks project)
- Track current open project state
- Track last edited location
- Query helper: getApprovedContent() - JOIN with projects WHERE status = 'approved'
- Query helper: getProjectContent(projectId) - WHERE project_id = projectId

**Project Manager Component:**

- Modal for creating new project
- Modal for opening existing project (with project list, show status for each project)
- Project info display (name, status, last edited date)
- Save button (disabled if status is `submitted` or `approved`)
- Submit project button (disabled if status is `submitted` or `approved`, shows confirmation dialog)
- Status indicator (visual badge showing current project status)

### 7. Admin Pages

**Pending Approval** (`src/views/admin/PendingApprovalPage.vue`)

- List all projects with status `submitted`
- Show project name, author
- Preview all sections and choices in each project (query WHERE project_id = project.id)
- Show how choices link sections together (visual preview)
- Approve/reject project buttons
- On approval: 
  - Set project status to `approved` (this makes all content visible in read mode)
  - All operations must be atomic (use Supabase transaction)
  - No data migration needed - choices already reference section IDs directly
- On rejection: set project status back to `draft` (project becomes editable again)
- Optionally: allow admin to view/edit project content before approval (read-only preview)
- Optionally: allow admin to "unapprove" a project (set status back to 'draft') to remove content from story

**Story View** (`src/views/admin/StoryViewPage.vue`)

- Visual representation of entire story graph
- Graph visualization using `vis-network` library
- Show all sections (nodes) and choices (edges) from approved projects (JOIN with projects WHERE status = 'approved')
- Interactive graph: zoom, pan, click to view section/choice details
- Show which project each section/choice belongs to (color coding or labels)
- Ability to edit/delete sections and choices (optional enhancement)
- Filter by project to see only content from specific projects

**User View** (`src/views/admin/UserViewPage.vue`)

- List all users
- Show contribution count per user
- Filter by user to see their contributions
- Display user role (admin/user)

### 8. Mode Management (`src/composables/useMode.ts`)

- Track current mode (read/write)
- Toggle between read and write modes
- Handle mode-specific UI state
- When opening a project, automatically switch to write mode
- Persist mode preference (optional: localStorage)

### 9. Real-time Features (`src/composables/useRealtime.ts`)

- Supabase Realtime subscriptions for story updates
- Subscribe to `projects` table changes (when status changes to 'approved', content becomes visible)
- Subscribe to `story_sections` and `choices` table changes (new content added to approved projects)
- Update reading page when new projects are approved (refresh approved content query)
- Notify users of new content availability

### 10. Type Definitions (`src/types/index.ts`)

- TypeScript interfaces for:
  - StorySection (with project_id)
  - Choice (with project_id)
  - Project (with status: 'draft' | 'submitted' | 'approved')
  - UserProfile (extended from Supabase auth.users)
  - ViewMode (read/write)

### 11. Story Editing Interface (`src/components/StoryEditor.vue`)

- Inline editing for project sections (when in write mode with project open)
- Add new section button
- Add new choice button (with linking interface)
- Visual distinction between approved content and project content
- Link choices to approved sections or project sections
- Delete/edit project sections and choices

### 12. Styling

- Bootstrap 5 integration
- Custom CSS for story reading experience
- Visual styling to distinguish approved vs project content in write mode
- Responsive design for mobile/desktop

## File Structure

```
StoryWeave_V/
├── src/
│   ├── components/          # Reusable Vue components
│   │   ├── ProjectManager.vue
│   │   └── StoryEditor.vue
│   ├── views/               # Page components
│   │   ├── LoginPage.vue
│   │   ├── ReadingPage.vue
│   │   └── admin/
│   │       ├── PendingApprovalPage.vue  # Approves submitted projects
│   │       ├── StoryViewPage.vue
│   │       └── UserViewPage.vue
│   ├── composables/         # Vue composables (useAuth, useRealtime, useProject, useMode)
│   ├── lib/                 # Utilities (supabase client)
│   ├── router/              # Vue Router configuration
│   ├── types/               # TypeScript type definitions
│   ├── App.vue
│   └── main.ts
├── .env                     # Environment variables (Supabase URL/key)
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## Key Implementation Details

1. **Story Navigation**: Implement a state management solution (Pinia or Vuex) or use URL parameters to track current section in reading path
2. **Mode Management**: Use composable to manage read/write mode state, persist mode preference, and handle mode transitions
3. **Project State**: Track currently open project, project sections/choices, and last edited location. Load project data when opening a project. Enforce status-based editing restrictions
4. **Content Merging**: In write mode, merge approved content (JOIN with projects WHERE status = 'approved') with current project content (WHERE project_id = current_project.id), showing both with visual distinction
5. **Project Submission**: When submitting a project, set status to `submitted` and lock it from further edits. All sections/choices remain in database with their project_id
6. **Project Approval**: When admin approves a project, set project status to `approved`.
7. **Query Pattern**: Always use JOIN with projects table to filter by status. Approved content: `JOIN projects ON story_sections.project_id = projects.id WHERE projects.status = 'approved'`
8. **Graph Visualization**: Use `vis-network` library for admin story view (nodes = sections, edges = choices, filtered by approved projects)
9. **Real-time Updates**: Leverage Supabase Realtime to subscribe to changes in `projects` table (status changes) and `story_sections`/`choices` tables
10. **Admin Role Check**: Create a middleware/composable to check if current user has admin role from `user_profiles` table
11. **Transaction Safety**: Use Supabase transactions to ensure project approval is atomic (resolve all references, update project status)
12. **Status Enforcement**: Prevent editing when project status is `submitted` or `approved`. Allow editing when status is `draft`
13. **Auto-save**: Optionally implement auto-save for projects (only when status allows editing) to prevent data loss
14. **Database Indexes**: Create indexes on `story_sections.project_id`, `choices.project_id`, and `projects.status` for efficient JOIN queries
15. **Unapprove Feature**: Since content stays linked to project, admins can "unapprove" a project by changing status back to 'draft', effectively removing its content from the story

## Dependencies to Install

- `vue@^3.x` - Vue framework
- `vue-router@^4.x` - Routing
- `@supabase/supabase-js` - Supabase client
- `bootstrap@^5.x` - UI framework
- `typescript` - TypeScript support
- `@vitejs/plugin-vue` - Vite Vue plugin
- `vis-network` - Graph visualization library (for admin story view)
