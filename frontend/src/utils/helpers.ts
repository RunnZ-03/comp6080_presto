import {message} from "antd";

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

  const res = await fetch(`http://localhost:5005${url}`, options);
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

  const res = await fetch(`http://localhost:5005${url}`, options);
  const data: T & ApiErrorResponse = await res.json();

  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }

  return data;
}

export async function put<T>(
  url: string,
  data: unknown,
  token: string | null = null,
  loadingMessage = 'Saving...'
): Promise<T> {
  void loadingMessage;

  const options: RequestOptions = {
    ...defaultOptions,
    method: 'PUT',
    body: JSON.stringify(data),
  };

  if (token) {
    options.headers = {
      ...options.headers,
      Authorization: `Bearer ${token}`,
    };
  }

  const res = await fetch(`http://localhost:5005${url}`, options);
  const result: T & ApiErrorResponse = await res.json();

  if (!res.ok) {
    throw new Error(result.error || `Request failed with status ${res.status}`);
  }

  return result;
}


