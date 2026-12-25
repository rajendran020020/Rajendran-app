import type { SectionConfig, SectionId } from './types';

export const sectionItems: { id: SectionId; label: string; icon: string }[] = [
  { id: 'overview', label: 'Overview', icon: 'LayoutDashboard' },
  { id: 'profile', label: 'My Profile', icon: 'CircleUserRound' },
  { id: 'notes', label: 'My Notes', icon: 'NotebookPen' },
  { id: 'contacts', label: 'My Contacts', icon: 'ContactRound' },
  { id: 'skills', label: 'My Skills', icon: 'Sparkles' },
  { id: 'story', label: 'Life Story', icon: 'BookHeart' },
  { id: 'photos', label: 'My Photos', icon: 'Images' },
  { id: 'videos', label: 'My Videos', icon: 'Clapperboard' },
  { id: 'documents', label: 'Documents', icon: 'FolderOpen' },
  { id: 'projects', label: 'My Projects', icon: 'BriefcaseBusiness' },
  { id: 'goals', label: 'My Goals', icon: 'Target' },
  { id: 'settings', label: 'Settings', icon: 'Settings2' },
];

export const sectionConfigs: SectionConfig[] = [
  { id: 'notes', title: 'My Notes', singular: 'Note', icon: 'NotebookPen', fields: [
    { name: 'body', label: 'Note', type: 'textarea', required: true },
  ] },
  { id: 'contacts', title: 'My Contacts', singular: 'Contact', icon: 'ContactRound', fields: [
    { name: 'phone', label: 'Phone number', type: 'tel' },
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'address', label: 'Address' },
    { name: 'body', label: 'Additional notes', type: 'textarea' },
  ] },
  { id: 'skills', title: 'My Skills', singular: 'Skill', icon: 'Sparkles', fields: [
    { name: 'category', label: 'Skill category' },
    { name: 'level', label: 'Skill level (Beginner, Intermediate, Advanced)' },
    { name: 'progress', label: 'Learning progress (%)', type: 'number' },
  ] },
  { id: 'story', title: 'Life Story', singular: 'Story entry', icon: 'BookHeart', fields: [
    { name: 'date', label: 'Date', type: 'date' },
    { name: 'body', label: 'Your story', type: 'textarea', required: true },
    { name: 'photo_url', label: 'Photo URL (optional)' },
    { name: 'photo', label: 'Attach a photo (optional)', type: 'file' },
  ] },
  { id: 'photos', title: 'My Photos', singular: 'Photo', icon: 'Images', fields: [
    { name: 'file', label: 'Choose photo', type: 'file', required: true },
    { name: 'category', label: 'Category' },
  ] },
  { id: 'videos', title: 'My Videos', singular: 'Video', icon: 'Clapperboard', fields: [
    { name: 'file', label: 'Choose video', type: 'file', required: true },
    { name: 'category', label: 'Category' },
  ] },
  { id: 'documents', title: 'Documents', singular: 'Document', icon: 'FolderOpen', fields: [
    { name: 'file', label: 'Choose document', type: 'file', required: true },
    { name: 'category', label: 'Category' },
  ] },
  { id: 'projects', title: 'My Projects', singular: 'Project', icon: 'BriefcaseBusiness', fields: [
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'budget', label: 'Budget', type: 'number' },
    { name: 'start_date', label: 'Start date', type: 'date' },
    { name: 'target_date', label: 'Target date', type: 'date' },
    { name: 'progress', label: 'Progress (%)', type: 'number' },
    { name: 'status', label: 'Status (Planning, In progress, Complete)' },
    { name: 'attachment', label: 'Attach a file (optional)', type: 'file' },
  ] },
  { id: 'goals', title: 'My Goals', singular: 'Goal', icon: 'Target', fields: [
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'target_date', label: 'Target date', type: 'date' },
    { name: 'progress', label: 'Progress (%)', type: 'number' },
    { name: 'status', label: 'Status (Not started, In progress, Complete)' },
    { name: 'attachment', label: 'Attach a file (optional)', type: 'file' },
  ] },
];
