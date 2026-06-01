# AI Loan Advisor Chatbot

An AI-powered financial advisor chatbot that provides personalized loan recommendations with EMI calculations, debt burden analysis, and responsible AI safeguards. Built with React, TypeScript, Express, and integrated with a production LLM API.

---

## Architecture

```
User
 │
 ▼
React Frontend (Vite + TypeScript + Tailwind CSS)
 │
 ├── LoanForm Component ─── Borrower Profile Input
 ├── ChatWindow Component ── Conversational AI Interface
 └── RecommendationCard ──── Structured Loan Output
 │
 ▼
Express Backend (Node.js + TypeScript)
 │
 ├── Recommendation Engine ── Rule-based Product Matching
 │     ├── EMI Calculator ──── Reducing Balance Formula
 │     ├── Debt Burden ──────── Income-to-EMI Ratio Analysis
 │     └── Product Catalog ──── JSON-based Product Data
 │
 ├── Hallucination Guard ──── Product Name Validation
 │
 └── LLM Service ────────── Prompt Engineering + API Call
       │
       ▼
 LLM Wrapper API (Provided Endpoint)
       │
       ▼
 Validated Response → UI
```

---

## Features

### Core
- **Borrower Profile Form** — Loan amount, monthly income, existing EMI, employment type, loan purpose, preferred tenure
- **AI Chat Interface** — Free-text conversational interaction with the LLM
- **Loan Recommendation Engine** — Rule-based product selection from the catalog
- **EMI Calculator** — Standard reducing balance formula with full breakdown
- **Debt Burden Analysis** — Ratio-based risk assessment (Healthy / Moderate / Risky)
- **Product Comparison Table** — Side-by-side EMI comparison across multiple tenures (12/24/36/48/60 months)

### AI & Responsible Practices
- **LLM Integration** — Uses the provided wrapper API with structured prompting
- **Hallucination Safeguards** — Validates LLM output against the product catalog; rejects invented products
- **Disclaimer** — Every response includes a responsible AI disclaimer
- **Fallback Responses** — Structured fallback when LLM API is unavailable

### Technical
- **Input Validation** — Zod schema validation on server, client-side validation on frontend
- **Input Sanitization** — XSS prevention with script tag and HTML entity stripping
- **Edge Case Handling** — Income = 0, loan > product limit, tenure = 0, invalid inputs
- **Responsive Design** — Mobile-first layout with glassmorphism dark theme
- **API Proxy** — Vite dev server proxies `/api` calls to Express backend

---

## EMI Formula

The EMI is calculated using the **standard reducing balance method**:

```
EMI = P × r × (1 + r)^n / ((1 + r)^n - 1)
```

Where:
- **P** = Principal loan amount
- **r** = Monthly interest rate = Annual Rate / 12 / 100
- **n** = Loan tenure in months

### Example

For ₹5,00,000 at 12% p.a. for 36 months:
- Monthly rate (r) = 12 / 12 / 100 = 0.01
- Factor = (1.01)^36 = 1.4308
- **EMI = 5,00,000 × 0.01 × 1.4308 / (1.4308 - 1) = ₹16,607**
- Total Repayment = ₹5,97,852
- Total Interest = ₹97,852

---

## Product Catalog

| Product | Interest Rate | Max Amount | Min Income | Tenure Range |
|---------|:---:|:---:|:---:|:---:|
| Personal Loan | 12% p.a. | ₹10,00,000 | ₹30,000/mo | 6–60 months |
| Salary Advance | 10% p.a. | ₹2,00,000 | ₹15,000/mo | 3–24 months |
| SME Loan | 14% p.a. | ₹25,00,000 | ₹50,000/mo | 12–84 months |

---

## Recommendation Logic

The recommendation engine applies a cascading rule set:

```
1. If employment = "Business" OR "Self-Employed"
   → Recommend SME Loan (if income ≥ ₹50,000)

2. If monthly income < ₹30,000
   → Recommend Salary Advance

3. If monthly income ≥ ₹30,000
   → Recommend Personal Loan

4. Fallback: Select any product matching income requirement
```

