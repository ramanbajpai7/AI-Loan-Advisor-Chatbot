import { LLMRequest, LLMResponse, RecommendationResult, BorrowerProfile } from '../types';
import { isValidCatalogProduct, getAllProducts } from './recommendationService';
import { v4 as uuidv4 } from 'uuid';

const LLM_API_URL = process.env.LLM_API_URL || 'https://llm-wrapper-741152993481.asia-south1.run.app/llm/query';
const LLM_API_TOKEN = process.env.LLM_API_TOKEN || '';

/**
 * Build the system prompt for the LLM with all context needed.
 */
function buildSystemPrompt(
  profile: BorrowerProfile,
  recommendation: RecommendationResult
): string {
  const catalogNames = getAllProducts().map((p) => p.name).join(', ');

  return `You are a responsible AI Loan Advisor for a financial institution.

STRICT RULES:
- You may ONLY recommend products from this catalog: ${catalogNames}
- NEVER invent or suggest products not in the catalog.
- NEVER guarantee loan approval.
- Always explain EMI calculations clearly.
- Mention financial risks when debt burden is moderate or high.
- Always include the disclaimer at the end.

BORROWER PROFILE:
- Monthly Income: ₹${profile.monthlyIncome.toLocaleString('en-IN')}
- Existing EMI: ₹${profile.existingEMI.toLocaleString('en-IN')}
- Requested Loan Amount: ₹${profile.loanAmount.toLocaleString('en-IN')}
- Employment Type: ${profile.employmentType}
- Loan Purpose: ${profile.loanPurpose}
- Preferred Tenure: ${profile.preferredTenure} months

RECOMMENDATION ENGINE OUTPUT:
- Recommended Product: ${recommendation.product.name}
- Interest Rate: ${recommendation.product.interestRate}% p.a.
- Estimated Monthly EMI: ₹${recommendation.emi.emi.toLocaleString('en-IN')}
- Total Interest: ₹${recommendation.emi.totalInterest.toLocaleString('en-IN')}
- Total Repayment: ₹${recommendation.emi.totalRepayment.toLocaleString('en-IN')}
- Tenure: ${recommendation.emi.tenure} months
- Debt Burden Ratio: ${recommendation.debtBurden.ratio}% (${recommendation.debtBurden.level})
- Eligible: ${recommendation.eligible ? 'Yes' : 'No'}
${recommendation.warnings.length > 0 ? `- Warnings: ${recommendation.warnings.join('; ')}` : ''}

Please provide a clear, concise, and helpful response to the borrower. Format with:
1. Recommended Product name
2. EMI breakdown
3. Debt burden assessment
4. Any applicable warnings/risks
5. Disclaimer: "This recommendation is informational only. Loan approval depends on lender verification, underwriting, and policy checks."`;
}

/**
 * Call the LLM wrapper API.
 */
async function callLLMAPI(prompt: string, sessionId: string): Promise<string> {
  const requestBody: LLMRequest = {
    prompt,
    metadata: {
      client: 'ai-loan-advisor',
      traceId: uuidv4(),
      sessionId,
    },
  };

  try {
    const response = await fetch(LLM_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${LLM_API_TOKEN}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`LLM API error (${response.status}): ${errorText}`);
      throw new Error(`LLM API returned status ${response.status}`);
    }

    const data: LLMResponse = await response.json();
    return data.response || data.text || data.content || 'No response from AI advisor.';
  } catch (error) {
    console.error('LLM API call failed:', error);
    throw error;
  }
}

/**
 * Validate LLM response for hallucinated products.
 * Returns the cleaned response or a fallback.
 */
