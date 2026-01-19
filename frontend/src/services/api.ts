const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8081/api';

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const config: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  try {
    const response = await fetch(url, config);
    
    if (!response.ok) {
      // Para requisições GET que retornam arrays, se der erro 500 ou 404, retornar array vazio
      if (options.method === 'GET' || !options.method) {
        if (response.status === 404 || response.status === 500) {
          return [] as T;
        }
      }
      
      let errorMessage = 'Erro desconhecido';
      try {
        const error = await response.json();
        errorMessage = error.error || error.message || `Erro HTTP ${response.status}`;
      } catch {
        errorMessage = `Erro HTTP ${response.status}`;
      }
      throw new Error(errorMessage);
    }

    if (response.status === 204) {
      return {} as T;
    }

    const data = await response.json();
    
    // Garantir que arrays vazios sejam retornados como array, não null
    if (data === null && Array.isArray(data) === false) {
      return [] as T;
    }
    
    return data;
  } catch (error: any) {
    // Se for erro de rede (Failed to fetch), para GET requests retornar array vazio
    if ((error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError') || error.name === 'TypeError') && 
        (options.method === 'GET' || !options.method)) {
      console.warn('Erro de rede ao buscar dados, retornando array vazio:', endpoint);
      return [] as T;
    }
    throw error;
  }
}

export const api = {
  get: <T>(endpoint: string) => request<T>(endpoint, { method: 'GET' }),
  post: <T>(endpoint: string, data?: any) =>
    request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    }),
  put: <T>(endpoint: string, data?: any) =>
    request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    }),
  delete: <T>(endpoint: string) => request<T>(endpoint, { method: 'DELETE' }),
};
