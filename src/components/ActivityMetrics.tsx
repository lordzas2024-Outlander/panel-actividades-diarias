import { ChartNoAxesCombined, Clock3, CircleCheck, CalendarDays, Sparkles, Timer } from 'lucide-react';
import { activityMetrics, formatDuration, type Progress } from '@/lib/study';

type Props={progress:Progress; period:string|undefined; disabled:boolean; onPeriodChange:(period:string)=>void};
const monthName=(month:string)=>new Date(`${month}-01T12:00:00`).toLocaleDateString('es-ES',{month:'long',year:'numeric'}).replace(/^./,c=>c.toUpperCase());
export function ActivityMetrics({progress,period,disabled,onPeriodChange}:Props) {
 const metrics=activityMetrics(progress,period);
 const top=metrics.activities[0];
 const periodLabel=metrics.selected?monthName(metrics.selected).toLowerCase():'todo tu historial';
 return <section className="metrics-card" aria-labelledby="metrics-title">
  <div className="metrics-head"><span className="metrics-icon"><ChartNoAxesCombined size={20}/></span><div><h2 id="metrics-title">Tu tiempo por actividad</h2><p>Suma lo que mides con el cronómetro y las actividades que marcas como hechas.</p></div>
   <label className="metrics-period">Período<select aria-label="Período de las métricas" disabled={disabled} value={metrics.selected??'todo'} onChange={e=>onPeriodChange(e.target.value)}><option value="todo">Todo el historial</option>{metrics.months.map(m=><option key={m} value={m}>{monthName(m)}</option>)}</select></label>
  </div>
  {top?<>
   <div className="metrics-kpis">
    <article><span className="metrics-kpi-icon green"><Clock3 size={16}/></span><small>Tiempo estudiado</small><strong>{formatDuration(metrics.totalMinutes)}</strong><em>{(metrics.totalMinutes/60).toFixed(1)} horas</em></article>
    <article><span className="metrics-kpi-icon sun"><CircleCheck size={16}/></span><small>Actividades hechas</small><strong>{metrics.blocks}</strong><em>{metrics.focusBlocks} con cronómetro</em></article>
    <article><span className="metrics-kpi-icon moon"><CalendarDays size={16}/></span><small>Días activos</small><strong>{metrics.activeDays}</strong><em>con algo de estudio</em></article>
    <article><span className="metrics-kpi-icon green"><Sparkles size={16}/></span><small>Actividad principal</small><strong className="metrics-kpi-name">{top.name}</strong><em>{top.percent}% de tu tiempo</em></article>
   </div>
   <p className="metrics-highlight"><Sparkles size={16}/><span>Tu mayor foco en {periodLabel} ha sido <strong>{top.name}</strong>, con {formatDuration(top.minutes)}.</span></p>
   <ol className="metrics-list">{metrics.activities.map((a,i)=><li key={a.key} className={`metric-row tone-${i%5}`}>
    <div className="metric-row-top"><span className="metric-dot"/><strong>{a.name}</strong><b>{formatDuration(a.minutes)}</b><span className="metric-percent">{a.percent}%</span></div>
    <div className="metric-track" role="img" aria-label={`${a.name}: ${a.percent}% del tiempo`}><i style={{width:`${Math.max(a.percent,2)}%`}}/></div>
    <p>{a.blocks} {a.blocks===1?'actividad':'actividades'}{a.focusMinutes>0&&<> · <Timer size={11}/> {formatDuration(a.focusMinutes)} con cronómetro</>}{a.taskMinutes>0&&<> · {formatDuration(a.taskMinutes)} en el panel</>}</p>
   </li>)}</ol>
  </>:<div className="metrics-empty"><Timer size={26}/><h3>Aún no hay tiempo registrado</h3><p>Inicia el cronómetro o marca una actividad como hecha y aquí verás cuánto dedicas a cada una.</p></div>}
 </section>;
}
