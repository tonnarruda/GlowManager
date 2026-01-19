import { api } from './api';

export interface Service {
  id: number;
  name: string;
  price: number;
  duration: number;
  category: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateServiceRequest {
  name: string;
  price: number;
  duration: number;
  category: string;
  status: string;
}

export interface UpdateServiceRequest {
  name?: string;
  price?: number;
  duration?: number;
  category?: string;
  status?: string;
}

export const serviceService = {
  getAll: async (): Promise<Service[]> => {
    return api.get<Service[]>('/services');
  },

  getById: async (id: number): Promise<Service> => {
    return api.get<Service>(`/services/${id}`);
  },

  create: async (data: CreateServiceRequest): Promise<Service> => {
    return api.post<Service>('/services', data);
  },

  update: async (id: number, data: UpdateServiceRequest): Promise<Service> => {
    return api.put<Service>(`/services/${id}`, data);
  },

  delete: async (id: number): Promise<void> => {
    return api.delete<void>(`/services/${id}`);
  },
};
