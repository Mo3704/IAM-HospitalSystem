import axios from 'axios';
import { getToken, updateToken } from './keycloak';

// Create axios instance with base URL
const api = axios.create({
    baseURL: 'http://localhost:5000/api',
    headers: {
        'Content-Type': 'application/json'
    }
});

// Request interceptor to add auth token
api.interceptors.request.use(
    async (config) => {
        try {
            // Refresh token if needed
            const token = await updateToken(30);
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
        } catch (error) {
            console.error('Failed to get token:', error);
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor to handle errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response) {
            const { status, data } = error.response;

            if (status === 401) {
                console.error('Unauthorized: Token may be expired');
                // Could trigger logout here
            } else if (status === 403) {
                console.error('Forbidden: Insufficient permissions');
            }

            // Return error message from server
            error.message = data.error || error.message;
        }

        return Promise.reject(error);
    }
);

// ============ PATIENTS API ============
export const patientsApi = {
    getAll: () => api.get('/patients'),
    getById: (id) => api.get(`/patients/${id}`),
    create: (data) => api.post('/patients', data),
    update: (id, data) => api.put(`/patients/${id}`, data),
    delete: (id) => api.delete(`/patients/${id}`),
    search: (query) => api.get(`/patients/search?q=${encodeURIComponent(query)}`)
};

// ============ DOCTORS API ============
export const doctorsApi = {
    getAll: () => api.get('/doctors'),
    getAvailable: () => api.get('/doctors/available'),
    getById: (id) => api.get(`/doctors/${id}`),
    create: (data) => api.post('/doctors', data),
    update: (id, data) => api.put(`/doctors/${id}`, data),
    delete: (id) => api.delete(`/doctors/${id}`),
    getBySpecialization: (spec) => api.get(`/doctors/by-specialization/${encodeURIComponent(spec)}`)
};

// ============ APPOINTMENTS API ============
export const appointmentsApi = {
    getAll: (filters = {}) => {
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([key, value]) => {
            if (value) params.append(key, value);
        });
        return api.get(`/appointments?${params.toString()}`);
    },
    getById: (id) => api.get(`/appointments/${id}`),
    create: (data) => api.post('/appointments', data),
    update: (id, data) => api.put(`/appointments/${id}`, data),
    delete: (id) => api.delete(`/appointments/${id}`),
    getToday: () => api.get('/appointments/today'),
    getUpcoming: () => api.get('/appointments/upcoming')
};

// ============ AUTH API ============
export const authApi = {
    getCurrentUser: () => api.get('/auth/me'),
    verifyToken: () => api.get('/auth/verify'),
    getUserRoles: () => api.get('/auth/roles'),
    getKeycloakConfig: () => api.get('/auth/keycloak-config')
};

export default api;
