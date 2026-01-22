# StoryWeave Application Architecture

## Overview

Vue.js 3 SPA with TypeScript, Bootstrap 5 styling, and Supabase backend (auth, database, real-time subscriptions). Uses Vue 3 Composition API with composables for state management.

## Data Model

Story structure is a directed graph:

- **Story Sections**: Text content nodes (can have multiple parents/children)
- **Choices**: First-class entities linking sections (`from_section_id` → `to_section_id`)
- **Projects**: User-owned workspaces containing draft sections/choices that can be edited, submitted for review, and approved to become part of the main story
- **Users**: Supabase Auth with role-based access (`admin`/`user`)

### Project Status Workflow

All sections and choices belong to a project (`project_id` is never NULL). Content visibility is determined by project status:

- **`draft`**: Editable by owner, NOT visible in read mode
- **`submitted`**: Locked for editing, awaiting admin review, NOT visible in read mode
- **`approved`**: Visible in read mode (part of main story), NOT editable

**Query Pattern**: Approved content is fetched by first querying approved project IDs, then filtering sections/choices with `.in('project_id', approvedProjectIds)`. This is implemented in `useProject.getApprovedContent()`.

**Workflow Operations**:
- **Submit**: Set status to `submitted`, locks project from edits
- **Approve**: Set status to `approved` (single update query), content becomes visible
- **Reject**: Set status back to `draft`, project becomes editable again
- **Unapprove**: Set status back to `draft` to remove content from story

Choices can link any two sections (approved or draft); visibility depends on each section's project status.

## Application Modes

### Read Mode
- Displays only approved content (sections/choices from `approved` projects)
- Navigate by selecting choices
- Real-time updates when projects are approved
- Toggle to Write Mode

### Write Mode
- Displays approved content + current project's content (visually distinguished with badges)
- Navigate through merged content (approved + project)
- Editing requires open project (prompt to create/open if none)
- Only editable when project status is `draft`
- Toggle to Read Mode

## Database Schema

**Tables**:
- `user_profiles`: `id` (FK to auth.users), `role`, `display_name`
- `projects`: `id`, `user_id`, `name`, `description`, `status`, `last_edited_section_id`
- `story_sections`: `id`, `project_id` (FK), `content`, `author_id`
- `choices`: `id`, `project_id` (FK), `text`, `from_section_id` (FK), `to_section_id` (FK), `author_id`

**Indexes**: `project_id`, `status`, `from_section_id`, `to_section_id` on relevant tables.

**RLS**: Row-level security enabled; users can edit only their own draft projects.

## Application Structure

### Core Files
- `src/App.vue`: Router view, navigation bar with conditional admin links, Bootstrap navbar, logout handler
- `src/router/index.ts`: Vue Router with `createWebHistory`, route definitions with `meta.requiresAuth` and `meta.requiresAdmin`, `beforeEach` guard that checks Supabase session and queries `user_profiles` for admin role
- `src/lib/supabase.ts`: Supabase client initialization using `createClient` with environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- `src/types/index.ts`: TypeScript interfaces for `StorySection`, `Choice`, `Project`, `ProjectStatus`, `UserProfile`, `ViewMode`
- `src/main.ts`: Vue app initialization, router setup, Bootstrap CSS/JS imports, vis-network CSS import

### Authentication
- `src/views/LoginPage.vue`: Login/signup form with toggle, email/password fields, display name field for signup, error handling
- `src/composables/useAuth.ts`: 
  - Reactive refs: `user` (Supabase User), `userProfile` (UserProfile), `loading`
  - Functions: `signIn()`, `signUp()` (creates user profile with role 'user'), `logout()`, `loadUser()`, `loadProfile()`
  - Auto-loads user on mount and subscribes to `supabase.auth.onAuthStateChange`

### Story Reading/Writing
- `src/views/ReadingPage.vue`: Main story interface
  - **Read Mode**: Displays approved content only, navigates via choices, tracks reading path in `ref<string[]>`
  - **Write Mode**: Displays merged approved + project content with visual badges, shows StoryEditor component when project open
  - Mode toggle buttons (Read/Write)
  - Current section tracked in `ref<string | null> currentSectionId`
  - Computed `currentSection` finds section from merged arrays or first section if null
  - Computed `availableChoices` filters choices by `from_section_id`
  - Real-time subscriptions to `projects`, `story_sections`, `choices` tables
  - Auto-switches to write mode when project opens, navigates to `last_edited_section_id` if available
- `src/components/StoryEditor.vue`: 
  - Only visible when project is open and status is `draft`
  - Inline editing for project sections (textarea with `@blur` update)
  - Inline editing for project choices (text input and section selectors with `@blur`/`@change` update)
  - Add section/choice modals
  - Delete buttons for sections/choices
  - Shows all sections (approved + project) in choice linking dropdowns

### Project Management
- `src/composables/useProject.ts`: 
  - Reactive refs: `currentProject`, `projectSections`, `projectChoices`
  - Functions: `loadProjects(userId)`, `createProject(userId, name, description)`, `openProject(projectId)` (loads project, sections, choices), `saveProject(lastEditedSectionId?)` (updates `last_edited_section_id`, only if draft), `submitProject()` (sets status to `submitted`), `closeProject()` (clears refs)
  - Query helpers: `getApprovedContent()` (queries approved project IDs, then sections/choices with `.in('project_id', approvedProjectIds)`), `getProjectContent(projectId)` (queries sections/choices by project_id)
