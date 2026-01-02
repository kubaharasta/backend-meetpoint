import axios from 'axios';
import { useAuth } from './useAuth';

const API_BASE_URLS = {
  events: 'http://localhost:5001',
  groups: 'http://localhost:5002',
  users: 'http://localhost:5003',
  chat: 'http://localhost:5004'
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
    // Fallback to localStorage if accessToken is not in reactive state (e.g., after refresh)
    const storedToken = localStorage.getItem('access_token');
    if (storedToken && !state.accessToken) {
      state.accessToken = storedToken;
      return {
        Authorization: `Bearer ${storedToken}`
      };
    }
    return {};
  };

  const apiCall = async (service: 'events' | 'groups' | 'users' | 'chat', endpoint: string, options: any = {}) => {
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
    apiCall,
    getEvents: () => apiCall('events', '/events'),
    getEvent: (id: string) => apiCall('events', `/events/${id}`),
    createEvent: (data: any) => apiCall('events', '/events', { method: 'POST', data }),
    updateEvent: (id: string, data: any) => apiCall('events', `/events/${id}`, { method: 'PUT', data }),
    deleteEvent: (id: string) => apiCall('events', `/events/${id}`, { method: 'DELETE' }),
    voteForOption: (eventId: string, optionIndex: number, userId: string) => apiCall('events', `/events/${eventId}/vote`, { method: 'POST', data: { optionIndex, userId } }),
    unvoteFromOption: (eventId: string, optionIndex: number, userId: string) => apiCall('events', `/events/${eventId}/unvote`, { method: 'POST', data: { optionIndex, userId } }),
    
    getGroups: () => apiCall('groups', '/groups'),
    getGroup: (id: string) => apiCall('groups', `/groups/${id}`),
    createGroup: (data: any) => apiCall('groups', '/groups', { method: 'POST', data }),
    updateGroup: (id: string, data: any) => apiCall('groups', `/groups/${id}`, { method: 'PUT', data }),
    deleteGroup: (id: string) => apiCall('groups', `/groups/${id}`, { method: 'DELETE' }),
    
    getUsers: () => apiCall('users', '/users'),
    getUser: (id: string) => apiCall('users', `/users/${id}`),
    createUser: (data: any) => apiCall('users', '/users', { method: 'POST', data }),
    updateUser: (id: string, data: any) => apiCall('users', `/users/${id}`, { method: 'PUT', data }),
    deleteUser: (id: string) => apiCall('users', `/users/${id}`, { method: 'DELETE' }),
    
    getCurrentUser: () => apiCall('users', '/auth/me'),
    
    updateMessage: (id: string, content: string) => apiCall('chat', `/messages/${id}`, { method: 'PUT', data: { content } }),
    deleteMessage: (id: string) => apiCall('chat', `/messages/${id}`, { method: 'DELETE' })
  };
}

