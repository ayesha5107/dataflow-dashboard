import { FiHeart, FiWind, FiMoon, FiZap, FiTarget, FiActivity } from 'react-icons/fi';
import { useApi }       from '../hooks/useApi';
import { healthApi }    from '../services/api';
import { useDashboard } from '../context/DashboardContext';
import KPICard          from '../components/common/KPICard';
import LoadingSpinner   from '../components/common/LoadingSpinner';
import PlotlyChart      from '../components/charts/PlotlyChart';
import GaugeChart       from '../components/charts/GaugeChart';

export default function HealthPage() {
  const { dateRange } = useDashboard();

  const { data: overview }   = useApi(() => healthApi.overview(dateRange),    [dateRange]);
  const { data: heartRate }  = useApi(() => healthApi.vitals('heart_rate', dateRange), [dateRange]);
  const { data: spo2 }       = useApi(() => healthApi.vitals('spo2', dateRange),       [dateRange]);
  const { data: activity }   = useApi(() => healthApi.activity(dateRange),    [dateRange]);
  const { data: sleepData }  = useApi(() => healthApi.sleep(dateRange),       [dateRange]);
  const { data: nutrition }  = useApi(() => healthApi.nutrition(7),           []);
  const { data: goals }      = useApi(() => healthApi.goals(),                []);

  const kpis = [
    { label:'Avg Heart Rate',  value: overview?.avg_heart_rate  || 0, suffix:' bpm', icon:FiHeart,    accent:'red'    },
    { label:'Blood Oxygen',    value: overview?.avg_spo2        || 0, suffix:'%',    icon:FiWind,     accent:'cyan'   },
    { label:'Avg Steps/Day',   value: overview?.avg_steps       || 0,               icon:FiActivity, accent:'green'  },
    { label:'Sleep Score',     value: overview?.avg_sleep_score || 0, suffix:'/100', icon:FiMoon,     accent:'purple' },
    { label:'Active Mins/Day', value: overview?.avg_active_mins || 0, suffix:' min', icon:FiZap,      accent:'orange' },
    { label:'Avg Sleep',       value: overview?.avg_sleep_hrs   || 0, suffix:'h',    icon:FiMoon,     accent:'blue'   },
  ];

  const sleep = sleepData;
  const trend = sleep?.trend || [];

  return (
    <div style={{ padding:'24px 28px', display:'flex', flexDirection:'column', gap:20 }}>
      {/* KPIs */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:14 }}>
        {kpis.map(k => <KPICard key={k.label} {...k}/>)}
      </div>

      {/* Goals + Gauges */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1.8fr', gap:16 }}>
        <div className="card" style={{ padding:20 }}>
          <p style={{ fontWeight:700, fontSize:14, marginBottom:16, display:'flex', alignItems:'center', gap:7 }}>
            <FiTarget size={15} style={{ color:'#10b981' }}/> Health Goals (7-day avg)
          </p>
          {goals ? (
            <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
              {goals.map(g => (
                <div key={g.metric}>
                  <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, marginBottom:5 }}>
                    <span style={{ fontWeight:600, color:'#f9fafb', textTransform:'capitalize' }}>{g.metric.replace('_',' ')}</span>
                    <span style={{ color: g.achieved ? '#10b981' : '#9ca3af' }}>
                      {g.actual} / {g.target} {g.unit?.split('/')[0]}
                    </span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{
                      width:`${g.pct}%`,
                      background: g.achieved ? '#10b981' : g.pct > 60 ? '#f97316' : '#3b82f6',
                    }}/>
                  </div>
                  <div style={{ display:'flex', justifyContent:'space-between', fontSize:10, color:'#6b7280', marginTop:3 }}>
                    <span>{g.pct}%</span>
                    {g.achieved && <span style={{ color:'#6ee7b7', fontWeight:700 }}>✓ Achieved</span>}
                  </div>
                </div>
              ))}
            </div>
          ) : <LoadingSpinner/>}
        </div>

        {/* Vitals timeseries */}
        <div className="card" style={{ padding:20 }}>
          <p style={{ fontWeight:700, fontSize:14, marginBottom:16 }}>Heart Rate & SpO₂ ({dateRange}D)</p>
          {heartRate && spo2 ? (
            <PlotlyChart
              style={{ minHeight:260 }}
              data={[
                { x: heartRate.map(d=>d.datetime), y: heartRate.map(d=>d.value), name:'Heart Rate (bpm)', mode:'lines', line:{ color:'#ef4444', width:1.5 }, yaxis:'y' },
                { x: spo2.map(d=>d.datetime),      y: spo2.map(d=>d.value),      name:'SpO₂ (%)',         mode:'lines', line:{ color:'#06b6d4', width:1.5 }, yaxis:'y2' },
              ]}
              layout={{
                yaxis:  { title:'bpm',  range:[45,100] },
                yaxis2: { title:'%', overlaying:'y', side:'right', range:[90,100] },
                legend: { x:0, y:1.1, orientation:'h' },
              }}
            />
          ) : <LoadingSpinner/>}
        </div>
      </div>

      {/* Activity + Sleep */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
        <div className="card" style={{ padding:20 }}>
          <p style={{ fontWeight:700, fontSize:14, marginBottom:16 }}>Daily Steps & Active Minutes</p>
          {activity ? (
            <PlotlyChart
              style={{ minHeight:230 }}
              data={[
                { x: activity.map(d=>d.date), y: activity.map(d=>d.steps),       type:'bar', name:'Steps',       marker:{ color:'#3b82f6', opacity:0.8 } },
                { x: activity.map(d=>d.date), y: activity.map(d=>d.active_mins), type:'scatter', name:'Active min', line:{ color:'#f97316', width:2 }, yaxis:'y2' },
              ]}
              layout={{
                barmode:'overlay',
                yaxis:  { title:'Steps' },
                yaxis2: { title:'Active min', overlaying:'y', side:'right' },
                legend: { x:0, y:1.1, orientation:'h' },
              }}
            />
          ) : <LoadingSpinner/>}
        </div>

        <div className="card" style={{ padding:20 }}>
          <p style={{ fontWeight:700, fontSize:14, marginBottom:16 }}>Sleep Analysis</p>
          {trend.length ? (
            <PlotlyChart
              style={{ minHeight:230 }}
              data={[
                { x: trend.map(d=>d.date), y: trend.map(d=>d.deep),  type:'bar', name:'Deep',  marker:{ color:'#4338ca' }, stackgroup:'sleep' },
                { x: trend.map(d=>d.date), y: trend.map(d=>d.rem),   type:'bar', name:'REM',   marker:{ color:'#7c3aed' }, stackgroup:'sleep' },
                { x: trend.map(d=>d.date), y: trend.map(d=>d.light), type:'bar', name:'Light', marker:{ color:'#a78bfa' }, stackgroup:'sleep' },
                { x: trend.map(d=>d.date), y: trend.map(d=>d.score), type:'scatter', name:'Score', line:{ color:'#fbbf24', width:2 }, yaxis:'y2' },
              ]}
              layout={{
                barmode:'stack',
                yaxis:  { title:'Hours' },
                yaxis2: { title:'Score', overlaying:'y', side:'right', range:[0,100] },
                legend: { x:0, y:1.1, orientation:'h' },
              }}
            />
          ) : <LoadingSpinner/>}
        </div>
      </div>

      {/* Nutrition */}
      <div className="card" style={{ padding:20 }}>
        <p style={{ fontWeight:700, fontSize:14, marginBottom:16 }}>Nutrition — Last 7 Days</p>
        {nutrition ? (
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
            <PlotlyChart
              style={{ minHeight:200 }}
              data={[{
                x: nutrition.daily?.map(d=>d.date) || [],
                y: nutrition.daily?.map(d=>d.calories) || [],
                type:'bar', name:'Calories',
                marker:{ color:'#f97316', opacity:0.85 },
              }]}
              layout={{ yaxis:{ title:'kcal' }, margin:{ t:10, r:10, b:40, l:50 } }}
            />
            <PlotlyChart
              style={{ minHeight:200 }}
              data={[
                { x: nutrition.daily?.map(d=>d.date)||[], y: nutrition.daily?.map(d=>d.protein_g)||[], type:'scatter', name:'Protein', line:{color:'#10b981',width:2} },
                { x: nutrition.daily?.map(d=>d.date)||[], y: nutrition.daily?.map(d=>d.carbs_g)||[], type:'scatter', name:'Carbs', line:{color:'#3b82f6',width:2} },
                { x: nutrition.daily?.map(d=>d.date)||[], y: nutrition.daily?.map(d=>d.fat_g)||[], type:'scatter', name:'Fat', line:{color:'#ef4444',width:2} },
              ]}
              layout={{ yaxis:{ title:'grams' }, legend:{ x:0, y:1.1, orientation:'h' }, margin:{ t:10, r:10, b:40, l:50 } }}
            />
          </div>
        ) : <LoadingSpinner/>}
      </div>
    </div>
  );
}