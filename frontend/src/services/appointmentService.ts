import { api } from './api';

export interface Appointment {
  id: number;
  clientId: number;
  clientName: string;
  professionalId?: number;
  professionalName?: string;
  serviceId: number;
  serviceName: string;
  date: string;
  hour: number;
  minutes: number;
  duration: number;
  notes?: string;
  price: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAppointmentRequest {
  clientId: number;
  professionalId?: number;
  serviceId: number;
  date: string;
  hour: number;
  minutes: number;
  duration: number;
  notes?: string;
  price?: number; // Preço customizado (usado para pacotes)
}

export interface UpdateAppointmentRequest {
  clientId?: number;
  professionalId?: number;
  serviceId?: number;
  date?: string;
  hour?: number;
  minutes?: number;
  duration?: number;
  notes?: string;
  status?: string;
}

export const appointmentService = {
  getAll: async (startDate?: string, endDate?: string): Promise<Appointment[]> => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    const query = params.toString() ? `?${params.toString()}` : '';
    return api.get<Appointment[]>(`/appointments${query}`);
  },

  getById: async (id: number): Promise<Appointment> => {
    return api.get<Appointment>(`/appointments/${id}`);
  },

  create: async (data: CreateAppointmentRequest): Promise<Appointment> => {
    return api.post<Appointment>('/appointments', data);
  },

  update: async (id: number, data: UpdateAppointmentRequest): Promise<Appointment> => {
    return api.put<Appointment>(`/appointments/${id}`, data);
  },

  delete: async (id: number): Promise<void> => {
    return api.delete<void>(`/appointments/${id}`);
  },

  checkNoShow: async (clientId: number): Promise<{ hasNoShow: boolean }> => {
    return api.get<{ hasNoShow: boolean }>(`/appointments/check-noshow?clientId=${clientId}`);
  },

  removeNoShow: async (clientId: number): Promise<{ message: string }> => {
    return api.post<{ message: string }>(`/appointments/remove-noshow`, { clientId });
  },
};