- `src/components/ProjectManager.vue`:
  - Create/Open project buttons when no project open
  - Project info display (name, status badge) with Save/Submit/Close buttons when project open
  - Create project modal (name, description)
  - Open project modal (list of user's projects with status badges)
  - Save button disabled when status is `submitted`/`approved`
  - Submit button with confirmation dialog, disabled when status is `submitted`/`approved`
  - Auto-switches to write mode when project opened/created

**Project Operations**:
- **Create**: Creates project with status `draft`, opens it, switches to write mode
- **Open**: Loads project data, switches to write mode, ReadingPage navigates to `last_edited_section_id` if available
- **Save**: Updates project's `last_edited_section_id` (only if status is `draft`)
- **Submit**: Sets status to `submitted`, locks from edits

### Mode Management
- `src/composables/useMode.ts`: 
  - Shared reactive ref `mode` (initialized to `'read'`)
  - Functions: `setMode(newMode)` (updates ref and localStorage), `toggleMode()`
  - Loads from localStorage on initialization
  - Persists mode preference to localStorage on every change

### Real-time Features
- `src/composables/useRealtime.ts`: 
  - Generic composable that takes `table` name and `callback` function
  - Creates Supabase channel with `postgres_changes` subscription for all events on specified table
  - Subscribes on mount, unsubscribes on unmount
  - Used in ReadingPage to subscribe to `projects`, `story_sections`, `choices` tables

### Admin Pages
- `src/views/admin/PendingApprovalPage.vue`:
  - Lists projects with status `submitted`
  - Loads and displays all sections/choices for each project using `getProjectContent()`
  - Shows choice linkages (from/to section IDs)
  - Approve button: updates project status to `approved` (single update query)
  - Reject button: updates project status to `draft`
  - Both operations show confirmation dialogs
- `src/views/admin/StoryViewPage.vue`:
  - Graph visualization using `vis-network` library (`Network` and `Data` classes)
  - Nodes = sections (labeled with content preview), edges = choices (labeled with choice text)
  - Filter dropdown to show all approved content or filter by specific approved project
  - Interactive graph: zoom, pan (vis-network default features)
  - Color coding: single color for all nodes when filtered, different color when showing all
- `src/views/admin/UserViewPage.vue`:
  - Lists all users from `user_profiles` table
  - Shows display name, email (null in current implementation), role badge, contribution count
  - Contribution count = sum of sections + choices authored by user
  - Search/filter by display name or email
  - "View Contributions" button opens modal showing user's projects

## File Structure

```
StoryWeave_V/
├── src/
│   ├── components/
│   │   ├── ProjectManager.vue
│   │   └── StoryEditor.vue
│   ├── views/
│   │   ├── LoginPage.vue
│   │   ├── ReadingPage.vue
│   │   └── admin/
│   │       ├── PendingApprovalPage.vue
│   │       ├── StoryViewPage.vue
│   │       └── UserViewPage.vue
│   ├── composables/
│   │   ├── useAuth.ts
│   │   ├── useMode.ts
│   │   ├── useProject.ts
│   │   └── useRealtime.ts
│   ├── lib/
│   │   └── supabase.ts
│   ├── router/
│   │   └── index.ts
│   ├── types/
│   │   └── index.ts
│   ├── App.vue
│   └── main.ts
├── .env
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## Key Implementation Details

1. **State Management**: Uses Vue 3 Composition API with composables (no Pinia/Vuex). Story navigation state is managed with `ref<string | null> currentSectionId` and `ref<string[]> readingPath` in ReadingPage.vue.

2. **Content Merging**: In write mode, merges approved and project content by concatenating arrays: `[...approvedSections.value, ...projectSections.value]`. Visual distinction via Bootstrap badges ("Approved Content" / "Project Content").

3. **Status Enforcement**: Editing controls disabled when project status is `submitted` or `approved`; enabled only when `draft`. Enforced in StoryEditor (conditional rendering) and ProjectManager (disabled buttons).

4. **Admin Role Check**: Implemented in router `beforeEach` guard. Queries `user_profiles` table for user's role after session check. Redirects to home if not admin.

5. **Story Navigation**: Current section tracked in `currentSectionId` ref. When null, computed `currentSection` returns first section from merged arrays. Choice selection updates `currentSectionId` and pushes to `readingPath`.

6. **Real-time Updates**: Uses Supabase Realtime `postgres_changes` subscriptions via `useRealtime` composable. ReadingPage subscribes to `projects`, `story_sections`, and `choices` tables, reloads content on changes.

7. **Graph Visualization**: Uses `vis-network` library. Creates `Network` instance with `Data` object containing nodes (sections) and edges (choices). Nodes show content preview, edges show choice text.

8. **Project Approval**: Single Supabase update query (`update({ status: 'approved' })`). No explicit transaction wrapper, but operation is atomic at database level.

9. **Mode Persistence**: Mode preference stored in localStorage with key `'viewMode'`. Loaded on composable initialization, saved on every mode change.

10. **Query Pattern**: Approved content fetched via two-step query: first get approved project IDs, then filter sections/choices with `.in('project_id', approvedProjectIds)`. This avoids JOIN queries and works with Supabase client limitations.

## Dependencies

- `vue@^3.4.0` - Vue framework
- `vue-router@^4.3.0` - Routing
- `@supabase/supabase-js@^2.39.0` - Supabase client
- `bootstrap@^5.3.2` - UI framework
- `typescript@^5.3.0` - TypeScript support
- `@vitejs/plugin-vue@^5.0.0` - Vite Vue plugin
- `vis-network@^9.1.9` - Graph visualization (admin story view)
- `vite@^5.0.0` - Build tool
- `vue-tsc@^1.8.27` - TypeScript checker for Vue
