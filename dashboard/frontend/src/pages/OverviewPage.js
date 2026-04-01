import { FiDollarSign, FiTrendingUp, FiHeart, FiMoon, FiActivity, FiZap } from 'react-icons/fi';
import { useDashboard } from '../context/DashboardContext';
import KPICard           from '../components/common/KPICard';
import LoadingSpinner    from '../components/common/LoadingSpinner';
import PlotlyChart       from '../components/charts/PlotlyChart';
import SparkLine         from '../components/charts/SparkLine';
import GaugeChart        from '../components/charts/GaugeChart';
import { useApi }        from '../hooks/useApi';
import { financeApi, healthApi } from '../services/api';

export default function OverviewPage() {
  const { overview, loading, dateRange } = useDashboard();
  const { data: cashflow  } = useApi(() => financeApi.cashflow(30),   []);
  const { data: activity  } = useApi(() => healthApi.activity(14),    []);
  const { data: goals     } = useApi(() => healthApi.goals(),          []);
  const { data: portfolio } = useApi(() => financeApi.portfolio(30),   []);

  if (loading) return <LoadingSpinner size={40} color="#3b82f6"/>;

  const fin = overview?.finance || {};
  const hlt = overview?.health  || {};
  const bgt = overview?.budget  || [];
  const gl  = overview?.goals   || [];

  const kpis = [
    { label:'Net Savings',     value:`$${(fin.savings||0).toLocaleString()}`,  icon:FiDollarSign, accent:'green',  sub:`${fin.savings_rate||0}% of income` },
    { label:'Monthly Expenses',value:`$${(fin.expenses||0).toLocaleString()}`, icon:FiTrendingUp, accent:'orange', change:fin.expense_change },
    { label:'Avg Heart Rate',  value:`${hlt.avg_heart_rate||0} bpm`,          icon:FiHeart,      accent:'red'    },
    { label:'Sleep Score',     value:`${hlt.avg_sleep_score||0}/100`,         icon:FiMoon,       accent:'purple' },
    { label:'Avg Steps',       value:(hlt.avg_steps||0).toLocaleString(),      icon:FiActivity,   accent:'cyan'   },
    { label:'Active Min/Day',  value:`${hlt.avg_active_mins||0} min`,         icon:FiZap,        accent:'blue'   },
  ];

  return (
    <div style={{ padding:'24px 28px', display:'flex', flexDirection:'column', gap:20 }}>
      {/* KPI row */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:14 }}>
        {kpis.map(k => <KPICard key={k.label} {...k}/>)}
      </div>

      {/* Charts row */}
      <div style={{ display:'grid', gridTemplateColumns:'1.8fr 1fr', gap:16 }}>
        <div className="card" style={{ padding:20 }}>
          <p style={{ fontWeight:700, fontSize:14, marginBottom:16 }}>30-Day Cash Flow</p>
          {cashflow ? (
            <PlotlyChart
              style={{ minHeight:230 }}
              data={[
                { x:cashflow.map(d=>d.date), y:cashflow.map(d=>d.income),  type:'scatter', fill:'tozeroy', name:'Income',  line:{color:'#10b981',width:2}, fillcolor:'rgba(16,185,129,.1)' },
                { x:cashflow.map(d=>d.date), y:cashflow.map(d=>d.expense), type:'scatter', fill:'tozeroy', name:'Expense', line:{color:'#ef4444',width:2}, fillcolor:'rgba(239,68,68,.1)' },
              ]}
              layout={{ legend:{x:0,y:1.1,orientation:'h'} }}
            />
          ) : <LoadingSpinner/>}
        </div>

        {/* Gauge column */}
        <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <div className="card" style={{ padding:20, display:'flex', gap:20, alignItems:'center' }}>
            <GaugeChart value={fin.savings_rate||0} max={100} color="#10b981" label="Savings" size={110}/>
            <div>
              <p style={{ fontWeight:700, fontSize:13 }}>Savings Rate</p>
              <p style={{ fontSize:24, fontWeight:800, color:'#10b981' }}>{fin.savings_rate||0}%</p>
              <p style={{ fontSize:11, color:'#6b7280' }}>Target: 20%</p>
            </div>
          </div>
          <div className="card" style={{ padding:20, display:'flex', gap:20, alignItems:'center' }}>
            <GaugeChart value={hlt.avg_sleep_score||0} max={100} color="#8b5cf6" label="Sleep" size={110}/>
            <div>
              <p style={{ fontWeight:700, fontSize:13 }}>Sleep Quality</p>
              <p style={{ fontSize:24, fontWeight:800, color:'#8b5cf6' }}>{hlt.avg_sleep_score||0}</p>
              <p style={{ fontSize:11, color:'#6b7280' }}>{hlt.avg_sleep_hrs||0}h average</p>
            </div>
          </div>
        </div>
      </div>

      {/* Steps sparklines + Budget */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1.4fr', gap:16 }}>
        <div className="card" style={{ padding:20 }}>
          <p style={{ fontWeight:700, fontSize:14, marginBottom:16 }}>Portfolio (30D)</p>
          {portfolio ? (
            <PlotlyChart
              style={{ minHeight:180 }}
              data={[{
                x: portfolio.map(d=>d.date), y: portfolio.map(d=>d.total_value),
                type:'scatter', fill:'tozeroy', line:{color:'#8b5cf6',width:2},
                fillcolor:'rgba(139,92,246,.1)',
              }]}
            />
          ) : <LoadingSpinner/>}
        </div>

        <div className="card" style={{ padding:20 }}>
          <p style={{ fontWeight:700, fontSize:14, marginBottom:16 }}>Budget Overview</p>
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            {bgt.map(b => (
              <div key={b.category}>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, marginBottom:4 }}>
                  <span style={{ fontWeight:600 }}>{b.category}</span>
                  <span style={{ color: b.over_budget ? '#ef4444' : '#9ca3af' }}>{b.pct_used}%</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{
                    width:`${Math.min(100,b.pct_used)}%`,
                    background: b.over_budget ? '#ef4444' : b.pct_used > 80 ? '#f97316' : '#10b981',
                  }}/>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}