import axios from 'axios';


const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// При 401 с просроченным/битым токеном — очищаем токен и возвращаем на экран входа
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const hadToken = !!localStorage.getItem('token');
        const url = (error.config && error.config.url) || '';
        if (error.response && error.response.status === 401 && hadToken && !url.includes('/auth/')) {
            localStorage.removeItem('token');
            window.location.reload();
        }
        return Promise.reject(error);
    }
);


export const fetchActivities = (search = '', page = 1, limit = 20) =>
    api.get('/activities', { params: { ...(search ? { search } : {}), page, limit } });

export const fetchActivityTypes = () => api.get('/activities/types');

export const addActivity = (activity) => api.post('/activities', activity);

export const updateActivity = (id, updated) => api.put(`/activities/${id}`, updated);

export const deleteActivity = (id) => api.delete(`/activities/${id}`);

// ---------- Дашборд (статистика, цели) ----------
export const fetchSummary = () => api.get('/dashboard/summary');

export const fetchGoals = () => api.get('/dashboard/goals');

export const updateGoals = (goals) => api.put('/dashboard/goals', goals);

export const fetchSeries = (range = '7d') => api.get('/dashboard/series', { params: { range } });

export const fetchLeaderboard = (period = 'week') => api.get('/dashboard/leaderboard', { params: { period } });

export const exportCSV = () => api.get('/dashboard/export', { params: { format: 'csv' }, responseType: 'blob' });

// ---------- Профиль пользователя ----------
export const fetchMe = () => api.get('/auth/profile');

export const fetchProfile = () => api.get('/dashboard/profile');

export const updateProfile = (data) => api.put('/dashboard/profile', data);

export const addWeight = (entry) => api.post('/dashboard/weight', entry);

// Отметить достижение избранным (значок в рейтинге); code=null снимает отметку
export const setFeaturedAchievement = (code) => api.put('/dashboard/featured-achievement', { code });

// ---------- Аутентификация ----------
export const register = (email, password, name) => api.post('/auth/register', { email, password, name });

export const updateName = (name) => api.put('/auth/profile', { name });

export const login = (email, password) => api.post('/auth/login', { email, password });

export const forgotPassword = (email) => api.post('/auth/forgot-password', { email });

export const resetPassword = (email, code, newPassword) =>
    api.post('/auth/reset-password', { email, code, newPassword });

// ---------- Админ-панель ----------
export const fetchAdminOverview = () => api.get('/admin/overview');

export const fetchAdminUsers = (params = {}) => api.get('/admin/users', { params });

export const fetchAdminUser = (id) => api.get(`/admin/users/${id}`);

export const setUserBlocked = (id, isBlocked) => api.patch(`/admin/users/${id}/block`, { isBlocked });

export const setUserRole = (id, role) => api.patch(`/admin/users/${id}/role`, { role });

export const unlockUser = (id) => api.post(`/admin/users/${id}/unlock`);

export const deleteUser = (id) => api.delete(`/admin/users/${id}`);

export const fetchAdminActivities = (params = {}) => api.get('/admin/activities', { params });

export const deleteAdminActivity = (id) => api.delete(`/admin/activities/${id}`);

export const fetchAdminLogs = (params = {}) => api.get('/admin/logs', { params });

export const exportAdminUsers = (params = {}) =>
    api.get('/admin/users/export', { params, responseType: 'blob' });

export const exportAdminActivities = (params = {}) =>
    api.get('/admin/activities/export', { params, responseType: 'blob' });

export function saveToken(token) {
    localStorage.setItem('token', token);
}

export async function logout() {
    try { await api.post('/auth/logout'); } catch { /* ignore */ }
    localStorage.removeItem('token');
}

export default api;
