import { api } from './api';

export interface Professional {
  id: number;
  name: string;
  role: string;
  status: string;
  clients?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProfessionalRequest {
  name: string;
  role: string;
  status: string;
}

export interface UpdateProfessionalRequest {
  name?: string;
  role?: string;
  status?: string;
}

export const professionalService = {
  getAll: async (): Promise<Professional[]> => {
    return api.get<Professional[]>('/professionals');
  },

  getById: async (id: number): Promise<Professional> => {
    return api.get<Professional>(`/professionals/${id}`);
  },

  create: async (data: CreateProfessionalRequest): Promise<Professional> => {
    return api.post<Professional>('/professionals', data);
  },

  update: async (id: number, data: UpdateProfessionalRequest): Promise<Professional> => {
    return api.put<Professional>(`/professionals/${id}`, data);
  },

  delete: async (id: number): Promise<void> => {
    return api.delete<void>(`/professionals/${id}`);
  },
};
