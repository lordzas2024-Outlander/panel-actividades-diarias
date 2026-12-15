import { getCookie, setCookie, setResponseHeader } from '@tanstack/react-start/server';
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { initialProgress, progressSchema, type Progress } from './study';
async function ownerKey(create: boolean) {
  setResponseHeader('Cache-Control','private, no-store');
  let token = getCookie('study-browser');
  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    if (!create) throw new Error('Abre de nuevo el panel para recuperar tu sesión privada.');
    token = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2,'0')).join('');
    setCookie('study-browser', token, { httpOnly:true, secure:true, sameSite:'none', path:'/', maxAge:60*60*24*365, partitioned:true });
  }
  const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest),b => b.toString(16).padStart(2,'0')).join('');
}
export async function readProgress(): Promise<Progress> {
 const key=await ownerKey(true);
 const {data,error}=await supabaseAdmin.from('study_progress').select('payload').eq('owner_key',key).maybeSingle();
 if(error) throw new Error('No se pudo cargar tu progreso. Inténtalo de nuevo.');
 return data ? progressSchema.parse(data.payload) : initialProgress;
}
export async function writeProgress(payload: Progress) {
 const key=await ownerKey(false);
 const {error}=await supabaseAdmin.from('study_progress').upsert({owner_key:key,payload,updated_at:new Date().toISOString()});
 if(error) throw new Error('No se pudo guardar. Tus cambios siguen en pantalla; vuelve a intentarlo.');
 return {saved:true};
}