Additional validations:
- **Amount Cap**: If requested amount > product max, cap at product limit with warning
- **Tenure Bounds**: Adjusted to product's min/max tenure if out of range
- **Income Check**: Flag as ineligible if income < product's minimum requirement

---

## Debt Burden Analysis

```
Debt Ratio = (Existing EMI + New EMI) / Monthly Income × 100
```

| Ratio | Assessment | Action |
|:---:|---|---|
| < 40% | **Healthy** | Comfortable debt level, proceed with confidence |
| 40–60% | **Moderate** | Consider longer tenure or lower amount |
| > 60% | **Risky** | Strong recommendation to reduce loan or extend tenure |

---

## AI Prompt Strategy

### System Prompt Structure

The LLM receives a structured prompt with:

1. **Role Definition** — "You are a responsible AI Loan Advisor"
2. **Strict Rules** — Only catalog products, no approval guarantees, explain EMI, mention risks
3. **Borrower Profile** — All financial details
4. **Recommendation Engine Output** — Pre-computed EMI, product, debt burden
5. **Formatting Instructions** — Structured response format with disclaimer

### Why Pre-compute Before LLM?

The recommendation engine runs **before** the LLM call. This ensures:
- EMI calculations are mathematically correct (not LLM-generated)
- Product selection follows deterministic rules
- LLM only adds natural language explanation, not financial logic

---

## Hallucination Safeguards

### Problem
LLMs can invent products like "Super Gold Instant Loan" that don't exist in the catalog.

### Solution

1. **Pre-computation**: EMI and product selection happen in deterministic code, not in LLM
2. **Prompt Constraint**: System prompt explicitly lists valid products: `"You may ONLY recommend: Personal Loan, Salary Advance, SME Loan"`
3. **Output Validation**: Regex scan of LLM response for product-like names not in catalog
4. **Replacement**: Invalid product mentions are replaced with `[Product not available in catalog]`
5. **Fallback**: If LLM fails entirely, a structured fallback response is generated from the recommendation engine output

```typescript
// Hallucination detection
if (!catalog.includes(productName)) {
  reject or replace
}
```

---

## Security Considerations

| Concern | Implementation |
|---------|---------------|
| **Data Persistence** | Financial data is not persisted — session-only, in-memory |
| **Input Validation** | Zod schemas validate all inputs on the server |
| **Input Sanitization** | Script tags and HTML entities stripped from all string inputs |
| **API Key Storage** | LLM API token stored in `.env`, not committed to version control |
| **CORS** | Restricted to frontend origin only |
| **Helmet** | HTTP security headers enabled via Helmet middleware |
| **Session Isolation** | Each user gets a unique session ID (UUID v4) |
| **Future Auth** | Architecture supports JWT-based authentication (not implemented for prototype) |

---

## Quick Start

### Prerequisites
- Node.js ≥ 20
- npm

### Development

```bash
# Clone the repository
git clone <repository-url>
cd ai-loan-advisor

# Install dependencies
cd server && npm install && cd ..
cd client && npm install && cd ..

# Configure environment
cp server/.env.example server/.env
# Edit server/.env with your LLM API token

# Start backend (terminal 1)
cd server && npm run dev

# Start frontend (terminal 2)
cd client && npm run dev
```

- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:3001
- **Health Check**: http://localhost:3001/api/health

### Docker

```bash
docker compose up --build
```

