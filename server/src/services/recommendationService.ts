import { BorrowerProfile, LoanProduct, RecommendationResult, DebtBurdenAssessment, DebtBurdenLevel } from '../types';
import { calculateEMI } from './emiService';
import products from '../data/products.json';

const catalog: LoanProduct[] = products as LoanProduct[];

/**
 * Evaluate debt burden ratio: (existingEMI + newEMI) / monthlyIncome
 */
export function evaluateDebtBurden(
  monthlyIncome: number,
  existingEMI: number,
  newEMI: number
): DebtBurdenAssessment {
  const totalEMI = existingEMI + newEMI;
  const ratio = (totalEMI / monthlyIncome) * 100;

  let level: DebtBurdenLevel;
  let message: string;

  if (ratio < 40) {
    level = 'Healthy';
    message = `Your total debt burden is ${ratio.toFixed(1)}%, which is within acceptable limits. You have sufficient disposable income after EMI obligations.`;
  } else if (ratio <= 60) {
    level = 'Moderate';
    message = `Your total debt burden would be ${ratio.toFixed(1)}%. This is moderate — you may want to consider a longer tenure to reduce EMI, or a smaller loan amount.`;
  } else {
    level = 'Risky';
    message = `Your debt burden would rise to ${ratio.toFixed(1)}%. This exceeds recommended limits. Consider reducing the loan amount or extending the tenure to bring EMI obligations below 40% of income.`;
  }

  return { ratio: parseFloat(ratio.toFixed(1)), level, message };
}

/**
 * Select the best matching product from the catalog based on borrower profile.
 *
 * Rules:
 * 1. Business / Self-Employed → prefer SME Loan
 * 2. Income < 30000 → Salary Advance
 * 3. Income ≥ 30000 → Personal Loan
 * 4. Product must support the requested amount and income requirements
 */
export function recommendProduct(profile: BorrowerProfile): RecommendationResult {
  const reasons: string[] = [];
  const warnings: string[] = [];

  // ── Edge Cases ──
  if (profile.monthlyIncome <= 0) {
    throw new Error('Unable to evaluate eligibility. Monthly income must be greater than zero.');
  }
  if (profile.loanAmount <= 0) {
    throw new Error('Loan amount must be greater than zero.');
  }
  if (profile.preferredTenure <= 0) {
    throw new Error('Invalid tenure. Preferred tenure must be greater than zero months.');
  }

  // ── Product Selection Logic ──
  let selectedProduct: LoanProduct | null = null;

  // Rule 1: Business or Self-Employed → SME Loan
  if (profile.employmentType === 'Business' || profile.employmentType === 'Self-Employed') {
    const smeLoan = catalog.find((p) => p.id === 'sme-loan');
    if (smeLoan && profile.monthlyIncome >= smeLoan.minIncome) {
      selectedProduct = smeLoan;
      reasons.push(`As a ${profile.employmentType} professional, SME Loan offers tailored terms for business needs.`);
    }
  }

  // Rule 2: Low income → Salary Advance
  if (!selectedProduct && profile.monthlyIncome < 30000) {
    const salaryAdvance = catalog.find((p) => p.id === 'salary-advance');
    if (salaryAdvance) {
      selectedProduct = salaryAdvance;
      reasons.push('Based on your income level, Salary Advance provides accessible short-term financing.');
    }
  }

  // Rule 3: Higher income → Personal Loan
  if (!selectedProduct) {
    const personalLoan = catalog.find((p) => p.id === 'personal-loan');
    if (personalLoan && profile.monthlyIncome >= personalLoan.minIncome) {
      selectedProduct = personalLoan;
      reasons.push('Your income qualifies you for a Personal Loan with competitive interest rates.');
    }
  }

  // Fallback: find any eligible product
  if (!selectedProduct) {
    selectedProduct = catalog.find((p) => profile.monthlyIncome >= p.minIncome) || catalog[0];
    reasons.push('Selected the best available product based on your profile.');
  }

  // ── Amount Validation ──
  let adjustedAmount = profile.loanAmount;
  if (profile.loanAmount > selectedProduct.maxAmount) {
    warnings.push(
      `Requested amount ₹${profile.loanAmount.toLocaleString('en-IN')} exceeds the ${selectedProduct.name} limit of ₹${selectedProduct.maxAmount.toLocaleString('en-IN')}. Recommendation is capped at the maximum.`
    );
    adjustedAmount = selectedProduct.maxAmount;
  }

  // ── Tenure Validation ──
  let adjustedTenure = profile.preferredTenure;
  if (profile.preferredTenure < selectedProduct.minTenure) {
    adjustedTenure = selectedProduct.minTenure;
    warnings.push(`Minimum tenure for ${selectedProduct.name} is ${selectedProduct.minTenure} months. Adjusted accordingly.`);
  }
  if (profile.preferredTenure > selectedProduct.maxTenure) {
    adjustedTenure = selectedProduct.maxTenure;
    warnings.push(`Maximum tenure for ${selectedProduct.name} is ${selectedProduct.maxTenure} months. Adjusted accordingly.`);
  }

  // ── Calculate EMI ──
  const emiResult = calculateEMI(adjustedAmount, selectedProduct.interestRate, adjustedTenure);

  // ── Debt Burden Assessment ──
  const debtBurden = evaluateDebtBurden(profile.monthlyIncome, profile.existingEMI, emiResult.emi);

  if (debtBurden.level === 'Risky') {
    warnings.push('High debt burden detected. Approval may require additional documentation or collateral.');
  }

  // ── Income Eligibility ──
  const eligible = profile.monthlyIncome >= selectedProduct.minIncome;
  if (!eligible) {
    warnings.push(`Minimum income requirement for ${selectedProduct.name} is ₹${selectedProduct.minIncome.toLocaleString('en-IN')}/month.`);
  }

  return {
    product: selectedProduct,
    emi: emiResult,
    debtBurden,
    eligible,
    reasons,
    warnings,
  };
}

/**
 * Validate that a product name exists in the catalog.
 * Used as a hallucination safeguard for LLM responses.
 */
export function isValidCatalogProduct(productName: string): boolean {
  return catalog.some(
    (p) => p.name.toLowerCase() === productName.toLowerCase()
  );
}

/**
 * Get all products from catalog.
 */
export function getAllProducts(): LoanProduct[] {
  return [...catalog];
}
