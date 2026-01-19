import { api } from './api';

export interface Transaction {
  id: number;
  type: 'receita' | 'despesa';
  description: string;
  appointmentId?: number;
  amount: number;
  paymentMethod: string;
  status: 'pago' | 'pendente' | 'cancelado';
  date: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTransactionRequest {
  type: 'receita' | 'despesa';
  description: string;
  appointmentId?: number;
  amount: number;
  paymentMethod: string;
  status: 'pago' | 'pendente' | 'cancelado';
  date: string;
}

export interface UpdateTransactionRequest {
  type?: 'receita' | 'despesa';
  description?: string;
  appointmentId?: number;
  amount?: number;
  paymentMethod?: string;
  status?: 'pago' | 'pendente' | 'cancelado';
  date?: string;
}

export const transactionService = {
  getAll: async (startDate?: string, endDate?: string): Promise<Transaction[]> => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    const query = params.toString() ? `?${params.toString()}` : '';
    return api.get<Transaction[]>(`/transactions${query}`);
  },

  getById: async (id: number): Promise<Transaction> => {
    return api.get<Transaction>(`/transactions/${id}`);
  },

  create: async (data: CreateTransactionRequest): Promise<Transaction> => {
    return api.post<Transaction>('/transactions', data);
  },

  update: async (id: number, data: UpdateTransactionRequest): Promise<Transaction> => {
    return api.put<Transaction>(`/transactions/${id}`, data);
  },

  delete: async (id: number): Promise<void> => {
    return api.delete<void>(`/transactions/${id}`);
  },
};
