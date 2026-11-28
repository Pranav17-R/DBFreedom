import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to inject JWT bearer token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('dbfreedom_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to catch 401s
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Don't auto-redirect if we are already on login or checking auth
      const isAuthCheck = error.config.url.includes('/auth/me') || error.config.url.includes('/auth/login');
      if (!isAuthCheck) {
        localStorage.removeItem('dbfreedom_token');
        localStorage.removeItem('dbfreedom_user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authService = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
};

export const projectService = {
  getProjects: () => api.get('/projects'),
  getProjectById: (id) => api.get(`/projects/${id}`),
  createProject: (data) => api.post('/projects', data),
  updateProject: (id, data) => api.patch(`/projects/${id}`, data),
  deleteProject: (id) => api.delete(`/projects/${id}`),
};

export const analysisService = {
  runAnalysis: (data) => api.post('/analysis', data),
  getAnalysesByProject: (projectId) => api.get(`/analysis/project/${projectId}`),
  getAnalysisById: (id) => api.get(`/analysis/${id}`),
};

export const migrationService = {
  assessMigration: (data) => api.post('/migration/assess', data),
  getAssessmentsByProject: (projectId) => api.get(`/migration/project/${projectId}`),
  getAssessmentById: (id) => api.get(`/migration/${id}`),
};

export const benchmarkService = {
  testConnection: (data) => api.post('/benchmark/test-connection', data),
  runBenchmark: (data) => api.post('/benchmark/run', data),
  getBenchmarksByProject: (projectId) => api.get(`/benchmark/project/${projectId}`),
  getBenchmarkById: (id) => api.get(`/benchmark/${id}`),
};

export const reportService = {
  getReports: (projectId) => api.get('/reports', { params: { projectId } }),
  downloadPdfUrl: (projectId) => `/api/reports/project/${projectId}/pdf`,
  downloadCsvUrl: (projectId) => `/api/reports/project/${projectId}/csv`,
};
