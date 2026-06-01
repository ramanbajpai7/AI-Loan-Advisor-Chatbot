import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../types';

interface ChatWindowProps {
  messages: ChatMessage[];
  onSendMessage: (message: string) => void;
  isLoading: boolean;
}

export default function ChatWindow({ messages, onSendMessage, isLoading }: ChatWindowProps) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setInput('');
  }

  function formatMessage(content: string): React.ReactNode {
    // Parse markdown-style bold text and line breaks
    const lines = content.split('\n');
    return lines.map((line, i) => {
      const parts = line.split(/(\*\*[^*]+\*\*)/g);
      return (
        <React.Fragment key={i}>
          {parts.map((part, j) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return <strong key={j} className="text-primary-300 font-semibold">{part.slice(2, -2)}</strong>;
            }
            // Handle bullet points
            if (part.startsWith('- ')) {
              return <span key={j} className="ml-2">{part}</span>;
            }
            return <span key={j}>{part}</span>;
          })}
          {i < lines.length - 1 && <br />}
        </React.Fragment>
      );
    });
  }

  return (
    <div className="flex flex-col h-full">
      <div className="section-header">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
        AI Advisor Chat
      </div>

      {/* Messages Area */}
      <div
        id="chat-messages"
        className="flex-1 overflow-y-auto space-y-3 mb-4 min-h-[300px] max-h-[500px] pr-1"
      >
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center opacity-50 py-12">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="text-primary-400 mb-3">
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
            </svg>
            <p className="text-sm font-medium text-surface-200">Ask me about loans</p>
            <p className="text-xs text-surface-200/60 mt-1 max-w-[240px]">
              Fill in your profile and click "Get AI Recommendation", or just type a message below.
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-bot'}>
              <div className="text-sm leading-relaxed whitespace-pre-wrap">
                {formatMessage(msg.content)}
              </div>
              <div className={`text-[10px] mt-2 ${msg.role === 'user' ? 'text-primary-200/60' : 'text-surface-200/40'}`}>
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="chat-bubble-bot">
              <div className="typing-indicator flex items-center gap-1">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={handleSend} className="flex gap-2">
        <input
          ref={inputRef}
          id="chat-input"
          type="text"
          className="input-field flex-1"
          placeholder="Ask about loans, EMI, or eligibility..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          maxLength={2000}
        />
        <button
          type="submit"
          id="chat-send"
          className="btn-primary px-4"
          disabled={isLoading || !input.trim()}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 2L11 13"/><path d="M22 2L15 22l-4-9-9-4z"/>
          </svg>
        </button>
      </form>
    </div>
  );
}
