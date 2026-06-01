// ── Shared Types (mirrored from server) ──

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

export interface BorrowerProfile {
  loanAmount: number;
  monthlyIncome: number;
  existingEMI: number;
  employmentType: 'Salaried' | 'Business' | 'Self-Employed' | 'Freelancer';
  loanPurpose: string;
  preferredTenure: number;
}

export interface EMIResult {
  emi: number;
  totalInterest: number;
  totalRepayment: number;
  tenure: number;
  interestRate: number;
}

export type DebtBurdenLevel = 'Healthy' | 'Moderate' | 'Risky';

export interface DebtBurdenAssessment {
  ratio: number;
  level: DebtBurdenLevel;
  message: string;
}

export interface RecommendationResult {
  product: LoanProduct;
  emi: EMIResult;
  debtBurden: DebtBurdenAssessment;
  eligible: boolean;
  reasons: string[];
  warnings: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  recommendation?: RecommendationResult;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  errors?: { field: string; message: string }[];
}
