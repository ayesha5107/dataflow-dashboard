import Plot from 'react-plotly.js';

const DARK_LAYOUT = {
  paper_bgcolor: 'transparent',
  plot_bgcolor:  'transparent',
  font:          { family: 'Inter', color: '#9ca3af', size: 12 },
  margin:        { t: 10, r: 10, b: 40, l: 50 },
  legend:        { bgcolor: 'transparent', font: { color: '#9ca3af' } },
  xaxis:         { gridcolor: '#1f2937', zerolinecolor: '#374151', tickfont: { color: '#6b7280' } },
  yaxis:         { gridcolor: '#1f2937', zerolinecolor: '#374151', tickfont: { color: '#6b7280' } },
  hoverlabel:    { bgcolor: '#1f2937', bordercolor: '#374151', font: { color: '#f9fafb', size: 12 } },
};

const DARK_CONFIG = {
  displayModeBar: false,
  responsive: true,
};

export default function PlotlyChart({ data, layout = {}, style = {}, config = {} }) {
  const merged = { ...DARK_LAYOUT, ...layout };
  return (
    <Plot
      data={data}
      layout={merged}
      config={{ ...DARK_CONFIG, ...config }}
      style={{ width: '100%', height: '100%', minHeight: 220, ...style }}
      useResizeHandler
    />
  );
}