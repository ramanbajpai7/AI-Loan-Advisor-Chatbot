import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

/**
 * Borrower profile validation schema.
 */
export const borrowerProfileSchema = z.object({
  loanAmount: z.number().positive('Loan amount must be greater than zero'),
  monthlyIncome: z.number().positive('Monthly income must be greater than zero'),
  existingEMI: z.number().min(0, 'Existing EMI cannot be negative'),
  employmentType: z.enum(['Salaried', 'Business', 'Self-Employed', 'Freelancer']),
  loanPurpose: z.string().min(1, 'Loan purpose is required').max(200),
  preferredTenure: z.number().int().positive('Tenure must be a positive integer'),
});

/**
 * Chat request validation schema.
 */
export const chatRequestSchema = z.object({
  message: z.string().min(1, 'Message cannot be empty').max(2000),
  borrowerProfile: borrowerProfileSchema.optional(),
  sessionId: z.string().optional(),
});

/**
 * Validation middleware factory.
 */
export function validate(schema: z.ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const errors = result.error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      }));
      res.status(400).json({
        success: false,
        error: 'Validation failed',
        errors,
      });
      return;
    }
    req.body = result.data;
    next();
  };
}

/**
 * Input sanitization middleware — strip scripts, trim whitespace.
 */
export function sanitizeInput(req: Request, _res: Response, next: NextFunction): void {
  if (req.body && typeof req.body === 'object') {
    for (const key of Object.keys(req.body)) {
      if (typeof req.body[key] === 'string') {
        req.body[key] = req.body[key]
          .trim()
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
          .replace(/[<>]/g, '');
      }
    }
  }
  next();
}
