-- StoryWeave Database Schema
-- Run this in your Supabase SQL editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- User Profiles table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  display_name TEXT
);

-- Projects table
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved')),
  last_edited_section_id UUID
);

-- Story Sections table
CREATE TABLE IF NOT EXISTS story_sections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Choices table
CREATE TABLE IF NOT EXISTS choices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  from_section_id UUID REFERENCES story_sections(id) ON DELETE CASCADE,
  to_section_id UUID REFERENCES story_sections(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_story_sections_project_id ON story_sections(project_id);
CREATE INDEX IF NOT EXISTS idx_story_sections_author_id ON story_sections(author_id);
CREATE INDEX IF NOT EXISTS idx_choices_project_id ON choices(project_id);
CREATE INDEX IF NOT EXISTS idx_choices_from_section_id ON choices(from_section_id);
CREATE INDEX IF NOT EXISTS idx_choices_to_section_id ON choices(to_section_id);
CREATE INDEX IF NOT EXISTS idx_choices_author_id ON choices(author_id);
CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);

-- Enable Row Level Security
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE story_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE choices ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_profiles
CREATE POLICY "Users can view all profiles" ON user_profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can update their own profile" ON user_profiles
  FOR UPDATE USING (auth.uid() = id);

-- RLS Policies for projects
CREATE POLICY "Users can view all projects" ON projects
  FOR SELECT USING (true);

CREATE POLICY "Users can create their own projects" ON projects
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own projects" ON projects
  FOR UPDATE USING (auth.uid() = user_id);

-- RLS Policies for story_sections
CREATE POLICY "Users can view all sections" ON story_sections
  FOR SELECT USING (true);

CREATE POLICY "Users can create sections in their projects" ON story_sections
  FOR INSERT WITH CHECK (
    auth.uid() = author_id AND
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = story_sections.project_id
      AND projects.user_id = auth.uid()
      AND projects.status = 'draft'
    )
  );

CREATE POLICY "Users can update sections in their draft projects" ON story_sections
  FOR UPDATE USING (
    auth.uid() = author_id AND
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = story_sections.project_id
      AND projects.user_id = auth.uid()
      AND projects.status = 'draft'
    )
  );

CREATE POLICY "Users can delete sections in their draft projects" ON story_sections
  FOR DELETE USING (
    auth.uid() = author_id AND
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = story_sections.project_id
      AND projects.user_id = auth.uid()
      AND projects.status = 'draft'
    )
  );

-- RLS Policies for choices
CREATE POLICY "Users can view all choices" ON choices
  FOR SELECT USING (true);

CREATE POLICY "Users can create choices in their projects" ON choices
  FOR INSERT WITH CHECK (
    auth.uid() = author_id AND
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = choices.project_id
      AND projects.user_id = auth.uid()
      AND projects.status = 'draft'
    )
  );

CREATE POLICY "Users can update choices in their draft projects" ON choices
  FOR UPDATE USING (
    auth.uid() = author_id AND
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = choices.project_id
      AND projects.user_id = auth.uid()
      AND projects.status = 'draft'
    )
  );

CREATE POLICY "Users can delete choices in their draft projects" ON choices
  FOR DELETE USING (
    auth.uid() = author_id AND
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = choices.project_id
      AND projects.user_id = auth.uid()
      AND projects.status = 'draft'
    )
  );
