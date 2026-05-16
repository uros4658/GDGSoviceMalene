import {
  BayScenario,
  CyclotomicPattern,
  CyclotomicPatternRequest,
  OptimizeRequest,
  OptimizeResponse,
} from './types';

const API_BASE_URL = 'http://localhost:8000';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
    ...init,
  });

  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<T>;
}

export function getScenario(): Promise<BayScenario> {
  return requestJson<BayScenario>('/api/scenario/piran');
}

export function optimize(req: OptimizeRequest): Promise<OptimizeResponse> {
  return requestJson<OptimizeResponse>('/api/optimize', {
    method: 'POST',
    body: JSON.stringify(req),
  });
}

export function getDemoOptimizeResponse(): Promise<OptimizeResponse> {
  return requestJson<OptimizeResponse>('/api/optimize/demo');
}

export function getCyclotomicPatterns(req: CyclotomicPatternRequest): Promise<CyclotomicPattern[]> {
  return requestJson<CyclotomicPattern[]>('/api/cyclotomic/patterns', {
    method: 'POST',
    body: JSON.stringify(req),
  });
}