function validateLLMResponse(response: string): string {
  const validProducts = getAllProducts().map((p) => p.name.toLowerCase());

  // Check for mentions of product-like names that aren't in catalog
  const productPatterns = [
    /(?:recommend|suggest|offer|consider)\s+(?:a\s+|the\s+)?([A-Z][A-Za-z\s]+(?:Loan|Advance|Credit|Finance))/gi,
  ];

  for (const pattern of productPatterns) {
    let match;
    while ((match = pattern.exec(response)) !== null) {
      const mentionedProduct = match[1].trim().toLowerCase();
      if (!validProducts.some((vp) => mentionedProduct.includes(vp))) {
        console.warn(`Hallucination detected: "${match[1]}" is not in the product catalog.`);
        return response.replace(
          match[1],
          '[Product not available in catalog]'
        );
      }
    }
  }

  return response;
}

/**
 * Generate AI advisor response using the LLM API.
 */
export async function generateAdvisorResponse(
  userMessage: string,
  profile: BorrowerProfile,
  recommendation: RecommendationResult,
  sessionId: string
): Promise<string> {
  const systemPrompt = buildSystemPrompt(profile, recommendation);
  const fullPrompt = `${systemPrompt}\n\nUser message: "${userMessage}"`;

  try {
    const rawResponse = await callLLMAPI(fullPrompt, sessionId);
    return validateLLMResponse(rawResponse);
  } catch (error) {
    // Fallback: Generate a structured response without LLM
    return generateFallbackResponse(recommendation);
  }
}

/**
 * Fallback response when LLM is unavailable.
 */
function generateFallbackResponse(recommendation: RecommendationResult): string {
  const { product, emi, debtBurden, warnings } = recommendation;

  let response = `**Recommended Product: ${product.name}**\n\n`;
  response += `**EMI Breakdown:**\n`;
  response += `- Monthly EMI: ₹${emi.emi.toLocaleString('en-IN')}\n`;
  response += `- Interest Rate: ${emi.interestRate}% p.a.\n`;
  response += `- Total Interest: ₹${emi.totalInterest.toLocaleString('en-IN')}\n`;
  response += `- Total Repayment: ₹${emi.totalRepayment.toLocaleString('en-IN')}\n`;
  response += `- Tenure: ${emi.tenure} months\n\n`;

  response += `**Risk Assessment:** ${debtBurden.level} (${debtBurden.ratio}%)\n`;
  response += `${debtBurden.message}\n\n`;

  if (warnings.length > 0) {
    response += `**Warnings:**\n`;
    warnings.forEach((w) => (response += `- ${w}\n`));
    response += '\n';
  }

  response += `**Disclaimer:** This recommendation is informational only. Loan approval depends on lender verification, underwriting, and policy checks.`;

  return response;
}

/**
 * Handle general chat without a complete borrower profile.
 */
export async function handleGeneralChat(
  userMessage: string,
  sessionId: string
): Promise<string> {
  const catalogInfo = getAllProducts()
    .map((p) => `- ${p.name}: ${p.interestRate}% p.a., up to ₹${p.maxAmount.toLocaleString('en-IN')}, min income ₹${p.minIncome.toLocaleString('en-IN')}/month`)
    .join('\n');

  const prompt = `You are a responsible AI Loan Advisor. You can only recommend products from this catalog:
${catalogInfo}

RULES:
- Only recommend products from the above catalog.
- Never guarantee approval.
- Always include: "Disclaimer: This recommendation is informational only. Loan approval depends on lender verification, underwriting, and policy checks."

User: "${userMessage}"

Respond helpfully. If the user provides financial details, analyze them. If not, ask clarifying questions about their income, loan amount, purpose, and employment type.`;

  try {
    const rawResponse = await callLLMAPI(prompt, sessionId);
    return validateLLMResponse(rawResponse);
  } catch (error) {
    return `I'd be happy to help you explore loan options. Our available products are:\n\n${catalogInfo}\n\nPlease share your monthly income, desired loan amount, employment type, and preferred tenure so I can provide a personalized recommendation.\n\n**Disclaimer:** This recommendation is informational only. Loan approval depends on lender verification, underwriting, and policy checks.`;
  }
}
