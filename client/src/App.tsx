import { useState, useCallback } from 'react';
import LoanForm from './components/LoanForm';
import ChatWindow from './components/ChatWindow';
import RecommendationCard from './components/RecommendationCard';
import { sendChatMessage, getRecommendation } from './services/api';
import { BorrowerProfile, ChatMessage, RecommendationResult } from './types';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [recommendation, setRecommendation] = useState<RecommendationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string>('');
  const [currentProfile, setCurrentProfile] = useState<BorrowerProfile | null>(null);

  // Handle form submission → get recommendation + AI response
  const handleFormSubmit = useCallback(async (profile: BorrowerProfile) => {
    setIsLoading(true);
    setCurrentProfile(profile);

    // Add user message summarizing the profile
    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: `I need ${formatCurrency(profile.loanAmount)} for ${profile.loanPurpose}.\nIncome: ${formatCurrency(profile.monthlyIncome)}/month\nExisting EMI: ${formatCurrency(profile.existingEMI)}\nEmployment: ${profile.employmentType}\nPreferred tenure: ${profile.preferredTenure} months`,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      // Get recommendation from backend
      const rec = await getRecommendation(profile);
      setRecommendation(rec);

      // Get AI chat response
      const chatResponse = await sendChatMessage(
        `Analyze my loan request: ${formatCurrency(profile.loanAmount)} for ${profile.loanPurpose}. Income: ${formatCurrency(profile.monthlyIncome)}/month, existing EMI: ${formatCurrency(profile.existingEMI)}, employment: ${profile.employmentType}, preferred tenure: ${profile.preferredTenure} months.`,
        profile,
        sessionId
      );

      setSessionId(chatResponse.sessionId);

      const botMsg: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: chatResponse.reply,
        timestamp: new Date(),
        recommendation: chatResponse.recommendation || rec,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (error: any) {
      const errorMsg: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: `I apologize, but I encountered an issue processing your request. Please try again.\n\nError: ${error.message}\n\n**Disclaimer:** This recommendation is informational only. Loan approval depends on lender verification, underwriting, and policy checks.`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  // Handle free-text chat messages
  const handleChatMessage = useCallback(async (message: string) => {
    setIsLoading(true);

    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: message,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const chatResponse = await sendChatMessage(
        message,
        currentProfile || undefined,
        sessionId
      );

      setSessionId(chatResponse.sessionId);

      if (chatResponse.recommendation) {
        setRecommendation(chatResponse.recommendation);
      }

      const botMsg: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: chatResponse.reply,
        timestamp: new Date(),
        recommendation: chatResponse.recommendation,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (error: any) {
      const errorMsg: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: `Sorry, I couldn't process your message. Please try again.\n\n**Disclaimer:** This recommendation is informational only. Loan approval depends on lender verification, underwriting, and policy checks.`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  }, [sessionId, currentProfile]);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-primary-500/10 bg-surface-900/30 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-purple-500 flex items-center justify-center shadow-lg shadow-primary-500/20">
              <span className="text-white font-bold text-lg">₹</span>
            </div>
            <div>
              <h1 className="text-base font-bold text-white tracking-tight">AI Loan Advisor</h1>
              <p className="text-[10px] text-surface-200/50 font-medium">Responsible AI-Powered Financial Guidance</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
            <span className="text-[10px] text-surface-200/50 font-medium">AI Online</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Panel: Loan Form */}
          <aside className="lg:col-span-4">
            <div className="glass-card p-5 sticky top-20">
              <LoanForm onSubmit={handleFormSubmit} isLoading={isLoading} />
            </div>
          </aside>

          {/* Right Panel: Chat + Recommendation */}
          <section className="lg:col-span-8 space-y-6">
            {/* Chat Window */}
            <div className="glass-card p-5">
              <ChatWindow
                messages={messages}
                onSendMessage={handleChatMessage}
                isLoading={isLoading}
              />
            </div>

            {/* Recommendation Card */}
            {recommendation && (
              <div className="glass-card p-5">
                <RecommendationCard recommendation={recommendation} />
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-primary-500/10 bg-surface-900/20 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 text-center">
          <p className="text-[10px] text-surface-200/30">
            AI Loan Advisor v1.0 — Built with responsible AI practices.
            Recommendations are informational only and do not constitute financial advice.
          </p>
        </div>
      </footer>
    </div>
  );
}

function formatCurrency(amount: number): string {
  return '₹' + amount.toLocaleString('en-IN');
}
