import { useEffect, useRef } from 'react';
import * as d3 from 'd3';

export default function SparkLine({ data = [], color = '#3b82f6', height = 48, showDot = true }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current || !data.length) return;
    const el    = ref.current;
    const width = el.clientWidth || 160;

    d3.select(el).selectAll('*').remove();
    const svg = d3.select(el)
      .append('svg').attr('width', width).attr('height', height);

    const x = d3.scaleLinear().domain([0, data.length - 1]).range([2, width - 2]);
    const y = d3.scaleLinear().domain(d3.extent(data)).range([height - 4, 4]);

    const line = d3.line()
      .x((_, i) => x(i))
      .y(d => y(d))
      .curve(d3.curveCatmullRom);

    const area = d3.area()
      .x((_, i) => x(i))
      .y0(height)
      .y1(d => y(d))
      .curve(d3.curveCatmullRom);

    // Gradient
    const grad = svg.append('defs').append('linearGradient')
      .attr('id', `spark-grad-${color.replace('#','')}-${Math.random().toString(36).slice(2,6)}`)
      .attr('x1','0').attr('x2','0').attr('y1','0').attr('y2','1');
    grad.append('stop').attr('offset','0%').attr('stop-color', color).attr('stop-opacity', 0.35);
    grad.append('stop').attr('offset','100%').attr('stop-color', color).attr('stop-opacity', 0);

    svg.append('path').datum(data)
      .attr('fill', `url(#spark-grad-${color.replace('#','')})`)
      .attr('d', area);

    svg.append('path').datum(data)
      .attr('fill', 'none')
      .attr('stroke', color)
      .attr('stroke-width', 2)
      .attr('d', line);

    if (showDot) {
      svg.append('circle')
        .attr('cx', x(data.length - 1))
        .attr('cy', y(data[data.length - 1]))
        .attr('r', 3.5)
        .attr('fill', color);
    }
  }, [data, color, height, showDot]);

  return <div ref={ref} style={{ width: '100%', overflow: 'hidden' }}/>;
}