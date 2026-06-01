import {
  ApiResponse,
  BorrowerProfile,
  RecommendationResult,
  LoanProduct,
  EMIResult,
} from '../types';

const API_BASE = '/api';

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const data: ApiResponse<T> = await response.json();

  if (!data.success) {
    throw new Error(data.error || 'Request failed');
  }

  return data.data as T;
}

// ── Product Catalog ──
export async function getProducts(): Promise<LoanProduct[]> {
  return request<LoanProduct[]>('/products');
}

// ── Recommendation ──
export async function getRecommendation(
  profile: BorrowerProfile
): Promise<RecommendationResult> {
  return request<RecommendationResult>('/recommend', {
    method: 'POST',
    body: JSON.stringify(profile),
  });
}

// ── EMI Calculation ──
export async function calculateEMI(
  amount: number,
  rate: number,
  tenure: number
): Promise<EMIResult> {
  return request<EMIResult>('/calculate-emi', {
    method: 'POST',
    body: JSON.stringify({ amount, rate, tenure }),
  });
}

// ── EMI Comparison ──
export async function compareEMI(
  amount: number,
  rate: number,
  tenures: number[]
): Promise<EMIResult[]> {
  return request<EMIResult[]>('/compare', {
    method: 'POST',
    body: JSON.stringify({ amount, rate, tenures }),
  });
}

// ── Chat ──
export interface ChatResponseData {
  reply: string;
  recommendation?: RecommendationResult;
  sessionId: string;
}

export async function sendChatMessage(
  message: string,
  borrowerProfile?: BorrowerProfile,
  sessionId?: string
): Promise<ChatResponseData> {
  return request<ChatResponseData>('/chat', {
    method: 'POST',
    body: JSON.stringify({ message, borrowerProfile, sessionId }),
  });
}
