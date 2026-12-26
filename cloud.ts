import { supabase } from '../supabase';
import type { Entry, Section, Profile, CloudFile } from '../types';
const bucket='rajendran-files';
function check<T>(r:{data:T;error:unknown}):T { if(r.error) throw r.error; return r.data; }
export async function profile(uid:string):Promise<Profile|null>{return check(await supabase.from('raj_profiles').select('*').eq('user_id',uid).maybeSingle());}
export async function saveProfile(uid:string,data:Record<string,string>){check(await supabase.from('raj_profiles').upsert({user_id:uid,data}));}
export async function entries(uid:string,section:Section):Promise<Entry[]>{return check(await supabase.from('raj_entries').select('*').eq('user_id',uid).eq('section',section).order(section==='story'?'created_at':'updated_at',{ascending:false}));}
export async function saveEntry(uid:string,section:Section,data:Record<string,string>,id?:string){const q=id?supabase.from('raj_entries').update({data}).eq('id',id).eq('user_id',uid):supabase.from('raj_entries').insert({user_id:uid,section,data});check(await q);}
export async function deleteEntry(uid:string,id:string){check(await supabase.from('raj_entries').delete().eq('id',id).eq('user_id',uid));}
export async function files(uid:string):Promise<CloudFile[]>{return check(await supabase.from('raj_files').select('*').eq('user_id',uid).order('created_at',{ascending:false}));}
export async function upload(uid:string,file:File,category:string,progress:(n:number)=>void,tag:string){
 const path=`${uid}/${crypto.randomUUID()}`; progress(10);
 check(await supabase.storage.from(bucket).upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false})); progress(80);
 const r=await supabase.from('raj_files').insert({user_id:uid,path,name:file.name,category,tag,mime:file.type||'application/octet-stream'}).select().single();
 if(r.error){await supabase.storage.from(bucket).remove([path]);throw r.error;} progress(100); return r.data as CloudFile;
}
export async function signed(f:CloudFile){const d=check(await supabase.storage.from(bucket).createSignedUrl(f.path,300));return d.signedUrl;}
export async function renameFile(uid:string,id:string,name:string){check(await supabase.from('raj_files').update({name}).eq('id',id).eq('user_id',uid));}
export async function deleteFile(uid:string,f:CloudFile){check(await supabase.storage.from(bucket).remove([f.path]));check(await supabase.from('raj_files').delete().eq('id',f.id).eq('user_id',uid));}

export async function tagFile(uid:string,id:string,tag:string){check(await supabase.from('raj_files').update({tag}).eq('id',id).eq('user_id',uid));}
