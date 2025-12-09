import axios from 'axios';
import { useAuth } from './useAuth';

const API_BASE_URLS = {
  events: 'http://localhost:5001',
  groups: 'http://localhost:5002',
  auth: 'http://localhost:5003'
};

export function useApi() {
  const auth = useAuth();
  const { state } = auth;

  const getAuthHeaders = () => {
    if (state.accessToken) {
      return {
        Authorization: `Bearer ${state.accessToken}`
      };
    }
    return {};
  };

  const apiCall = async (service: 'events' | 'groups' | 'auth', endpoint: string, options: any = {}) => {
    const baseURL = API_BASE_URLS[service];
    const url = `${baseURL}${endpoint}`;
    
    try {
      const response = await axios({
        url,
        method: options.method || 'GET',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
          ...options.headers
        },
        data: options.data
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 401) {
        // Token expired - try to refresh
        try {
          await auth.refreshAccessToken();
          // Retry the request with new token
          return apiCall(service, endpoint, options);
        } catch (refreshError) {
          // Refresh failed - redirect to login
          auth.state.authenticated = false;
          auth.state.accessToken = null;
          auth.state.refreshToken = null;
          auth.state.user = null;
          window.location.href = '/';
        }
      }
      throw error;
    }
  };

  return {
    getEvents: () => apiCall('events', '/events'),
    getEvent: (id: string) => apiCall('events', `/events/${id}`),
    createEvent: (data: any) => apiCall('events', '/events', { method: 'POST', data }),
    updateEvent: (id: string, data: any) => apiCall('events', `/events/${id}`, { method: 'PUT', data }),
    deleteEvent: (id: string) => apiCall('events', `/events/${id}`, { method: 'DELETE' }),
    
    getGroups: () => apiCall('groups', '/groups'),
    getGroup: (id: string) => apiCall('groups', `/groups/${id}`),
    createGroup: (data: any) => apiCall('groups', '/groups', { method: 'POST', data }),
    updateGroup: (id: string, data: any) => apiCall('groups', `/groups/${id}`, { method: 'PUT', data }),
    deleteGroup: (id: string) => apiCall('groups', `/groups/${id}`, { method: 'DELETE' }),
    
    validateToken: () => apiCall('auth', '/auth/validate-token', { 
      method: 'POST', 
      data: { token: state.accessToken } 
    })
  };
}

