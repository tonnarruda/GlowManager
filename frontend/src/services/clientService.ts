import { api } from './api';

export interface Client {
  id: number;
  name: string;
  phone: string;
  email?: string;
  lastVisit?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateClientRequest {
  name: string;
  phone: string;
  email?: string;
}

export interface UpdateClientRequest {
  name?: string;
  phone?: string;
  email?: string;
}

export const clientService = {
  getAll: async (): Promise<Client[]> => {
    return api.get<Client[]>('/clients');
  },

  getById: async (id: number): Promise<Client> => {
    return api.get<Client>(`/clients/${id}`);
  },

  create: async (data: CreateClientRequest): Promise<Client> => {
    return api.post<Client>('/clients', data);
  },

  update: async (id: number, data: UpdateClientRequest): Promise<Client> => {
    return api.put<Client>(`/clients/${id}`, data);
  },

  delete: async (id: number): Promise<void> => {
    return api.delete<void>(`/clients/${id}`);
  },

  getInactive: async (days: number): Promise<Client[]> => {
    return api.get<Client[]>(`/clients/inactive?days=${days}`);
  },
};