Application available at http://localhost:3001

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/products` | Get product catalog |
| POST | `/api/recommend` | Get loan recommendation |
| POST | `/api/calculate-emi` | Calculate EMI |
| POST | `/api/compare` | Compare EMI across tenures |
| POST | `/api/chat` | AI chat with LLM integration |
| GET | `/api/health` | Health check |

---

## Project Structure

```
├── client/                    # React Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── LoanForm.tsx          # Borrower profile input form
│   │   │   ├── ChatWindow.tsx        # AI chat interface
│   │   │   └── RecommendationCard.tsx # Loan recommendation display
│   │   ├── services/
│   │   │   └── api.ts                # Backend API client
│   │   ├── types/
│   │   │   └── index.ts              # Shared TypeScript types
│   │   ├── App.tsx                   # Main application
│   │   ├── main.tsx                  # Entry point
│   │   └── index.css                 # Tailwind + custom design system
│   ├── index.html
│   └── vite.config.ts
│
├── server/                    # Express Backend
│   ├── src/
│   │   ├── services/
│   │   │   ├── emiService.ts          # EMI calculator
│   │   │   ├── recommendationService.ts # Product recommendation engine
│   │   │   └── llmService.ts          # LLM API integration
│   │   ├── middleware/
│   │   │   └── validation.ts          # Zod validation + sanitization
│   │   ├── routes/
│   │   │   └── api.ts                 # REST API routes
│   │   ├── data/
│   │   │   └── products.json          # Product catalog
│   │   ├── types/
│   │   │   └── index.ts               # TypeScript type definitions
│   │   └── server.ts                  # Express app entry point
│   └── .env
│
├── Dockerfile                 # Multi-stage production build
├── docker-compose.yml         # Container orchestration
└── README.md                  # This file
```

---

## Test Cases

### EMI Calculator

| Input | Expected Output |
|-------|----------------|
| ₹5,00,000 at 12% for 36 months | EMI = ₹16,607, Interest = ₹97,852 |
| ₹1,00,000 at 10% for 12 months | EMI = ₹8,792, Interest = ₹5,500 |
| ₹0 loan amount | Error: "Loan amount must be greater than zero" |
| Tenure = 0 | Error: "Invalid tenure" |

### Recommendation Engine

| Profile | Expected Product |
|---------|-----------------|
| Salaried, Income ₹70K | Personal Loan |
| Business, Income ₹80K | SME Loan |
| Salaried, Income ₹20K | Salary Advance |
| Freelancer, Income ₹40K | Personal Loan |

### Debt Burden

| Income | Existing EMI | New EMI | Ratio | Level |
|:---:|:---:|:---:|:---:|:---:|
| ₹70,000 | ₹10,000 | ₹16,607 | 38.0% | Healthy |
| ₹50,000 | ₹15,000 | ₹12,000 | 54.0% | Moderate |
| ₹30,000 | ₹15,000 | ₹10,000 | 83.3% | Risky |

### Edge Cases

| Scenario | Expected Behavior |
|----------|-------------------|
| Income = 0 | Error: "Unable to evaluate eligibility" |
| Loan > product max | Cap at max with warning |
| Tenure < product min | Adjust to min with warning |
| LLM API timeout | Fallback structured response |
| Hallucinated product | Replaced with warning tag |

### Hallucination Safeguard

| LLM Output | Action |
|-------------|--------|
| "Personal Loan" | ✅ Pass — valid catalog product |
| "Super Gold Instant Loan" | ❌ Reject — not in catalog, replace with warning |
| "Salary Advance" | ✅ Pass — valid catalog product |

---

## Assumptions

1. **No persistent storage** — Financial data is kept in-memory per session only
2. **Single-user prototype** — No user authentication or multi-user session management
3. **Product catalog is static** — Products are loaded from a JSON file, not a database
4. **LLM API availability** — Fallback responses handle API downtime gracefully
5. **Indian currency format** — All amounts displayed in INR (₹) with Indian number formatting
6. **Browser support** — Modern browsers with ES2020+ support

---

## Future Improvements

1. **JWT Authentication** — User login with secure token-based sessions
2. **Multi-turn Context** — Maintain conversation history across multiple exchanges
3. **Database Integration** — PostgreSQL for user profiles, chat history, and analytics
4. **Rate Limiting** — Protect API endpoints from abuse
5. **Downloadable Summary** — PDF export of loan recommendations
6. **Voice Input** — Speech-to-text for accessibility
7. **Multilingual Support** — Hindi, Tamil, and other regional languages
8. **A/B Testing** — Compare different recommendation strategies
9. **Analytics Dashboard** — Track common loan queries, conversion rates
10. **Automated Testing** — Jest unit tests for all services + Cypress E2E tests

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19, TypeScript, Tailwind CSS v4, Vite |
| **Backend** | Node.js 20, Express, TypeScript |
| **Validation** | Zod |
| **AI** | LLM Wrapper API (provided endpoint) |
| **Data** | JSON files (no database) |
| **Containerization** | Docker, Docker Compose |
| **Security** | Helmet, CORS, Input Sanitization |
