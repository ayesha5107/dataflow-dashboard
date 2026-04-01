import { FiGrid, FiDollarSign, FiHeart, FiBarChart2, FiCpu, FiRefreshCw } from 'react-icons/fi';
import { useDashboard } from '../../context/DashboardContext';

const NAV = [
  { id:'overview',   label:'Overview',    icon:FiGrid       },
  { id:'finance',    label:'Finance',     icon:FiDollarSign },
  { id:'health',     label:'Health',      icon:FiHeart      },
  { id:'analytics',  label:'Analytics',   icon:FiBarChart2  },
];

export default function Sidebar() {
  const { activeTab, setActiveTab, loading, refresh } = useDashboard();
  return (
    <aside style={{
      width:220, flexShrink:0,
      background:'#111827',
      borderRight:'1px solid #1f2937',
      display:'flex', flexDirection:'column',
      height:'100vh', position:'sticky', top:0,
    }}>
      {/* Logo */}
      <div style={{ padding:'20px 16px 16px', borderBottom:'1px solid #1f2937' }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:34, height:34, borderRadius:10, background:'linear-gradient(135deg,#3b82f6,#8b5cf6)', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <FiCpu size={17} color="white"/>
          </div>
          <div>
            <p style={{ fontWeight:800, fontSize:16, color:'#f9fafb', letterSpacing:'-.02em' }}>DataFlow</p>
            <p style={{ fontSize:11, color:'#6b7280' }}>Analytics Dashboard</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex:1, padding:'10px 10px', display:'flex', flexDirection:'column', gap:3 }}>
        <p style={{ fontSize:10, fontWeight:700, color:'#4b5563', textTransform:'uppercase', letterSpacing:'.08em', padding:'8px 14px 4px', marginTop:4 }}>Main</p>
        {NAV.map(({ id, label, icon:Icon }) => (
          <button key={id} className={`nav-item ${activeTab===id ? 'active' : ''}`}
            onClick={() => setActiveTab(id)}>
            <Icon size={15} style={{ flexShrink:0 }}/> {label}
          </button>
        ))}
      </nav>

      {/* Refresh */}
      <div style={{ padding:'12px 10px', borderTop:'1px solid #1f2937' }}>
        <button className="nav-item" onClick={refresh} style={{ width:'100%' }}>
          <FiRefreshCw size={13} style={{ animation: loading ? 'spin .7s linear infinite' : 'none' }}/>
          Refresh Data
        </button>
        <style>{'@keyframes spin{to{transform:rotate(360deg)}}'}</style>
        <p style={{ fontSize:10, color:'#4b5563', textAlign:'center', marginTop:10 }}>
          Auto-refresh every 5 min
        </p>
      </div>
    </aside>
  );
}