// ── Loan Product ──
export interface LoanProduct {
  id: string;
  name: string;
  interestRate: number;
  maxAmount: number;
  minIncome: number;
  minTenure: number;
  maxTenure: number;
  description: string;
}

// ── Borrower Profile ──
export interface BorrowerProfile {
  loanAmount: number;
  monthlyIncome: number;
  existingEMI: number;
  employmentType: 'Salaried' | 'Business' | 'Self-Employed' | 'Freelancer';
  loanPurpose: string;
  preferredTenure: number;
}

// ── EMI Calculation Result ──
export interface EMIResult {
  emi: number;
  totalInterest: number;
  totalRepayment: number;
  tenure: number;
  interestRate: number;
}

// ── Debt Burden Assessment ──
export type DebtBurdenLevel = 'Healthy' | 'Moderate' | 'Risky';

export interface DebtBurdenAssessment {
  ratio: number;
  level: DebtBurdenLevel;
  message: string;
}

// ── Recommendation Result ──
export interface RecommendationResult {
  product: LoanProduct;
  emi: EMIResult;
  debtBurden: DebtBurdenAssessment;
  eligible: boolean;
  reasons: string[];
  warnings: string[];
}

// ── Chat Message ──
export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
}

// ── Chat Request ──
export interface ChatRequest {
  message: string;
  borrowerProfile?: BorrowerProfile;
  sessionId?: string;
}

// ── Chat Response ──
export interface ChatResponse {
  reply: string;
  recommendation?: RecommendationResult;
  sessionId: string;
}

// ── LLM API Types ──
export interface LLMRequest {
  prompt: string;
  metadata?: {
    client: string;
    traceId: string;
    sessionId: string;
  };
}

export interface LLMResponse {
  response?: string;
  text?: string;
  content?: string;
  error?: string;
}

// ── Validation Error ──
export interface ValidationError {
  field: string;
  message: string;
}

// ── API Response Wrapper ──
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  errors?: ValidationError[];
}
