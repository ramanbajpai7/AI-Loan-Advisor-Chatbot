import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { recommendProduct, getAllProducts } from '../services/recommendationService';
import { calculateEMI, generateEMIComparison } from '../services/emiService';
import { generateAdvisorResponse, handleGeneralChat } from '../services/llmService';
import { validate, chatRequestSchema, borrowerProfileSchema, sanitizeInput } from '../middleware/validation';
import { BorrowerProfile, ChatRequest } from '../types';

const router = Router();

// ── GET /api/products ──
// Returns the full product catalog
router.get('/products', (_req: Request, res: Response) => {
  res.json({ success: true, data: getAllProducts() });
});

// ── POST /api/recommend ──
// Generate a loan recommendation based on borrower profile
router.post(
  '/recommend',
  sanitizeInput,
  validate(borrowerProfileSchema),
  (req: Request, res: Response) => {
    try {
      const profile: BorrowerProfile = req.body;
      const recommendation = recommendProduct(profile);
      res.json({ success: true, data: recommendation });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }
);

// ── POST /api/calculate-emi ──
// Calculate EMI for given parameters
router.post('/calculate-emi', (req: Request, res: Response) => {
  try {
    const { amount, rate, tenure } = req.body;
    if (!amount || !rate || !tenure) {
      res.status(400).json({
        success: false,
        error: 'Missing required fields: amount, rate, tenure',
      });
      return;
    }
    const result = calculateEMI(amount, rate, tenure);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// ── POST /api/compare ──
// Compare EMI across multiple tenures
router.post('/compare', (req: Request, res: Response) => {
  try {
    const { amount, rate, tenures } = req.body;
    if (!amount || !rate || !tenures || !Array.isArray(tenures)) {
      res.status(400).json({
        success: false,
        error: 'Missing required fields: amount, rate, tenures (array)',
      });
      return;
    }
    const comparison = generateEMIComparison(amount, rate, tenures);
    res.json({ success: true, data: comparison });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// ── POST /api/chat ──
// Main chat endpoint with LLM integration
router.post(
  '/chat',
  sanitizeInput,
  validate(chatRequestSchema),
  async (req: Request, res: Response) => {
    try {
      const { message, borrowerProfile, sessionId: existingSessionId }: ChatRequest = req.body;
      const sessionId = existingSessionId || uuidv4();

      let reply: string;

      if (borrowerProfile) {
        // Full profile available — generate recommendation + LLM response
        const recommendation = recommendProduct(borrowerProfile);
        reply = await generateAdvisorResponse(
          message,
          borrowerProfile,
          recommendation,
          sessionId
        );
        res.json({
          success: true,
          data: {
            reply,
            recommendation,
            sessionId,
          },
        });
      } else {
        // No profile — general chat mode
        reply = await handleGeneralChat(message, sessionId);
        res.json({
          success: true,
          data: {
            reply,
            sessionId,
          },
        });
      }
    } catch (error: any) {
      console.error('Chat error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to process your request. Please try again.',
      });
    }
  }
);

// ── GET /api/health ──
router.get('/health', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
    },
  });
});

export default router;
