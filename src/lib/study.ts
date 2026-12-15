import { z } from 'zod';
import original from '@/data/datos-estudio.json';
export const sessionSchema = z.object({ id: z.string().min(1).max(100), fecha: z.iso.date(), dia: z.string().max(20), actividad: z.string().max(500), minutos: z.number().int().min(0).max(120), completado: z.boolean() });
export const eventSchema = z.object({ date: z.iso.date(), title: z.string().max(500), month: z.string().max(30).optional(), day: z.string().max(30).optional(), category: z.string().max(100).optional(), type: z.string().max(100).optional() });
export const progressSchema = z.object({ sesionesManana: z.array(sessionSchema).max(1000), sesionesTarde: z.array(sessionSchema).max(1000), eventos: z.array(eventSchema).max(2000), scriptUrl: z.string().max(2000) });
export type Session = z.infer<typeof sessionSchema>;
export type StudyEvent = z.infer<typeof eventSchema>;
export type Progress = z.infer<typeof progressSchema>;
export const config = original.configuracionManana;
// The active application uses ten evening fallback sessions, not the unused older data format.
export const initialProgress: Progress = { sesionesManana: original.sesionesMananaIniciales, sesionesTarde: ['2026-12-16','2026-12-17','2026-12-18','2026-12-19','2026-12-22','2026-12-24','2026-12-25','2026-12-26','2026-12-29','2026-12-31'].map((fecha, i) => ({ id: `t-${i+1}`, fecha, dia: new Date(`${fecha}T12:00:00`).toLocaleDateString('es-ES', { weekday:'long' }).replace(/^./, c => c.toUpperCase()), actividad:'', minutos:60, completado:false })), eventos: original.eventosIniciales, scriptUrl: '' };
export function totalMinutes(sessions: Session[]) { return sessions.reduce((total,s) => total + (s.completado ? s.minutos : 0), 0); }
export function completion(sessions: Session[]) { return sessions.length ? Math.round(sessions.filter(s => s.completado).length / sessions.length * 100) : 0; }
export function dateKey(date: Date) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`; }
export function monthDays(date: Date) { const first = new Date(date.getFullYear(),date.getMonth(),1); const offset = (first.getDay()+6)%7; return Array.from({length:42},(_,i)=> new Date(date.getFullYear(),date.getMonth(),1-offset+i)); }
export function formatDate(value: string) { return new Date(`${value}T12:00:00`).toLocaleDateString('es-ES',{day:'2-digit',month:'short'}).replace('.',''); }
export function validateGoogleEvents(value: unknown): StudyEvent[] { const result=z.object({eventos:z.array(eventSchema).max(2000)}).parse(value); const titles=new Set(result.eventos.map(e=>e.title.trim())); if(result.eventos.length>1 && titles.size===1 && /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(result.eventos[0]?.title.trim() ?? '')) throw new Error('Los eventos repiten una fecha como título. Revisa el script antes de importar.'); return result.eventos; }

export function weekDays(date: Date) { const offset=(date.getDay()+6)%7; return Array.from({length:7},(_,i)=>new Date(date.getFullYear(),date.getMonth(),date.getDate()-offset+i)); }
