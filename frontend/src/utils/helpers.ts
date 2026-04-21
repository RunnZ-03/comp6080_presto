import backendConfig from '../../backend.config.json';

const API_BASE_URL = `http://localhost:${backendConfig.BACKEND_PORT}`;

type ApiErrorResponse = {
  error?: string;
};

type RequestOptions = {
  headers: Record<string, string>;
  method?: string;
  body?: string;
};

const defaultOptions: RequestOptions = {
  headers: {
    'Content-Type': 'application/json',
  },
};

export async function post<T>(
  url: string,
  data: unknown,
  token: string | null = null,
  loadingMessage = 'Processing...'
): Promise<T> {
  void loadingMessage;

  const options: RequestOptions = {
    ...defaultOptions,
    method: 'POST',
    body: JSON.stringify(data),
  };

  if (token) {
    options.headers = {
      ...options.headers,
      Authorization: `Bearer ${token}`,
    };
  }

  const res = await fetch(`${API_BASE_URL}${url}`, options);
  const result: T & ApiErrorResponse = await res.json();

  if (!res.ok) {
    throw new Error(result.error || `Request failed with status ${res.status}`);
  }

  if (result.error) {
    throw new Error(result.error);
  }

  return result;
}

export async function get<T>(
  url: string,
  token: string | null = null,
  loadingMessage = 'Loading...'
): Promise<T> {
  void loadingMessage;

  const options: RequestOptions = {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  };

  if (token && token !== 'null' && token !== 'undefined') {
    options.headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${url}`, options);
  const data: T & ApiErrorResponse = await res.json();

  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }

  return data;
}

export const put = async <T>(
  url: string,
  body: unknown,
  token: string
): Promise<T> => {
  const response = await fetch(`${API_BASE_URL}${url}`, {
    method: 'PUT',
    headers: {
      'Content-type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body), 
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'PUT request failed');
  }

  return data;
};