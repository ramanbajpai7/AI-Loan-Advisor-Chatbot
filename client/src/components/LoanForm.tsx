import React, { useState } from 'react';
import { BorrowerProfile } from '../types';

interface LoanFormProps {
  onSubmit: (profile: BorrowerProfile) => void;
  isLoading: boolean;
}

const EMPLOYMENT_TYPES = ['Salaried', 'Business', 'Self-Employed', 'Freelancer'] as const;
const LOAN_PURPOSES = [
  'Home Renovation',
  'Education',
  'Medical Emergency',
  'Wedding',
  'Debt Consolidation',
  'Business Expansion',
  'Travel',
  'Vehicle Purchase',
  'Other',
];

export default function LoanForm({ onSubmit, isLoading }: LoanFormProps) {
  const [form, setForm] = useState({
    loanAmount: '',
    monthlyIncome: '',
    existingEMI: '0',
    employmentType: 'Salaried' as BorrowerProfile['employmentType'],
    loanPurpose: 'Home Renovation',
    preferredTenure: '36',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate(): boolean {
    const e: Record<string, string> = {};

    const amount = Number(form.loanAmount);
    const income = Number(form.monthlyIncome);
    const emi = Number(form.existingEMI);
    const tenure = Number(form.preferredTenure);

    if (!amount || amount <= 0) e.loanAmount = 'Enter a valid loan amount';
    if (amount > 2500000) e.loanAmount = 'Maximum loan amount is ₹25,00,000';
    if (!income || income <= 0) e.monthlyIncome = 'Enter a valid monthly income';
    if (emi < 0) e.existingEMI = 'EMI cannot be negative';
    if (!tenure || tenure <= 0) e.preferredTenure = 'Enter a valid tenure';
    if (tenure > 84) e.preferredTenure = 'Maximum tenure is 84 months';

    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      loanAmount: Number(form.loanAmount),
      monthlyIncome: Number(form.monthlyIncome),
      existingEMI: Number(form.existingEMI),
      employmentType: form.employmentType,
      loanPurpose: form.loanPurpose,
      preferredTenure: Number(form.preferredTenure),
    });
  }

  function updateField(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  }

  return (
    <form onSubmit={handleSubmit} id="loan-form" className="space-y-4">
      <div className="section-header">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21V5a2 2 0 00-2-2H6a2 2 0 00-2 2v16"/><path d="M12 12h.01"/><path d="M12 16h.01"/><path d="M8 12h.01"/><path d="M8 16h.01"/><path d="M16 12h.01"/><path d="M16 16h.01"/><path d="M2 21h20"/></svg>
        Borrower Profile
      </div>

      {/* Loan Amount */}
      <div>
        <label htmlFor="loanAmount" className="input-label">Loan Amount (₹)</label>
        <input
          id="loanAmount"
          type="number"
          className="input-field"
          placeholder="e.g. 500000"
          value={form.loanAmount}
          onChange={(e) => updateField('loanAmount', e.target.value)}
        />
        {errors.loanAmount && <p className="text-red-400 text-xs mt-1">{errors.loanAmount}</p>}
      </div>

      {/* Monthly Income */}
      <div>
        <label htmlFor="monthlyIncome" className="input-label">Monthly Income (₹)</label>
        <input
          id="monthlyIncome"
          type="number"
          className="input-field"
          placeholder="e.g. 70000"
          value={form.monthlyIncome}
          onChange={(e) => updateField('monthlyIncome', e.target.value)}
        />
        {errors.monthlyIncome && <p className="text-red-400 text-xs mt-1">{errors.monthlyIncome}</p>}
      </div>

      {/* Existing EMI */}
      <div>
        <label htmlFor="existingEMI" className="input-label">Existing Monthly EMI (₹)</label>
        <input
          id="existingEMI"
          type="number"
          className="input-field"
          placeholder="e.g. 10000"
          value={form.existingEMI}
          onChange={(e) => updateField('existingEMI', e.target.value)}
        />
        {errors.existingEMI && <p className="text-red-400 text-xs mt-1">{errors.existingEMI}</p>}
      </div>

      {/* Employment Type */}
      <div>
        <label htmlFor="employmentType" className="input-label">Employment Type</label>
        <select
          id="employmentType"
          className="input-field"
          value={form.employmentType}
          onChange={(e) => updateField('employmentType', e.target.value)}
        >
          {EMPLOYMENT_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      {/* Loan Purpose */}
      <div>
        <label htmlFor="loanPurpose" className="input-label">Loan Purpose</label>
        <select
          id="loanPurpose"
          className="input-field"
          value={form.loanPurpose}
          onChange={(e) => updateField('loanPurpose', e.target.value)}
        >
          {LOAN_PURPOSES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>

      {/* Preferred Tenure */}
      <div>
        <label htmlFor="preferredTenure" className="input-label">Preferred Tenure (months)</label>
        <input
          id="preferredTenure"
          type="number"
          className="input-field"
          placeholder="e.g. 36"
          value={form.preferredTenure}
          onChange={(e) => updateField('preferredTenure', e.target.value)}
        />
        {errors.preferredTenure && <p className="text-red-400 text-xs mt-1">{errors.preferredTenure}</p>}
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        id="submit-profile"
        className="btn-primary w-full flex items-center justify-center gap-2"
        disabled={isLoading}
      >
        {isLoading ? (
          <>
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Analyzing...
          </>
        ) : (
          <>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 2L11 13"/><path d="M22 2L15 22l-4-9-9-4z"/></svg>
            Get AI Recommendation
          </>
        )}
      </button>
    </form>
  );
}
