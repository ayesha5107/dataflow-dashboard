import { useEffect, useRef } from 'react';
import * as d3 from 'd3';

export default function GaugeChart({ value = 0, max = 100, color = '#10b981', label = '', size = 120 }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    const pct = Math.min(1, Math.max(0, value / max));
    const el  = ref.current;
    d3.select(el).selectAll('*').remove();

    const svg   = d3.select(el).append('svg').attr('width', size).attr('height', size / 1.6 + 20);
    const cx    = size / 2, cy = size / 1.7;
    const r     = size * 0.42;
    const start = -Math.PI * 0.85, end = Math.PI * 0.85;

    const arc = d3.arc().innerRadius(r * 0.72).outerRadius(r);

    // Background arc
    svg.append('path')
      .datum({ startAngle: start, endAngle: end })
      .attr('d', arc).attr('fill', '#374151').attr('transform', `translate(${cx},${cy})`);

    // Value arc
    const valEnd = start + (end - start) * pct;
    svg.append('path')
      .datum({ startAngle: start, endAngle: valEnd })
      .attr('d', arc).attr('fill', color).attr('transform', `translate(${cx},${cy})`);

    // Center text
    svg.append('text').attr('x', cx).attr('y', cy + 4)
      .attr('text-anchor', 'middle').attr('font-size', size * 0.18)
      .attr('font-weight', 800).attr('fill', '#f9fafb')
      .text(`${Math.round(pct * 100)}%`);

    svg.append('text').attr('x', cx).attr('y', cy + size * 0.18)
      .attr('text-anchor', 'middle').attr('font-size', 10)
      .attr('fill', '#9ca3af').text(label);
  }, [value, max, color, label, size]);

  return <div ref={ref} style={{ display:'flex', justifyContent:'center' }}/>;
}