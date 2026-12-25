export type SectionId =
  | 'overview'
  | 'profile'
  | 'notes'
  | 'contacts'
  | 'skills'
  | 'story'
  | 'photos'
  | 'videos'
  | 'documents'
  | 'projects'
  | 'goals'
  | 'settings';

export type RecordData = Record<string, string | number | boolean | null>;

export interface PersonalRecord {
  id: string;
  section: Exclude<SectionId, 'overview' | 'profile' | 'settings'>;
  title: string;
  category: string;
  data: RecordData;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  user_id: string;
  full_name: string;
  date_of_birth: string;
  country: string;
  occupation: string;
  about: string;
  avatar_path: string;
}

export interface SectionConfig {
  id: Exclude<SectionId, 'overview' | 'profile' | 'settings'>;
  title: string;
  singular: string;
  icon: string;
  fields: { name: string; label: string; type?: string; required?: boolean }[];
}
