import { FiBell, FiCalendar } from 'react-icons/fi';
import { useDashboard } from '../../context/DashboardContext';

const PAGE_TITLES = {
  overview: 'Overview Dashboard',
  finance:  'Finance Tracker',
  health:   'Health Monitor',
  analytics:'Analytics & Insights',
};

export default function Header() {
  const { activeTab, dateRange, setDateRange } = useDashboard();
  const now = new Date().toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric', year:'numeric' });

  return (
    <header style={{
      padding:'16px 28px',
      background:'rgba(17,24,39,.9)',
      backdropFilter:'blur(12px)',
      borderBottom:'1px solid #1f2937',
      display:'flex', alignItems:'center', gap:16,
      position:'sticky', top:0, zIndex:50,
    }}>
      <div style={{ flex:1 }}>
        <h1 style={{ fontSize:20, fontWeight:800, color:'#f9fafb', letterSpacing:'-.02em' }}>
          {PAGE_TITLES[activeTab] || 'Dashboard'}
        </h1>
        <p style={{ fontSize:12, color:'#6b7280', marginTop:2 }}>{now}</p>
      </div>

      {/* Date range selector */}
      <div style={{ display:'flex', gap:4, background:'#1f2937', padding:4, borderRadius:9, border:'1px solid #374151' }}>
        {[7, 30, 90, 365].map(d => (
          <button key={d} onClick={() => setDateRange(d)}
            style={{
              padding:'5px 12px', borderRadius:7, border:'none', cursor:'pointer',
              fontSize:12, fontWeight:600,
              background: dateRange===d ? '#374151' : 'transparent',
              color: dateRange===d ? '#f9fafb' : '#9ca3af',
              transition:'all .15s',
            }}>
            {d === 365 ? '1Y' : d === 90 ? '90D' : d === 30 ? '30D' : '7D'}
          </button>
        ))}
      </div>

      <button style={{ width:36, height:36, borderRadius:9, background:'#1f2937', border:'1px solid #374151', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'#9ca3af' }}>
        <FiBell size={15}/>
      </button>
    </header>
  );
}