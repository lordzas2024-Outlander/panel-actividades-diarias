import { useEffect, useRef, useState } from 'react';
import { Clock3, Play, Pause, Check } from 'lucide-react';
import { dateKey, focusElapsed, getSessionTasks, type FocusSession, type Progress } from '@/lib/study';

type Props={progress:Progress; rutina:'manana'|'tarde'; disabled:boolean; saving:boolean; onChange:(focus:FocusSession|null)=>Promise<void>; onFinish:(focus:FocusSession,now:number)=>Promise<void>; onRetry:()=>Promise<void>};
export function FocusTimer({progress,rutina,disabled,saving,onChange,onFinish,onRetry}:Props) {
 const focus=progress.activeFocus;
 const [actividad,setActividad]=useState('');
 const [minutes,setMinutes]=useState(25);
 const [destination,setDestination]=useState(rutina);
 const [now,setNow]=useState(0);
 const [message,setMessage]=useState('');
 const [error,setError]=useState(false);
 const finishing=useRef<string|null>(null);
 const pendingFinish=useRef<{focus:FocusSession;time:number}|null>(null);
 const activityInput=useRef<HTMLInputElement>(null);
 const elapsed=focus?focusElapsed(focus,now):0;
 const remaining=Math.ceil(((focus?.durationMs??minutes*60000)-elapsed)/1000);
 const clock=`${String(Math.floor(remaining/60)).padStart(2,'0')}:${String(remaining%60).padStart(2,'0')}`;
 useEffect(()=>{setDestination(rutina);},[rutina]);
 useEffect(()=>{setNow(Date.now());const tick=setInterval(()=>setNow(Date.now()),250);return()=>clearInterval(tick);},[]);
 useEffect(()=>{if(!focus)return;const title=document.title;document.title=`(${clock}) ${focus.actividad} · Foco`;const warn=(e:BeforeUnloadEvent)=>{if(saving){e.preventDefault();}};window.addEventListener('beforeunload',warn);return()=>{document.title=title;window.removeEventListener('beforeunload',warn);};},[focus,clock,saving]);
 async function finish(current:FocusSession,time:number) {
  if(finishing.current===current.id)return;
  finishing.current=current.id;pendingFinish.current={focus:current,time};setError(false);
  const studied=focusElapsed(current,time)/60000;
  try {await onFinish(current,time);pendingFinish.current=null;setMessage(studied>0?`¡Excelente sesión! ${studied.toFixed(1)} min de ${current.actividad} guardados en Lovable Cloud.`:'Sesión finalizada sin tiempo estudiado.');}
  catch {setError(true);setMessage(`Guardado pendiente: ${studied.toFixed(1)} min de ${current.actividad}. No cierres ni recargues esta página. Pulsa Reintentar guardado.`);}
 }
 async function retry() {
  const pending=pendingFinish.current;
  try {
   if(pending)await onFinish(pending.focus,pending.time);else await onRetry();
   pendingFinish.current=null;setError(false);setMessage('Tu tiempo se ha guardado en Lovable Cloud.');
  } catch {setError(true);setMessage('El guardado sigue pendiente. Comprueba tu conexión y vuelve a intentarlo sin cerrar ni recargar esta página.');}
 }
 useEffect(()=>{if(!error)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[error]);
 useEffect(()=>{if(focus&&focus.startedAt!==null&&elapsed>=focus.durationMs&&!saving)void finish(focus,Date.now());},[focus,elapsed,saving]);
 async function change(next:FocusSession|null) {setMessage('');setError(false);try{await onChange(next);}catch{setError(true);setMessage('No se pudo guardar el contador. Pulsa Reintentar guardado antes de salir.');}}
 function start() {if(!actividad.trim()){activityInput.current?.focus();return;}finishing.current=null;const time=Date.now();setNow(time);void change({id:crypto.randomUUID(),actividad:actividad.trim(),rutina:destination,fecha:dateKey(new Date(time)),durationMs:minutes*60000,elapsedMs:0,startedAt:time});}
 const options=Array.from(new Set(['Listening','Writing','Gramática B2','Lectura','Vocabulario',...progress.sesionesManana.flatMap(s=>getSessionTasks(s).map(t=>t.titulo)),...progress.sesionesTarde.flatMap(s=>getSessionTasks(s).map(t=>t.titulo)),...(progress.focusLogs??[]).map(s=>s.actividad)])).filter(Boolean);
 return <section className="focus-timer-card" aria-labelledby="focus-title">
  <div className="focus-timer-heading"><span className="stat-icon green"><Clock3 size={22}/></span><div><h2 id="focus-title">Tu momento de foco</h2><p>{focus?'Tu contador se recupera al volver al panel.':'Elige una actividad. Nosotros contamos el tiempo.'}</p></div><span className="focus-badge">GUARDADO AUTOMÁTICO</span></div>
  <div className="focus-timer-layout"><div className="focus-clock" role="timer" aria-label="Tiempo restante" style={{background:`conic-gradient(var(--primary) ${focus?elapsed/focus.durationMs*100:0}%,var(--secondary) 0)`}}><div><strong>{clock}</strong><span>{focus?(focus.startedAt===null?'En pausa':'Enfoque en marcha'):'Minutos para ti'}</span></div></div>
  <div className="focus-settings">{focus?<><h3>{focus.actividad}</h3><p>{focus.rutina==='manana'?'Rutina de mañana':'Rutina de tarde'} · {focus.fecha}</p><p>Se registra solo el tiempo estudiado, sin contar las pausas.</p></>:<><label>Actividad de foco<input ref={activityInput} list="focus-activities" maxLength={500} value={actividad} placeholder="Listening, Writing o una actividad nueva" onChange={e=>setActividad(e.target.value)} disabled={disabled||saving}/></label><datalist id="focus-activities">{options.map(option=><option key={option} value={option}/>)}</datalist><div className="focus-presets" aria-label="Duraciones de foco">{[15,25,30,45,60].map(value=><button key={value} className={minutes===value?'selected':''} onClick={()=>setMinutes(value)} disabled={disabled||saving}>{value} min{value===25?' · Pomodoro':''}</button>)}</div><div className="focus-inputs"><label>Minutos personalizados<input type="number" min={1} max={120} value={minutes} disabled={disabled||saving} onChange={e=>setMinutes(Math.max(1,Math.min(120,Number(e.target.value)||1)))}/></label><label>Rutina de foco<select value={destination} disabled={disabled||saving} onChange={e=>setDestination(e.target.value==='tarde'?'tarde':'manana')}><option value="manana">Mañana</option><option value="tarde">Tarde</option></select></label></div></>}
  <div className="focus-controls">{!focus?<button className="button primary" onClick={start} disabled={disabled||saving||error}><Play size={16}/> Iniciar sesión de foco</button>:<><button className="button outline" disabled={disabled||saving||error} onClick={()=>{const time=Date.now();void change({...focus,elapsedMs:focusElapsed(focus,time),startedAt:focus.startedAt===null?time:null});}}>{focus.startedAt===null?<Play size={16}/>:<Pause size={16}/>} {focus.startedAt===null?'Reanudar':'Pausar'}</button><button className="button primary" disabled={disabled||saving||error} onClick={()=>void finish(focus,Date.now())}><Check size={16}/> Finalizar y guardar</button></>}{saving&&<span>Guardando…</span>}</div>
  <p className="focus-feedback" role="status">{message}{error&&<button className="button outline" disabled={disabled||saving} onClick={()=>void retry()}>Reintentar guardado</button>}</p></div></div>
 </section>;
}