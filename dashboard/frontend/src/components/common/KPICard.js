import { FiTrendingUp, FiTrendingDown, FiMinus } from 'react-icons/fi';

export default function KPICard({ label, value, sub, change, icon: Icon, accent = 'blue', prefix = '', suffix = '' }) {
  const colors = {
    blue:'#3b82f6', green:'#10b981', orange:'#f97316',
    red:'#ef4444', purple:'#8b5cf6', cyan:'#06b6d4',
  };
  const c = colors[accent] || colors.blue;

  const up   = change > 0;
  const down = change < 0;

  return (
    <div className={`kpi-card kpi-${accent}`}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:14 }}>
        <p style={{ fontSize:12, fontWeight:600, color:'#9ca3af', textTransform:'uppercase', letterSpacing:'.06em' }}>{label}</p>
        {Icon && (
          <div style={{ width:36, height:36, borderRadius:10, background:`${c}22`, display:'flex', alignItems:'center', justifyContent:'center' }}>
            <Icon size={17} style={{ color: c }}/>
          </div>
        )}
      </div>
      <p style={{ fontSize:28, fontWeight:800, color:'#f9fafb', lineHeight:1, marginBottom:8, fontVariantNumeric:'tabular-nums' }}>
        {prefix}{typeof value === 'number' ? value.toLocaleString() : value}{suffix}
      </p>
      <div style={{ display:'flex', alignItems:'center', gap:6 }}>
        {change !== undefined && (
          <span style={{
            display:'flex', alignItems:'center', gap:3,
            fontSize:12, fontWeight:600,
            color: up ? '#10b981' : down ? '#ef4444' : '#9ca3af',
          }}>
            {up ? <FiTrendingUp size={13}/> : down ? <FiTrendingDown size={13}/> : <FiMinus size={13}/>}
            {Math.abs(change)}%
          </span>
        )}
        {sub && <span style={{ fontSize:12, color:'#6b7280' }}>{sub}</span>}
      </div>
    </div>
  );
}