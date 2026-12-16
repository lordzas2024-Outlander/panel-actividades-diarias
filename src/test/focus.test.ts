import { describe,expect,it } from 'vitest';
import { finishFocus,focusElapsed,focusMinutes,initialProgress,progressSchema,type FocusSession } from '@/lib/study';
const focus:FocusSession={id:'focus-1',actividad:'Listening',rutina:'manana',fecha:'2026-12-16',durationMs:1500000,elapsedMs:0,startedAt:1000};
describe('Focus timer rules',()=>{
 it('counts wall-clock elapsed time, including a background tab',()=>expect(focusElapsed(focus,61000)).toBe(60000));
 it('never counts paused time',()=>expect(focusElapsed({...focus,elapsedMs:30000,startedAt:null},900000)).toBe(30000));
 it('caps time at the selected duration',()=>expect(focusElapsed(focus,2000000)).toBe(1500000));
 it('records actual time instead of rounding a short session to a full minute',()=>expect(finishFocus(initialProgress,focus,11000).focusLogs?.[0]?.segundos).toBe(10));
 it('saves each completion once, clears active focus and preserves existing activities',()=>{const saved=finishFocus({...initialProgress,activeFocus:focus},focus,61000);const repeated=finishFocus(saved,focus,61000);expect(repeated.focusLogs).toHaveLength(1);expect(repeated.activeFocus).toBeNull();expect(repeated.sesionesManana).toEqual(initialProgress.sesionesManana);});
 it('does not invent study time for a session ended immediately',()=>expect(finishFocus(initialProgress,focus,1000).focusLogs).toEqual([]));
 it('adds independent focus sessions for the same activity',()=>{const first=finishFocus(initialProgress,focus,61000);const second=finishFocus(first,{...focus,id:'focus-2'},121000);expect(focusMinutes(second,'manana')).toBe(3);expect(focusMinutes(second,'tarde')).toBe(0);});
 it('accepts old saved progress without timer fields',()=>expect(progressSchema.parse(initialProgress).activeFocus).toBeUndefined());
});