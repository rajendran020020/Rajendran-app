import type { User } from '@supabase/supabase-js';
import { STORAGE_BUCKET, supabase } from './supabase';
import type { PersonalRecord, RecordData, SectionConfig, UserProfile } from './types';

const recordsTable = 'records';
const profilesTable = 'profiles';

export async function getRecords(): Promise<PersonalRecord[]> {
  const { data, error } = await supabase.from(recordsTable)
    .select('id,section,title,category,data,is_favorite,created_at,updated_at')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as PersonalRecord[];
}

export async function saveRecord(
  user: User,
  section: PersonalRecord['section'],
  title: string,
  category: string,
  values: RecordData,
  id?: string,
): Promise<PersonalRecord> {
  const payload = {
    user_id: user.id,
    section,
    title,
    category,
    data: values,
    updated_at: new Date().toISOString(),
  };
  const query = id
    ? supabase.from(recordsTable).update(payload).eq('id', id)
    : supabase.from(recordsTable).insert(payload);
  const { data, error } = await query
    .select('id,section,title,category,data,is_favorite,created_at,updated_at')
    .single();
  if (error) throw error;
  return data as PersonalRecord;
}

export async function removeRecord(id: string): Promise<void> {
  const { error } = await supabase.from(recordsTable).delete().eq('id', id);
  if (error) throw error;
}

export async function toggleFavorite(record: PersonalRecord): Promise<void> {
  const { error } = await supabase.from(recordsTable)
    .update({ is_favorite: !record.is_favorite })
    .eq('id', record.id);
  if (error) throw error;
}

const emptyProfile = (user: User): UserProfile => ({
  user_id: user.id,
  full_name: user.user_metadata.full_name ?? '',
  date_of_birth: '',
  country: '',
  occupation: '',
  about: '',
  avatar_path: '',
});

export async function getProfile(user: User): Promise<UserProfile> {
  const { data, error } = await supabase.from(profilesTable)
    .select('user_id,full_name,date_of_birth,country,occupation,about,avatar_path')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) throw error;
  return data ? data as UserProfile : emptyProfile(user);
}

export async function saveProfile(profile: UserProfile): Promise<UserProfile> {
  const { data, error } = await supabase.from(profilesTable)
    .upsert(profile, { onConflict: 'user_id' })
    .select('user_id,full_name,date_of_birth,country,occupation,about,avatar_path')
    .single();
  if (error) throw error;
  return data as UserProfile;
}

export async function uploadFile(
  user: User,
  file: File,
  section: SectionConfig['id'],
  onProgress: (progress: number) => void,
): Promise<{ path: string; publicUrl: string }> {
  const safeName = file.name.replace(/[^\w.-]+/g, '-');
  const path = `${user.id}/${section}/${crypto.randomUUID()}-${safeName}`;
  const { data: sessionResult, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionResult.session) throw new Error('Your session expired. Sign in again before uploading.');
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!key) throw new Error('The Supabase publishable key is not configured.');
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const encodedPath = path.split('/').map(encodeURIComponent).join('/');
    xhr.open('POST', `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/${STORAGE_BUCKET}/${encodedPath}`);
    xhr.setRequestHeader('apikey', key);
    xhr.setRequestHeader('Authorization', `Bearer ${sessionResult.session.access_token}`);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else {
        let detail = `Upload failed (${xhr.status}).`;
        try {
          const response = JSON.parse(xhr.responseText) as { message?: string };
          if (response.message) detail = response.message;
        } catch {
          if (xhr.responseText) detail = xhr.responseText;
        }
        reject(new Error(detail));
      }
    };
    xhr.onerror = () => reject(new Error('Network error while uploading your file.'));
    xhr.onabort = () => reject(new Error('File upload was cancelled.'));
    xhr.send(file);
  });
  const { data, error: urlError } = await supabase.storage
    .from(STORAGE_BUCKET).createSignedUrl(path, 3600);
  if (urlError) throw urlError;
  return { path, publicUrl: data.signedUrl };
}

export async function getSignedFileUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET).createSignedUrl(path, 3600);
  if (error) throw error;
  return data.signedUrl;
}

export async function deleteStoredFile(path: string): Promise<void> {
  const { error } = await supabase.storage.from(STORAGE_BUCKET).remove([path]);
  if (error) throw error;
}

export async function renameStoredFile(path: string, newName: string): Promise<string> {
  const folder = path.slice(0, path.lastIndexOf('/') + 1);
  const safeName = newName.replace(/[^\w.-]+/g, '-');
  const newPath = `${folder}${crypto.randomUUID()}-${safeName}`;
  const { error: copyError } = await supabase.storage.from(STORAGE_BUCKET).copy(path, newPath);
  if (copyError) throw copyError;
  const { error: deleteError } = await supabase.storage.from(STORAGE_BUCKET).remove([path]);
  if (deleteError) {
    await supabase.storage.from(STORAGE_BUCKET).remove([newPath]);
    throw deleteError;
  }
  return newPath;
}
