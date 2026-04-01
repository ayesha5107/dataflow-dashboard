module.exports = {
  content: ["./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        surface: { DEFAULT:"#111827", card:"#1f2937", hover:"#374151", border:"#374151" },
        accent:  { blue:"#3b82f6", green:"#10b981", orange:"#f97316", red:"#ef4444", purple:"#8b5cf6", cyan:"#06b6d4" },
      },
      fontFamily: { display:["'Inter'","sans-serif"] },
    }
  },
  plugins: []
};
