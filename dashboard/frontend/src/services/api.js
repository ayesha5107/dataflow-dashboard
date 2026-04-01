import axios from 'axios';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000',
  timeout: 10000,
});

API.interceptors.response.use(r => r.data, e => {
  console.error('[API Error]', e.response?.data || e.message);
  return Promise.reject(e);
});

export const financeApi = {
  overview:   (days=30)      => API.get(`/api/finance/overview?days=${days}`),
  categories: (days=30)      => API.get(`/api/finance/expenses/categories?days=${days}`),
  cashflow:   (days=90)      => API.get(`/api/finance/cashflow?days=${days}`),
  budget:     ()             => API.get('/api/finance/budget'),
  portfolio:  (days=90)      => API.get(`/api/finance/portfolio/history?days=${days}`),
  holdings:   ()             => API.get('/api/finance/portfolio/holdings'),
  transactions:(p=1,d=30)   => API.get(`/api/finance/transactions?page=${p}&days=${d}`),
};

export const healthApi = {
  overview: (days=30)        => API.get(`/api/health/overview?days=${days}`),
  vitals:   (metric,days=30) => API.get(`/api/health/vitals/${metric}?days=${days}`),
  activity: (days=30)        => API.get(`/api/health/activity?days=${days}`),
  sleep:    (days=30)        => API.get(`/api/health/sleep?days=${days}`),
  nutrition:(days=7)         => API.get(`/api/health/nutrition?days=${days}`),
  goals:    ()               => API.get('/api/health/goals'),
};

export const analyticsApi = {
  combined: ()               => API.get('/api/analytics/combined-overview'),
  jobs:     ()               => API.get('/api/analytics/scheduler/jobs'),
};

export default API;