import { describe, it, expect } from 'vitest';
import { totalMinutes, completion, getSessionTasks, isSessionDone, weekDays, dateKey, validateGoogleEvents, activityMetrics, formatDuration, agendaItems, initialProgress, type Progress, type Session } from '@/lib/study';
const sessions: Session[]=[{id:'1',fecha:'2026-12-16',dia:'Miércoles',actividad:'Gramática',minutos:60,completado:true},{id:'2',fecha:'2026-12-19',dia:'Sábado',actividad:'Lectura',minutos:90,completado:false}];
describe('Source study rules',()=>{
 it('starts a calendar week on Monday and ends on Sunday',()=>expect(weekDays(new Date('2026-12-16T12:00:00')).map(dateKey)).toEqual(['2026-12-14','2026-12-15','2026-12-16','2026-12-17','2026-12-18','2026-12-19','2026-12-20']));
 it('counts only the duration of completed sessions',()=>expect(totalMinutes(sessions)).toBe(60));
 it('combines morning and evening completed minutes',()=>expect(totalMinutes(sessions)+totalMinutes([{...sessions[0]!,minutos:30}])).toBe(90));
 it('computes completion from completed sessions',()=>expect(completion(sessions)).toBe(50));
 it('rejects invalid Google events without replacing the current agenda',()=>expect(()=>validateGoogleEvents({eventos:[{date:'bad',title:'Test'}]})).toThrow());
 it('rejects repeated date-only titles from Google',()=>expect(()=>validateGoogleEvents({eventos:[{date:'2026-12-16',title:'16/12/2026'},{date:'2026-12-17',title:'16/12/2026'}]})).toThrow());
 it('converts a legacy session without tareas into a single task',()=>{
  expect(getSessionTasks(sessions[0]!)).toEqual([{id:'1-1',titulo:'Gramática',minutos:60,completado:true}]);
 });
 it('sums completed task minutes and marks the day done only when all tasks are completed',()=>{
  const multi: Session={id:'m-1',fecha:'2026-12-20',dia:'Domingo',actividad:'Lectura',minutos:90,completado:false,tareas:[{id:'t1',titulo:'Lectura',minutos:30,completado:true},{id:'t2',titulo:'Verbos',minutos:60,completado:false}]};
  expect(totalMinutes([multi])).toBe(30);
  expect(isSessionDone(multi)).toBe(false);
  expect(completion([multi])).toBe(0);
  const doneMulti: Session={...multi,tareas:multi.tareas!.map(t=>({...t,completado:true}))};
  expect(totalMinutes([doneMulti])).toBe(90);
  expect(isSessionDone(doneMulti)).toBe(true);
  expect(completion([doneMulti])).toBe(100);
 });
});

describe('Activity metrics',()=>{
 const base: Progress={...initialProgress,
  sesionesManana:[{id:'a',fecha:'2026-12-16',dia:'Miércoles',actividad:'Listening',minutos:60,completado:false,tareas:[{id:'a1',titulo:'Listening',minutos:30,completado:true},{id:'a2',titulo:'Gramática B2',minutos:45,completado:true},{id:'a3',titulo:'Writing',minutos:60,completado:false}]}],
  sesionesTarde:[{id:'b',fecha:'2027-01-05',dia:'Martes',actividad:'Phrasal verbs',minutos:20,completado:true}],
  focusLogs:[{id:'f1',actividad:'  listening ',rutina:'manana',fecha:'2026-12-17',segundos:1500},{id:'f2',actividad:'Gramatica b2',rutina:'tarde',fecha:'2026-12-17',segundos:900}]};
 it('adds timer sessions and completed panel activities under the same activity',()=>{
  const m=activityMetrics(base);
  const listening=m.activities.find(a=>a.key==='listening');
  expect(listening).toMatchObject({name:'Listening',minutes:55,focusMinutes:25,taskMinutes:30,blocks:2});
  expect(m.activities.find(a=>a.key==='gramatica b2')).toMatchObject({minutes:60,focusMinutes:15,taskMinutes:45});
  expect(m.totalMinutes).toBe(135);
 });
 it('leaves out activities that are not completed',()=>expect(activityMetrics(base).activities.some(a=>a.key==='writing')).toBe(false));
 it('gives an activity the student added its own row and share',()=>expect(activityMetrics(base).activities.find(a=>a.key==='phrasal verbs')).toMatchObject({minutes:20,percent:15}));
 it('orders activities from most to least time',()=>expect(activityMetrics(base).activities.map(a=>a.key)).toEqual(['gramatica b2','listening','phrasal verbs']));
 it('limits the metrics to the chosen month and lists months newest first',()=>{
  const m=activityMetrics(base,'2027-01');
  expect(m.months).toEqual(['2027-01','2026-12']);
  expect(m.activities.map(a=>a.key)).toEqual(['phrasal verbs']);
  expect(m.totalMinutes).toBe(20);
  expect(m.activeDays).toBe(1);
 });
 it('counts active days and timer blocks across the whole history',()=>expect(activityMetrics(base)).toMatchObject({activeDays:3,blocks:5,focusBlocks:2}));
 it('shows time as hours and minutes',()=>{expect(formatDuration(372)).toBe('6 h 12 min');expect(formatDuration(45)).toBe('45 min');expect(formatDuration(120)).toBe('2 h');});
});

describe('calendar agenda linked to study sessions',()=>{
 const plan: Progress={scriptUrl:'',
  sesionesManana:[{id:'m1',fecha:'2026-12-19',dia:'Sábado',actividad:'',minutos:60,completado:false,tareas:[{id:'a',titulo:'Listening',minutos:30,completado:true},{id:'b',titulo:'Writing',minutos:45,completado:false}]}],
  sesionesTarde:[{id:'t1',fecha:'2026-12-19',dia:'Sábado',actividad:'Gramática B2',minutos:60,completado:true},{id:'t2',fecha:'2026-12-17',dia:'Jueves',actividad:'',minutos:60,completado:false}],
  eventos:[{date:'2026-12-19',title:'Pilates 12-13',category:'Bienestar'},{date:'2026-12-19',title:'12:00-14:00 Estudio Mañana (actividad editable)',category:'Estudio Mañana'},{date:'2026-12-20',title:'12:00-14:00 Estudio Mañana (actividad editable)',category:'Estudio Mañana'}]};
 const day=(date:string)=>agendaItems(plan).filter(i=>i.date===date);
 it('shows the panel sessions of a day before its agenda events, morning first',()=>expect(day('2026-12-19').map(i=>i.kind==='sesion'?i.rutina:i.event.title)).toEqual(['manana','tarde','Pilates 12-13']));
 it('describes each session with its activities, progress and planned time',()=>expect(day('2026-12-19')[0]).toMatchObject({label:'Listening · Writing',done:1,total:2,minutes:75,completed:false}));
 it('marks a session as done when all its activities are done',()=>expect(day('2026-12-19')[1]).toMatchObject({label:'Gramática B2',completed:true}));
 it('names a session without activities after its routine',()=>expect(day('2026-12-17')[0]).toMatchObject({label:'Estudio de tarde'}));
 it('keeps the generic morning placeholder only on days without a real morning session',()=>expect(day('2026-12-20').map(i=>i.kind)).toEqual(['evento']));
 it('lists what comes from a given day onwards in date order',()=>expect(agendaItems(plan,'2026-12-18').map(i=>i.date)).toEqual(['2026-12-19','2026-12-19','2026-12-19','2026-12-20']));
});
