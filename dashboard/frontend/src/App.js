import { DashboardProvider, useDashboard } from './context/DashboardContext';
import Sidebar       from './components/layout/Sidebar';
import Header        from './components/layout/Header';
import OverviewPage  from './pages/OverviewPage';
import FinancePage   from './pages/FinancePage';
import HealthPage    from './pages/HealthPage';
import AnalyticsPage from './pages/AnalyticsPage';
import { Toaster } from 'react-hot-toast';

function Main() {
  const { activeTab } = useDashboard();
  const pages = {
    overview:  OverviewPage,
    finance:   FinancePage,
    health:    HealthPage,
    analytics: AnalyticsPage,
  };
  const Page = pages[activeTab] || OverviewPage;
  return (
    <div style={{ display:'flex', minHeight:'100vh', background:'#030712' }}>
      <Sidebar/>
      <div style={{ flex:1, overflow:'auto', display:'flex', flexDirection:'column' }}>
        <Header/>
        <main style={{ flex:1 }}><Page/></main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <DashboardProvider>
      <Toaster position="top-right" toastOptions={{
        style:{ background:'#1f2937', color:'#f9fafb', border:'1px solid #374151' },
        success:{ iconTheme:{ primary:'#10b981', secondary:'#1f2937' } },
        error:{ iconTheme:{ primary:'#ef4444', secondary:'#1f2937' } },
      }}/>
      <Main/>
    </DashboardProvider>
  );
}
