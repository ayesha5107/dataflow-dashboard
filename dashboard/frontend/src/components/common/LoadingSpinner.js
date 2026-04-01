export default function LoadingSpinner({ size = 24, color = '#3b82f6' }) {
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', padding:32 }}>
      <div style={{
        width: size, height: size,
        border: `3px solid #374151`,
        borderTopColor: color,
        borderRadius: '50%',
        animation: 'spin .7s linear infinite',
      }}/>
      <style>{'@keyframes spin{to{transform:rotate(360deg)}}'}</style>
    </div>
  );
}