import axios from "axios";
import { getSession } from "next-auth/react";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://speakevalapi-dwbdbpezeehkcrcu.eastus-01.azurewebsites.net";

// Sadə axios instance - interceptor-lar olmadan
const api: any = axios.create({
  baseURL: BASE_URL,
  timeout: 15000, // 15 saniyə kifayətdir
  headers: {
    "Content-Type": "application/json",
  },
});

// Token ilə request göndərmək üçün helper function
export const makeAuthenticatedRequest = async <T>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  endpoint: string,
  data?: any,
  customHeaders?: Record<string, string>
): Promise<T> => {
  try {
    // Token-i əl ilə al
    const session = await getSession();
    const token = session?.accessToken;

    const headers: Record<string, string> = {
      ...customHeaders,
    };

    // FormData deyilsə Content-Type əlavə et
    if (!(data instanceof FormData)) {
      headers["Content-Type"] = "application/json";
    }

    // Token varsa əlavə et
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const config = {
      method,
      url: `${BASE_URL}${endpoint}`,
      headers,
      timeout: 30000, // FormData üçün daha uzun timeout
      ...(data && { data }),
    };

    const response = await axios(config);
    return response.data as T;
  } catch (error: any) {
    console.error(`Request failed (${method} ${endpoint}):`, error);
    
    // CORS error-unu aşkar et
    if (error.code === 'ERR_NETWORK' && !error.response) {
      throw new Error('CORS error: Server CORS siyasətini yoxlayın');
    }
    
    // Status code-a görə error mesajları
    if (error.response?.status === 401) {
      throw new Error('Authentication failed: Token yenilənməlidir');
    } else if (error.response?.status === 404) {
      throw new Error('Endpoint tapılmadı');
    } else if (error.response?.status >= 500) {
      throw new Error('Server xətası');
    }
    
    throw error;
  }
};

// Session yaratmaq üçün xüsusi function
export const createExamSession = async () => {
  return await makeAuthenticatedRequest<{ id: string; [key: string]: any }>('POST', '/session');
};

export default api;