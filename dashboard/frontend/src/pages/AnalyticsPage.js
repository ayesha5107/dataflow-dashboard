import { FiCpu, FiRefreshCw } from 'react-icons/fi';
import { useApi }         from '../hooks/useApi';
import { analyticsApi, financeApi, healthApi } from '../services/api';
import { useDashboard }   from '../context/DashboardContext';
import LoadingSpinner     from '../components/common/LoadingSpinner';
import PlotlyChart        from '../components/charts/PlotlyChart';

export default function AnalyticsPage() {
  const { dateRange } = useDashboard();
  const { data: jobs }     = useApi(() => analyticsApi.jobs(),                   []);
  const { data: corr }     = useApi(() => analyticsApi.combined(),               []);
  const { data: portfolio} = useApi(() => financeApi.portfolio(365),             []);
  const { data: activity } = useApi(() => healthApi.activity(dateRange),          [dateRange]);
  const { data: cats }     = useApi(() => financeApi.categories(dateRange),       [dateRange]);

  return (
    <div style={{ padding:'24px 28px', display:'flex', flexDirection:'column', gap:20 }}>

      {/* Scheduler jobs */}
      <div className="card" style={{ padding:20 }}>
        <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:14 }}>
          <FiCpu size={16} style={{ color:'#8b5cf6' }}/>
          <p style={{ fontWeight:700, fontSize:14 }}>Scheduled Jobs (APScheduler)</p>
          <span className="badge badge-green" style={{ marginLeft:'auto' }}>Running</span>
        </div>
        {jobs ? (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:12 }}>
            {jobs.map(j => (
              <div key={j.id} style={{ padding:'12px 14px', background:'#111827', borderRadius:10, border:'1px solid #374151' }}>
                <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                  <FiRefreshCw size={13} style={{ color:'#8b5cf6' }}/>
                  <span style={{ fontWeight:600, fontSize:13 }}>{j.name}</span>
                </div>
                <p style={{ fontSize:11, color:'#6b7280', marginTop:5 }}>Next: {j.next_run?.replace('T',' ').slice(0,19) || 'N/A'}</p>
                <p style={{ fontSize:10, color:'#4b5563', marginTop:2 }}>ID: {j.id}</p>
              </div>
            ))}
          </div>
        ) : <LoadingSpinner/>}
      </div>

      {/* 1-year portfolio */}
      <div className="card" style={{ padding:20 }}>
        <p style={{ fontWeight:700, fontSize:14, marginBottom:16 }}>1-Year Portfolio Performance</p>
        {portfolio ? (
          <PlotlyChart
            style={{ minHeight:260 }}
            data={[
              { x:portfolio.map(d=>d.date), y:portfolio.map(d=>d.total_value), type:'scatter', fill:'tozeroy', name:'Value', line:{color:'#8b5cf6',width:2.5}, fillcolor:'rgba(139,92,246,.08)' },
              { x:portfolio.map(d=>d.date), y:portfolio.map(d=>d.total_gain),  type:'scatter', name:'Gain/Loss', line:{color:'#10b981',width:1.5}, yaxis:'y2', visible:'legendonly' },
            ]}
            layout={{
              yaxis:  { title:'Portfolio Value ($)' },
              yaxis2: { title:'Gain/Loss ($)', overlaying:'y', side:'right' },
              legend: { x:0, y:1.1, orientation:'h' },
            }}
          />
        ) : <LoadingSpinner/>}
      </div>

      {/* Activity heatmap */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
        <div className="card" style={{ padding:20 }}>
          <p style={{ fontWeight:700, fontSize:14, marginBottom:16 }}>Steps Distribution (Histogram)</p>
          {activity ? (
            <PlotlyChart
              style={{ minHeight:220 }}
              data={[{
                x: activity.map(d=>d.steps),
                type:'histogram', nbinsx:20,
                marker:{ color:'#3b82f6', opacity:0.85 },
                name:'Days',
              }]}
              layout={{ xaxis:{title:'Steps'}, yaxis:{title:'Days'} }}
            />
          ) : <LoadingSpinner/>}
        </div>
        <div className="card" style={{ padding:20 }}>
          <p style={{ fontWeight:700, fontSize:14, marginBottom:16 }}>Expense Category Treemap</p>
          {cats ? (
            <PlotlyChart
              style={{ minHeight:220 }}
              data={[{
                type:'treemap',
                labels: cats.map(c=>c.category),
                parents: cats.map(()=>''),
                values:  cats.map(c=>c.total),
                textinfo:'label+percent root',
                marker:{ colorscale:'Blues' },
                hovertemplate:'%{label}<br>$%{value:,.0f} (%{percentRoot:.1%})<extra></extra>',
              }]}
              layout={{ margin:{t:10,r:10,b:10,l:10} }}
            />
          ) : <LoadingSpinner/>}
        </div>
      </div>
    </div>
  );
}