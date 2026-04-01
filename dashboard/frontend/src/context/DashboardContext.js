import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { analyticsApi } from '../services/api';

const Ctx = createContext(null);

export function DashboardProvider({ children }) {
  const [overview, setOverview]   = useState(null);
  const [loading,  setLoading]    = useState(true);
  const [dateRange, setDateRange] = useState(30);
  const [activeTab, setActiveTab] = useState('overview'); // overview | finance | health | analytics

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await analyticsApi.combined();
      setOverview(data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return (
    <Ctx.Provider value={{ overview, loading, dateRange, setDateRange, activeTab, setActiveTab, refresh }}>
      {children}
    </Ctx.Provider>
  );
}

export const useDashboard = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useDashboard outside DashboardProvider');
  return ctx;
};