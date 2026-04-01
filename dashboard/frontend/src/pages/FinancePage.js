import { useState } from 'react';
import { FiDollarSign, FiTrendingUp, FiTrendingDown, FiPieChart, FiList } from 'react-icons/fi';
import { useApi }      from '../hooks/useApi';
import { financeApi }  from '../services/api';
import { useDashboard } from '../context/DashboardContext';
import KPICard          from '../components/common/KPICard';
import LoadingSpinner   from '../components/common/LoadingSpinner';
import PlotlyChart      from '../components/charts/PlotlyChart';
import SparkLine        from '../components/charts/SparkLine';

const CAT_COLORS = ['#3b82f6','#10b981','#f97316','#8b5cf6','#06b6d4','#f59e0b','#ef4444','#ec4899'];

export default function FinancePage() {
  const { dateRange } = useDashboard();
  const [txTab, setTxTab] = useState('all');

  const { data: overview }  = useApi(() => financeApi.overview(dateRange),   [dateRange]);
  const { data: categories} = useApi(() => financeApi.categories(dateRange), [dateRange]);
  const { data: cashflow }  = useApi(() => financeApi.cashflow(dateRange),   [dateRange]);
  const { data: budget }    = useApi(() => financeApi.budget(),               []);
  const { data: portfolio } = useApi(() => financeApi.portfolio(dateRange),   [dateRange]);
  const { data: holdings }  = useApi(() => financeApi.holdings(),             []);
  const { data: txData }    = useApi(() => financeApi.transactions(1, dateRange), [dateRange]);

  const kpis = [
    { label:'Total Income',   value: overview?.income    || 0, prefix:'$', icon:FiTrendingUp,   accent:'green',  change:5.2  },
    { label:'Total Expenses', value: overview?.expenses  || 0, prefix:'$', icon:FiTrendingDown, accent:'red',    change:overview?.expense_change },
    { label:'Net Savings',    value: overview?.savings   || 0, prefix:'$', icon:FiDollarSign,   accent:'blue',   sub:'this period' },
    { label:'Savings Rate',   value: overview?.savings_rate || 0, suffix:'%', icon:FiPieChart,  accent:'purple', sub:'of income' },
  ];

  return (
    <div style={{ padding:'24px 28px', display:'flex', flexDirection:'column', gap:20 }}>
      {/* KPIs */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:16 }}>
        {kpis.map(k => <KPICard key={k.label} {...k}/>)}
      </div>

      {/* Cash Flow + Donut */}
      <div style={{ display:'grid', gridTemplateColumns:'1.6fr 1fr', gap:16 }}>
        <div className="card" style={{ padding:20 }}>
          <p style={{ fontWeight:700, fontSize:14, marginBottom:16 }}>Cash Flow ({dateRange}D)</p>
          {cashflow ? (
            <PlotlyChart
              style={{ minHeight:240 }}
              data={[
                { x: cashflow.map(d=>d.date), y: cashflow.map(d=>d.income),  type:'scatter', fill:'tozeroy', name:'Income',  line:{ color:'#10b981', width:2 }, fillcolor:'rgba(16,185,129,.12)' },
                { x: cashflow.map(d=>d.date), y: cashflow.map(d=>d.expense), type:'scatter', fill:'tozeroy', name:'Expense', line:{ color:'#ef4444', width:2 }, fillcolor:'rgba(239,68,68,.12)' },
              ]}
              layout={{ legend:{ x:0, y:1.1, orientation:'h' } }}
            />
          ) : <LoadingSpinner/>}
        </div>
        <div className="card" style={{ padding:20 }}>
          <p style={{ fontWeight:700, fontSize:14, marginBottom:16 }}>Expense Breakdown</p>
          {categories ? (
            <PlotlyChart
              style={{ minHeight:240 }}
              data={[{
                values: categories.map(c=>c.total),
                labels: categories.map(c=>c.category),
                type:'pie', hole:0.55,
                marker:{ colors: CAT_COLORS },
                textinfo:'none',
                hovertemplate:'%{label}<br>$%{value:,.0f} (%{percent})<extra></extra>',
              }]}
              layout={{ showlegend:true, legend:{ font:{size:10} }, margin:{t:10,r:10,b:10,l:10} }}
            />
          ) : <LoadingSpinner/>}
        </div>
      </div>

      {/* Budget Tracker */}
      <div className="card" style={{ padding:20 }}>
        <p style={{ fontWeight:700, fontSize:14, marginBottom:16 }}>Budget vs Actual — This Month</p>
        {budget ? (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14 }}>
            {budget.map(b => (
              <div key={b.category} style={{ display:'flex', flexDirection:'column', gap:8 }}>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:12 }}>
                  <span style={{ fontWeight:600, color:'#f9fafb' }}>{b.category}</span>
                  <span style={{ color: b.over_budget ? '#ef4444' : '#6b7280' }}>
                    ${b.spent.toFixed(0)} / ${b.budget.toFixed(0)}
                  </span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{
                    width: `${Math.min(100, b.pct_used)}%`,
                    background: b.over_budget ? '#ef4444' : b.pct_used > 80 ? '#f97316' : '#10b981',
                  }}/>
                </div>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, color:'#6b7280' }}>
                  <span>{b.pct_used}%</span>
                  <span style={{ color: b.over_budget ? '#fca5a5' : '#6b7280' }}>
                    {b.over_budget ? `Over by $${(b.spent - b.budget).toFixed(0)}` : `$${b.remaining.toFixed(0)} left`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : <LoadingSpinner/>}
      </div>

      {/* Portfolio + Holdings */}
      <div style={{ display:'grid', gridTemplateColumns:'1.6fr 1fr', gap:16 }}>
        <div className="card" style={{ padding:20 }}>
          <p style={{ fontWeight:700, fontSize:14, marginBottom:16 }}>Portfolio Value ({dateRange}D)</p>
          {portfolio ? (
            <PlotlyChart
              style={{ minHeight:220 }}
              data={[{
                x: portfolio.map(d=>d.date),
                y: portfolio.map(d=>d.total_value),
                type:'scatter', fill:'tozeroy',
                line:{ color:'#8b5cf6', width:2.5 },
                fillcolor:'rgba(139,92,246,.1)',
                hovertemplate:'%{x}<br>$%{y:,.0f}<extra></extra>',
              }]}
            />
          ) : <LoadingSpinner/>}
        </div>
        <div className="card" style={{ padding:20 }}>
          <p style={{ fontWeight:700, fontSize:14, marginBottom:12 }}>Holdings</p>
          {holdings ? (
            <div style={{ display:'flex', flexDirection:'column', gap:10, overflowY:'auto', maxHeight:260 }}>
              {holdings.map(h => (
                <div key={h.ticker} style={{ display:'flex', alignItems:'center', gap:10 }}>
                  <div style={{ width:36, height:36, borderRadius:9, background:'rgba(139,92,246,.15)', border:'1px solid rgba(139,92,246,.25)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:800, color:'#c4b5fd', flexShrink:0 }}>{h.ticker.slice(0,3)}</div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:'flex', justifyContent:'space-between' }}>
                      <span style={{ fontWeight:600, fontSize:13 }}>{h.ticker}</span>
                      <span style={{ fontWeight:700, fontSize:13 }}>${h.value.toLocaleString()}</span>
                    </div>
                    <div style={{ display:'flex', justifyContent:'space-between', marginTop:2 }}>
                      <span style={{ fontSize:11, color:'#6b7280' }}>{h.allocation_pct}% · {h.asset_type}</span>
                      <span style={{ fontSize:11, color: h.change_pct >= 0 ? '#10b981' : '#ef4444', fontWeight:600 }}>
                        {h.change_pct >= 0 ? '+' : ''}{h.change_pct.toFixed(2)}%
                      </span>
                    </div>
                    <div className="progress-bar" style={{ marginTop:4 }}>
                      <div className="progress-fill" style={{ width:`${h.allocation_pct}%`, background:'#8b5cf6' }}/>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : <LoadingSpinner/>}
        </div>
      </div>

      {/* Transactions */}
      <div className="card" style={{ padding:20 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
          <p style={{ fontWeight:700, fontSize:14 }}>Recent Transactions</p>
          <div className="tab-bar">
            {['all','income','expense'].map(t => (
              <button key={t} className={`tab-item ${txTab===t?'active':''}`}
                onClick={() => setTxTab(t)}
                style={{ textTransform:'capitalize', padding:'5px 12px', fontSize:11 }}>
                {t}
              </button>
            ))}
          </div>
        </div>
        {txData ? (
          <table className="data-table">
            <thead><tr>
              <th>Date</th><th>Description</th><th>Category</th><th>Account</th><th>Amount</th>
            </tr></thead>
            <tbody>
              {txData.items.filter(tx => txTab==='all' || tx.type===txTab).slice(0,12).map(tx => (
                <tr key={tx.id}>
                  <td style={{ color:'#9ca3af', fontSize:12 }}>{tx.date}</td>
                  <td>{tx.description}</td>
                  <td><span className="badge badge-blue" style={{ fontSize:10 }}>{tx.category}</span></td>
                  <td style={{ color:'#9ca3af' }}>{tx.account}</td>
                  <td style={{ fontWeight:700, color: tx.type==='income' ? '#10b981' : '#ef4444', fontVariantNumeric:'tabular-nums' }}>
                    {tx.type==='income' ? '+' : '-'}${tx.amount.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <LoadingSpinner/>}
      </div>
    </div>
  );
}