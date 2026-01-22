# StoryWeave Setup Guide

## Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- A Supabase account and project

## Setup Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Supabase

1. Create a new Supabase project at https://supabase.com
2. Go to SQL Editor and run the schema from `docs/database-schema.sql`
3. Go to Project Settings > API to get your URL and anon key

### 3. Configure Environment Variables

1. Copy `.env.example` to `.env`
2. Fill in your Supabase credentials:

```
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 4. Set Up First Admin User

After creating your first user account through the app, you'll need to manually set them as admin in Supabase:

1. Go to Authentication > Users in Supabase dashboard
2. Find your user ID
3. Run this SQL in the SQL Editor:

```sql
UPDATE user_profiles
SET role = 'admin'
WHERE id = 'your-user-id-here';
```

### 5. Run Development Server

```bash
npm run dev
```

The app will be available at http://localhost:5173

## Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Project Structure

- `src/components/` - Reusable Vue components
- `src/views/` - Page components
- `src/composables/` - Vue composables (reusable logic)
- `src/lib/` - Utility functions (Supabase client)
- `src/router/` - Vue Router configuration
- `src/types/` - TypeScript type definitions

## Key Features

- **Read Mode**: View approved story content
- **Write Mode**: Edit projects and add new content
- **Project Management**: Create, open, save, and submit projects
- **Admin Tools**: Approve/reject projects, view story graph, manage users
