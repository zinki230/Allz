export type Currency = 'XAF';
export type ApiError = {
  statusCode: number;
  timestamp: string;
  path: string;
  error: string | Record<string, unknown>;
};
