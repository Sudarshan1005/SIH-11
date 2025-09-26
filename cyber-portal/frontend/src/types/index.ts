export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'defence_staff';
  department?: string;
}

export interface LoginCredentials {
  login: string;
  password: string;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: 'admin' | 'defence_staff';
  department?: string;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}

export interface Incident {
  _id: string;
  title: string;
  description: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  category: 'Malware' | 'Phishing' | 'Data Breach' | 'DDoS' | 'Unauthorized Access' | 'System Vulnerability' | 'Other';
  reportedBy: User;
  assignedTo?: User;
  evidence: Evidence[];
  aiAnalysis?: AIAnalysis;
  comments: Comment[];
  priority: number;
  affectedSystems: string[];
  impactAssessment?: string;
  resolutionNotes?: string;
  resolvedAt?: string;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Evidence {
  filename: string;
  originalName: string;
  path: string;
  size: number;
  mimeType: string;
  uploadedAt: string;
}

export interface AIAnalysis {
  riskLevel: 'Low' | 'Medium' | 'High';
  confidence: number;
  keywords: string[];
  analysisDate: string;
  recommendation: string;
  threatScore?: number;
}

export interface Comment {
  _id: string;
  user: User;
  text: string;
  createdAt: string;
}

export interface CreateIncidentData {
  title: string;
  description: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  category: 'Malware' | 'Phishing' | 'Data Breach' | 'DDoS' | 'Unauthorized Access' | 'System Vulnerability' | 'Other';
  affectedSystems?: string[];
  impactAssessment?: string;
  evidence?: File[];
}

export interface UpdateIncidentData {
  status?: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  severity?: 'Low' | 'Medium' | 'High' | 'Critical';
  assignedTo?: string;
  resolutionNotes?: string;
  priority?: number;
  impactAssessment?: string;
}

export interface IncidentFilters {
  page?: number;
  limit?: number;
  severity?: string;
  status?: string;
  category?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  dateFrom?: string;
  dateTo?: string;
}

export interface PaginationInfo {
  current: number;
  total: number;
  count: number;
  limit: number;
}

export interface IncidentsResponse {
  incidents: Incident[];
  pagination: PaginationInfo;
}

export interface DashboardStats {
  summary: {
    total: number;
    open: number;
    highSeverity: number;
    resolved: number;
  };
  charts: {
    status: Array<{ _id: string; count: number }>;
    severity: Array<{ _id: string; count: number }>;
    category: Array<{ _id: string; count: number }>;
  };
  recentIncidents: Incident[];
}

export interface ApiError {
  message: string;
  errors?: Array<{ field: string; message: string }>;
}