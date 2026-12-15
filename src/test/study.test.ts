import { describe, it, expect } from 'vitest';
import { totalMinutes, completion, weekDays, dateKey, validateGoogleEvents, type Session } from '@/lib/study';
const sessions: Session[]=[{id:'1',fecha:'2026-12-16',dia:'Miércoles',actividad:'Gramática',minutos:60,completado:true},{id:'2',fecha:'2026-12-19',dia:'Sábado',actividad:'Lectura',minutos:90,completado:false}];
describe('Source study rules',()=>{
 it('starts a calendar week on Monday and ends on Sunday',()=>expect(weekDays(new Date('2026-12-16T12:00:00')).map(dateKey)).toEqual(['2026-12-14','2026-12-15','2026-12-16','2026-12-17','2026-12-18','2026-12-19','2026-12-20']));
 it('counts only the duration of completed sessions',()=>expect(totalMinutes(sessions)).toBe(60));
 it('combines morning and evening completed minutes',()=>expect(totalMinutes(sessions)+totalMinutes([{...sessions[0]!,minutos:30}])).toBe(90));
 it('computes completion from completed sessions',()=>expect(completion(sessions)).toBe(50));
 it('rejects invalid Google events without replacing the current agenda',()=>expect(()=>validateGoogleEvents({eventos:[{date:'bad',title:'Test'}]})).toThrow());
 it('rejects repeated date-only titles from Google',()=>expect(()=>validateGoogleEvents({eventos:[{date:'2026-12-16',title:'16/12/2026'},{date:'2026-12-17',title:'16/12/2026'}]})).toThrow());
});
