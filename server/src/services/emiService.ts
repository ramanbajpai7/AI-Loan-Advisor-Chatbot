import { EMIResult } from '../types';

/**
 * EMI Calculator Service
 *
 * Uses the standard reducing balance EMI formula:
 * EMI = P × r × (1 + r)^n / ((1 + r)^n - 1)
 *
 * Where:
 *   P = Principal loan amount
 *   r = Monthly interest rate (annual rate / 12 / 100)
 *   n = Loan tenure in months
 */
export function calculateEMI(
  principal: number,
  annualRate: number,
  tenureMonths: number
): EMIResult {
  // Validate inputs
  if (principal <= 0) throw new Error('Loan amount must be greater than zero');
  if (annualRate <= 0) throw new Error('Interest rate must be greater than zero');
  if (tenureMonths <= 0) throw new Error('Tenure must be greater than zero');

  const monthlyRate = annualRate / 12 / 100;
  const factor = Math.pow(1 + monthlyRate, tenureMonths);

  const emi = Math.round((principal * monthlyRate * factor) / (factor - 1));
  const totalRepayment = emi * tenureMonths;
  const totalInterest = totalRepayment - principal;

  return {
    emi,
    totalInterest,
    totalRepayment,
    tenure: tenureMonths,
    interestRate: annualRate,
  };
}

/**
 * Generate EMI comparison across multiple tenures for a product.
 */
export function generateEMIComparison(
  principal: number,
  annualRate: number,
  tenures: number[]
): EMIResult[] {
  return tenures.map((tenure) => calculateEMI(principal, annualRate, tenure));
}
