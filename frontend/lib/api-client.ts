import axios from 'axios';

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000/api';

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 15_000,
});

// The Django API returns snake_case keys; transform them to camelCase so our
// TypeScript types stay idiomatic without requiring manual mapping at every call
// site.
function camelize(str: string): string {
  return str.replace(/_([a-z])/g, (_, char: string) => char.toUpperCase());
}

function camelizeKeys(data: unknown): unknown {
  if (Array.isArray(data)) return data.map(camelizeKeys);
  if (data !== null && typeof data === 'object') {
    return Object.fromEntries(
      Object.entries(data as Record<string, unknown>).map(([k, v]) => [
        camelize(k),
        camelizeKeys(v),
      ]),
    );
  }
  return data;
}

apiClient.interceptors.response.use((res) => {
  res.data = camelizeKeys(res.data);
  return res;
});
