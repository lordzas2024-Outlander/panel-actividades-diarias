import { z } from 'zod';
import original from '@/data/datos-estudio.json';
export const studyTaskSchema = z.object({ id: z.string().min(1).max(100), titulo: z.string().max(500), minutos: z.number().int().min(0).max(240), completado: z.boolean() });
export type StudyTask = z.infer<typeof studyTaskSchema>;
export const sessionSchema = z.object({ id: z.string().min(1).max(100), fecha: z.iso.date(), dia: z.string().max(20), actividad: z.string().max(500), minutos: z.number().int().min(0).max(120), completado: z.boolean(), tareas: z.array(studyTaskSchema).max(50).optional() });
export const eventSchema = z.object({ date: z.iso.date(), title: z.string().max(500), month: z.string().max(30).optional(), day: z.string().max(30).optional(), category: z.string().max(100).optional(), type: z.string().max(100).optional() });
export const focusSchema = z.object({ id:z.string().min(1).max(100), actividad:z.string().trim().min(1).max(500), rutina:z.enum(['manana','tarde']), fecha:z.iso.date(), durationMs:z.number().int().min(60000).max(7200000), elapsedMs:z.number().int().min(0).max(7200000), startedAt:z.number().int().nonnegative().nullable() });
export const focusLogSchema = focusSchema.pick({id:true,actividad:true,rutina:true,fecha:true}).extend({ segundos:z.number().min(0).max(7200) });
export type FocusSession = z.infer<typeof focusSchema>;
export const progressSchema = z.object({ sesionesManana: z.array(sessionSchema).max(1000), sesionesTarde: z.array(sessionSchema).max(1000), eventos: z.array(eventSchema).max(2000), scriptUrl: z.string().max(2000), activeFocus:focusSchema.nullable().optional(), focusLogs:z.array(focusLogSchema).max(10000).optional() });
export type Session = z.infer<typeof sessionSchema>;
export type StudyEvent = z.infer<typeof eventSchema>;
export type Progress = z.infer<typeof progressSchema>;
export const config = original.configuracionManana;
// The active application uses ten evening fallback sessions, not the unused older data format.
export const initialProgress: Progress = { sesionesManana: original.sesionesMananaIniciales, sesionesTarde: ['2026-12-16','2026-12-17','2026-12-18','2026-12-19','2026-12-22','2026-12-24','2026-12-25','2026-12-26','2026-12-29','2026-12-31'].map((fecha, i) => ({ id: `t-${i+1}`, fecha, dia: new Date(`${fecha}T12:00:00`).toLocaleDateString('es-ES', { weekday:'long' }).replace(/^./, c => c.toUpperCase()), actividad:'', minutos:60, completado:false })), eventos: original.eventosIniciales, scriptUrl: '' };
export function getSessionTasks(s: Session): StudyTask[] { return s.tareas && s.tareas.length > 0 ? s.tareas : [{ id: `${s.id}-1`, titulo: s.actividad, minutos: s.minutos, completado: s.completado }]; }
export function isSessionDone(s: Session): boolean { const tasks = getSessionTasks(s); return tasks.length > 0 && tasks.every(t => t.completado); }
export function totalMinutes(sessions: Session[]) { return sessions.reduce((total, s) => total + getSessionTasks(s).reduce((sum, t) => sum + (t.completado ? t.minutos : 0), 0), 0); }
export function completion(sessions: Session[]) { return sessions.length ? Math.round(sessions.filter(isSessionDone).length / sessions.length * 100) : 0; }
export function dateKey(date: Date) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`; }
export function monthDays(date: Date) { const first = new Date(date.getFullYear(),date.getMonth(),1); const offset = (first.getDay()+6)%7; return Array.from({length:42},(_,i)=> new Date(date.getFullYear(),date.getMonth(),1-offset+i)); }
export function formatDate(value: string) { return new Date(`${value}T12:00:00`).toLocaleDateString('es-ES',{day:'2-digit',month:'short'}).replace('.',''); }
export function validateGoogleEvents(value: unknown): StudyEvent[] { const result=z.object({eventos:z.array(eventSchema).max(2000)}).parse(value); const titles=new Set(result.eventos.map(e=>e.title.trim())); if(result.eventos.length>1 && titles.size===1 && /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(result.eventos[0]?.title.trim() ?? '')) throw new Error('Los eventos repiten una fecha como título. Revisa el script antes de importar.'); return result.eventos; }

export function weekDays(date: Date) { const offset=(date.getDay()+6)%7; return Array.from({length:7},(_,i)=>new Date(date.getFullYear(),date.getMonth(),date.getDate()-offset+i)); }

// Wall-clock deltas keep background tabs accurate; paused time never counts.
export function focusElapsed(focus:FocusSession, now:number) { return Math.min(focus.durationMs,focus.elapsedMs+(focus.startedAt===null?0:Math.max(0,now-focus.startedAt))); }
export function finishFocus(progress:Progress, focus:FocusSession, now:number):Progress {
 const logs=progress.focusLogs??[];
 const segundos=focusElapsed(focus,now)/1000;
 return {...progress,activeFocus:null,focusLogs:segundos>0&&!logs.some(log=>log.id===focus.id)?[...logs,{id:focus.id,actividad:focus.actividad,rutina:focus.rutina,fecha:focus.fecha,segundos}]:logs};
}
export function focusMinutes(progress:Progress, rutina?:'manana'|'tarde') { return (progress.focusLogs??[]).filter(log=>!rutina||log.rutina===rutina).reduce((sum,log)=>sum+log.segundos/60,0); }

// Activity metrics merge timer logs and completed panel tasks under one name, ignoring case, accents and extra spaces.
export type ActivityMetric = { key:string; name:string; minutes:number; focusMinutes:number; taskMinutes:number; blocks:number; percent:number };
export function activityKey(name:string) { return name.trim().replace(/\s+/g,' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
export function activityMetrics(progress:Progress, period?:string) {
 const entries=[
  ...[...progress.sesionesManana,...progress.sesionesTarde].flatMap(s=>getSessionTasks(s).filter(t=>t.completado&&t.minutos>0).map(t=>({name:t.titulo,fecha:s.fecha,minutes:t.minutos,focus:false}))),
  ...(progress.focusLogs??[]).filter(log=>log.segundos>0).map(log=>({name:log.actividad,fecha:log.fecha,minutes:log.segundos/60,focus:true})),
 ];
 const months=[...new Set(entries.map(e=>e.fecha.slice(0,7)))].sort().reverse();
 const selected=period&&months.includes(period)?period:null;
 const inPeriod=selected?entries.filter(e=>e.fecha.startsWith(selected)):entries;
 const groups=new Map<string,ActivityMetric>();
 for(const entry of inPeriod){
  const clean=entry.name.trim().replace(/\s+/g,' ');
  const key=activityKey(clean)||'sin-nombre';
  const group=groups.get(key)??{key,name:clean?clean.charAt(0).toUpperCase()+clean.slice(1):'Sin nombre',minutes:0,focusMinutes:0,taskMinutes:0,blocks:0,percent:0};
  group.minutes+=entry.minutes;
  if(entry.focus)group.focusMinutes+=entry.minutes;else group.taskMinutes+=entry.minutes;
  group.blocks+=1;
  groups.set(key,group);
 }
 const totalMinutes=inPeriod.reduce((sum,e)=>sum+e.minutes,0);
 const activities=[...groups.values()].map(a=>({...a,percent:totalMinutes?Math.round(a.minutes/totalMinutes*100):0})).sort((a,b)=>b.minutes-a.minutes||a.name.localeCompare(b.name,'es'));
 return {months,selected,totalMinutes,blocks:inPeriod.length,focusBlocks:inPeriod.filter(e=>e.focus).length,activeDays:new Set(inPeriod.map(e=>e.fecha)).size,activities};
}
export function formatDuration(minutes:number) { const total=Math.round(minutes); if(total<1)return minutes>0?'menos de 1 min':'0 min'; const h=Math.floor(total/60),m=total%60; return h?(m?`${h} h ${m} min`:`${h} h`):`${m} min`; }

// The calendar and agenda read planned sessions directly, so they always match the study panel.
export type Rutina = 'manana'|'tarde';
export type SessionAgendaItem = { kind:'sesion'; date:string; rutina:Rutina; session:Session; label:string; done:number; total:number; minutes:number; completed:boolean };
export type AgendaItem = SessionAgendaItem | { kind:'evento'; date:string; event:StudyEvent };
export function agendaItems(progress:Progress, from?:string):AgendaItem[] {
 const sessions=(['manana','tarde'] as const).flatMap(rutina=>(rutina==='manana'?progress.sesionesManana:progress.sesionesTarde).map((session):SessionAgendaItem=>{
  const tasks=getSessionTasks(session);
  const titles=[...new Set(tasks.map(t=>t.titulo.trim()).filter(Boolean))];
  return {kind:'sesion',date:session.fecha,rutina,session,label:titles.length?titles.join(' · '):rutina==='manana'?'Estudio de mañana':'Estudio de tarde',done:tasks.filter(t=>t.completado).length,total:tasks.length,minutes:tasks.reduce((sum,t)=>sum+t.minutos,0),completed:isSessionDone(session)};
 }));
 // The reference agenda ships a generic morning placeholder; the real session replaces it on that day.
 const morningDates=new Set(progress.sesionesManana.map(s=>s.fecha));
 const events=progress.eventos.filter(e=>!(e.category==='Estudio Mañana'&&morningDates.has(e.date))).map((event):AgendaItem=>({kind:'evento',date:event.date,event}));
 const order=(item:AgendaItem)=>item.kind==='evento'?2:item.rutina==='manana'?0:1;
 return [...sessions,...events].filter(item=>!from||item.date>=from).sort((a,b)=>a.date.localeCompare(b.date)||order(a)-order(b));
}
