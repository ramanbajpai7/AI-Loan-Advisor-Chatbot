import { RecommendationResult, EMIResult } from '../types';
import { useState, useEffect } from 'react';
import { compareEMI } from '../services/api';

interface RecommendationCardProps {
  recommendation: RecommendationResult;
}

function formatCurrency(amount: number): string {
  return '₹' + amount.toLocaleString('en-IN');
}

function getRiskBadgeClass(level: string): string {
  switch (level) {
    case 'Healthy': return 'badge-healthy';
    case 'Moderate': return 'badge-moderate';
    case 'Risky': return 'badge-risky';
    default: return 'badge-moderate';
  }
}

function getRiskIcon(level: string): string {
  switch (level) {
    case 'Healthy': return '✓';
    case 'Moderate': return '⚠';
    case 'Risky': return '✕';
    default: return '⚠';
  }
}

export default function RecommendationCard({ recommendation }: RecommendationCardProps) {
  const { product, emi, debtBurden, eligible, reasons, warnings } = recommendation;
  const [comparison, setComparison] = useState<EMIResult[] | null>(null);
  const [showComparison, setShowComparison] = useState(false);

  useEffect(() => {
    // Fetch comparison data when component mounts
    const tenures = [12, 24, 36, 48, 60];
    compareEMI(emi.totalRepayment - emi.totalInterest, product.interestRate, tenures)
      .then(setComparison)
      .catch(() => setComparison(null));
  }, [emi, product]);

  return (
    <div className="animate-fade-in-up space-y-4">
      <div className="section-header">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="2" y="3" width="20" height="14" rx="2"/><path d="M2 10h20"/>
        </svg>
        Loan Recommendation
      </div>

      {/* Product Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 id="recommended-product" className="text-xl font-bold text-white">{product.name}</h3>
          <p className="text-xs text-surface-200/60 mt-1">{product.description}</p>
        </div>
        <div className={`px-3 py-1 rounded-full text-xs font-bold ${getRiskBadgeClass(debtBurden.level)}`}>
          {getRiskIcon(debtBurden.level)} {debtBurden.level}
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-surface-900/40 rounded-xl p-3 text-center">
          <div className="text-[10px] uppercase tracking-wider text-surface-200/50 font-semibold mb-1">Monthly EMI</div>
          <div id="emi-amount" className="text-lg font-bold text-primary-400">{formatCurrency(emi.emi)}</div>
        </div>
        <div className="bg-surface-900/40 rounded-xl p-3 text-center">
          <div className="text-[10px] uppercase tracking-wider text-surface-200/50 font-semibold mb-1">Interest Rate</div>
          <div id="interest-rate" className="text-lg font-bold text-white">{emi.interestRate}%</div>
          <div className="text-[10px] text-surface-200/40">per annum</div>
        </div>
        <div className="bg-surface-900/40 rounded-xl p-3 text-center">
          <div className="text-[10px] uppercase tracking-wider text-surface-200/50 font-semibold mb-1">Total Interest</div>
          <div id="total-interest" className="text-lg font-bold text-warning">{formatCurrency(emi.totalInterest)}</div>
        </div>
        <div className="bg-surface-900/40 rounded-xl p-3 text-center">
          <div className="text-[10px] uppercase tracking-wider text-surface-200/50 font-semibold mb-1">Total Repayment</div>
          <div id="total-repayment" className="text-lg font-bold text-white">{formatCurrency(emi.totalRepayment)}</div>
          <div className="text-[10px] text-surface-200/40">{emi.tenure} months</div>
        </div>
      </div>

      {/* Debt Burden Analysis */}
      <div className="bg-surface-900/30 rounded-xl p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-surface-200/70 uppercase tracking-wider">Debt Burden Ratio</span>
          <span className={`text-sm font-bold ${
            debtBurden.level === 'Healthy' ? 'text-success' :
            debtBurden.level === 'Moderate' ? 'text-warning' : 'text-danger'
          }`}>
            {debtBurden.ratio}%
          </span>
        </div>
        {/* Progress Bar */}
        <div className="w-full h-2 bg-surface-800 rounded-full overflow-hidden mb-2">
          <div
            className={`h-full rounded-full transition-all duration-1000 ease-out ${
              debtBurden.level === 'Healthy' ? 'bg-success' :
              debtBurden.level === 'Moderate' ? 'bg-warning' : 'bg-danger'
            }`}
            style={{ width: `${Math.min(debtBurden.ratio, 100)}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-surface-200/40">
          <span>0%</span>
          <span>40% Safe</span>
          <span>60% Moderate</span>
          <span>100%</span>
        </div>
        <p className="text-xs text-surface-200/70 mt-2">{debtBurden.message}</p>
      </div>

      {/* Reasons */}
      {reasons.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-success mb-2 uppercase tracking-wider">Why this product?</h4>
          <ul className="space-y-1">
            {reasons.map((r, i) => (
              <li key={i} className="text-xs text-surface-200/70 flex items-start gap-2">
                <span className="text-success mt-0.5">✓</span>
                {r}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Warnings */}
      {warnings.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-warning mb-2 uppercase tracking-wider">Important Notes</h4>
          <ul className="space-y-1">
            {warnings.map((w, i) => (
              <li key={i} className="text-xs text-surface-200/70 flex items-start gap-2">
                <span className="text-warning mt-0.5">⚠</span>
                {w}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Eligibility */}
      {!eligible && (
        <div className="bg-danger/10 border border-danger/20 rounded-xl p-3">
          <p className="text-xs text-danger font-medium">
            ⚠ Your income does not meet the minimum requirement for this product.
            Please consider a lower loan amount or alternative products.
          </p>
        </div>
      )}

      {/* Product Comparison Toggle */}
      <button
        id="toggle-comparison"
        onClick={() => setShowComparison(!showComparison)}
        className="text-xs text-primary-400 hover:text-primary-300 font-medium flex items-center gap-1 transition-colors"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          className={`transition-transform ${showComparison ? 'rotate-180' : ''}`}>
          <path d="M6 9l6 6 6-6"/>
        </svg>
        {showComparison ? 'Hide' : 'Show'} Tenure Comparison
      </button>

      {/* Comparison Table */}
      {showComparison && comparison && (
        <div className="animate-fade-in-up overflow-x-auto">
          <table className="comparison-table">
            <thead>
              <tr>
                <th>Tenure</th>
                <th>Monthly EMI</th>
                <th>Total Interest</th>
                <th>Total Repayment</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((c) => (
                <tr key={c.tenure} className={c.tenure === emi.tenure ? 'bg-primary-500/10' : ''}>
                  <td className="font-medium text-white">
                    {c.tenure} months
                    {c.tenure === emi.tenure && (
                      <span className="ml-2 text-[10px] text-primary-400 font-bold">SELECTED</span>
                    )}
                  </td>
                  <td className="text-primary-300 font-semibold">{formatCurrency(c.emi)}</td>
                  <td className="text-warning">{formatCurrency(c.totalInterest)}</td>
                  <td>{formatCurrency(c.totalRepayment)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Disclaimer */}
      <div className="disclaimer-box" id="disclaimer">
        <strong>⚠ Disclaimer:</strong> This recommendation is informational only. Loan approval depends on lender verification, underwriting, and policy checks.
      </div>
    </div>
  );
}
