import createClient, { type Middleware } from 'openapi-fetch';
import type { paths } from '@allz/api-contracts';
export type ApiClientOptions = {
  baseUrl: string;
  getAccessToken?: () => string | undefined;
  onUnauthorized?: () => void;
};
export function createApiClient(options: ApiClientOptions) {
  const client = createClient<paths>({ baseUrl: options.baseUrl });
  const middleware: Middleware = {
    onRequest({ request }) {
      const token = options.getAccessToken?.();
      if (token) request.headers.set('authorization', 'Bearer ' + token);
      return request;
    },
    onResponse({ response }) {
      if (response.status === 401) options.onUnauthorized?.();
      return response;
    },
  };
  client.use(middleware);
  return client;
}
