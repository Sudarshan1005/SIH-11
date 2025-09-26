import axios, { AxiosInstance, AxiosResponse } from 'axios';
import Cookies from 'js-cookie';
import {
  AuthResponse,
  LoginCredentials,
  RegisterData,
  User,
  Incident,
  IncidentsResponse,
  CreateIncidentData,
  UpdateIncidentData,
  IncidentFilters,
  DashboardStats,
  AIAnalysis
} from '@/types';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      (config) => {
        const token = this.getToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle errors
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          this.removeToken();
          // Redirect to login if not already there
          if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
            window.location.href = '/login';
          }
        }
        return Promise.reject(error);
      }
    );
  }

  // Token management
  private getToken(): string | undefined {
    return Cookies.get('auth_token');
  }

  private setToken(token: string): void {
    Cookies.set('auth_token', token, { 
      expires: 7, // 7 days
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict'
    });
  }

  private removeToken(): void {
    Cookies.remove('auth_token');
  }

  // Auth endpoints
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response: AxiosResponse<AuthResponse> = await this.client.post('/auth/login', credentials);
    this.setToken(response.data.token);
    return response.data;
  }

  async register(userData: RegisterData): Promise<AuthResponse> {
    const response: AxiosResponse<AuthResponse> = await this.client.post('/auth/register', userData);
    this.setToken(response.data.token);
    return response.data;
  }

  async getMe(): Promise<{ user: User }> {
    const response: AxiosResponse<{ user: User }> = await this.client.get('/auth/me');
    return response.data;
  }

  async updateProfile(data: Partial<User>): Promise<{ user: User; message: string }> {
    const response = await this.client.put('/auth/profile', data);
    return response.data;
  }

  logout(): void {
    this.removeToken();
  }

  // Incident endpoints
  async getIncidents(filters?: IncidentFilters): Promise<IncidentsResponse> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString());
        }
      });
    }
    const response: AxiosResponse<IncidentsResponse> = await this.client.get(
      `/incidents?${params.toString()}`
    );
    return response.data;
  }

  async getIncident(id: string): Promise<{ incident: Incident }> {
    const response: AxiosResponse<{ incident: Incident }> = await this.client.get(`/incidents/${id}`);
    return response.data;
  }

  async createIncident(data: CreateIncidentData): Promise<{ incident: Incident; message: string }> {
    const formData = new FormData();
    
    // Add text fields
    formData.append('title', data.title);
    formData.append('description', data.description);
    formData.append('severity', data.severity);
    formData.append('category', data.category);
    
    if (data.affectedSystems) {
      formData.append('affectedSystems', JSON.stringify(data.affectedSystems));
    }
    
    if (data.impactAssessment) {
      formData.append('impactAssessment', data.impactAssessment);
    }

    // Add files
    if (data.evidence) {
      data.evidence.forEach((file) => {
        formData.append('evidence', file);
      });
    }

    const response = await this.client.post('/incidents', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  async updateIncident(id: string, data: UpdateIncidentData): Promise<{ incident: Incident; message: string }> {
    const response = await this.client.put(`/incidents/${id}`, data);
    return response.data;
  }

  async deleteIncident(id: string): Promise<{ message: string }> {
    const response = await this.client.delete(`/incidents/${id}`);
    return response.data;
  }

  async addComment(incidentId: string, text: string): Promise<{ comment: any; message: string }> {
    const response = await this.client.post(`/incidents/${incidentId}/comments`, { text });
    return response.data;
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const response: AxiosResponse<DashboardStats> = await this.client.get('/incidents/stats/dashboard');
    return response.data;
  }

  // AI endpoints
  async analyzeText(text: string): Promise<{ analysis: AIAnalysis; message: string }> {
    const response = await this.client.post('/ai/analyze', { text });
    return response.data;
  }

  async analyzeIncident(title: string, description: string): Promise<{ analysis: AIAnalysis; message: string }> {
    const response = await this.client.post('/ai/analyze-incident', { title, description });
    return response.data;
  }

  async getThreatKeywords(): Promise<{ keywords: any; message: string }> {
    const response = await this.client.get('/ai/threat-keywords');
    return response.data;
  }

  async batchAnalyze(texts: string[]): Promise<{ results: any[]; summary: any; message: string }> {
    const response = await this.client.post('/ai/batch-analyze', { texts });
    return response.data;
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return !!this.getToken();
  }
}

export const apiClient = new ApiClient();