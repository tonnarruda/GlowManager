import { api } from './api';

export interface ServiceCount {
  service: string;
  count: number;
}

export interface ProfessionalCommission {
  professionalId: number;
  professionalName: string;
  totalCommission: number;
}

export interface DashboardStats {
  totalAppointments: number;
  totalRevenue: number;
  averageTicket: number;
  totalClients: number;
  mostRequestedServices: ServiceCount[];
  professionalCommissions: ProfessionalCommission[];
}

export const dashboardService = {
  getStats: async (period: 'month' | 'quarter' | 'year' = 'month'): Promise<DashboardStats> => {
    return api.get<DashboardStats>(`/dashboard/stats?period=${period}`);
  },
};
