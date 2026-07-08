import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, Send, Loader2, Bot, User, Trash2, ArrowRight } from 'lucide-react';
import { ChatMessage } from '../types';

export default function InvoiceBuddyChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'model',
      text: "Hello! I'm ZAR Invoice Buddy, your South African business & invoicing advisor. 🇿🇦\n\nI can help you:\n- Suggest fair hourly rates or service fees in South African Rands (ZAR).\n- Understand the necessary contents for an official SARS Tax Invoice.\n- Learn how to format and structure line items professionally.\n\nAsk me anything!",
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const threadEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: textToSend,
      timestamp: new Date()
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setLoading(true);

    try {
      const chatHistory = [...messages, userMsg].map(m => ({
        role: m.role,
        text: m.text
      }));

      const response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: chatHistory })
      });

      if (!response.ok) {
        throw new Error('Failed to communicate with ZAR Invoice Buddy.');
      }

      const data = await response.json();
      
      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'model',
        text: data.text,
        timestamp: new Date()
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error('Chat failed:', err);
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'model',
        text: "I apologize, but I encountered an error communicating with the backend. Please check your network or try again.",
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = () => {
    setMessages([
      {
        id: 'welcome-msg',
        role: 'model',
        text: "Hello! I'm ZAR Invoice Buddy, your South African business & invoicing advisor. 🇿🇦\n\nI can help you:\n- Suggest fair hourly rates or service fees in South African Rands (ZAR).\n- Understand the necessary contents for an official SARS Tax Invoice.\n- Learn how to format and structure line items professionally.\n\nAsk me anything!",
        timestamp: new Date()
      }
    ]);
  };

  const promptSuggestions = [
    "What must be written on a valid SARS Tax Invoice?",
    "Suggest a fair hourly rate for a freelance developer in Johannesburg.",
    "How does South African VAT work on invoices?",
    "Draft a professional thank you note for a ZAR invoice email."
  ];

  return (
    <div id="invoice-buddy-chat" className="bg-[#0F0F11] rounded-2xl border border-slate-800 shadow-lg overflow-hidden flex flex-col h-[520px]">
      
      {/* Chat Header */}
      <div className="bg-[#0A0A0B] border-b border-slate-800 p-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-950/40 border border-indigo-500/20 rounded-xl text-indigo-400">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-serif tracking-wide text-white">ZAR Invoice Buddy</h3>
            <span className="text-[10px] text-indigo-400 font-semibold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-ping inline-block" />
              Gemini Powered Co-Pilot
            </span>
          </div>
        </div>

        <button
          onClick={handleClearHistory}
          className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-white transition cursor-pointer"
          title="Clear Chat History"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Message Thread */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#0A0A0B]/20">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex items-start gap-2.5 ${m.role === 'user' ? 'justify-end' : ''}`}
          >
            {m.role !== 'user' && (
              <div className="p-1.5 bg-indigo-950/40 border border-indigo-500/20 rounded-lg text-indigo-400 mt-1">
                <Bot className="w-4 h-4" />
              </div>
            )}

            <div className={`max-w-[80%] rounded-2xl p-3 text-xs leading-relaxed ${
              m.role === 'user'
                ? 'bg-indigo-600 text-white font-medium rounded-tr-none'
                : 'bg-slate-900 border border-slate-800/80 text-slate-300 shadow-sm rounded-tl-none whitespace-pre-wrap'
            }`}>
              {m.text}
            </div>

            {m.role === 'user' && (
              <div className="p-1.5 bg-slate-800 rounded-lg text-slate-400 mt-1">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-start gap-2.5">
            <div className="p-1.5 bg-indigo-950/40 border border-indigo-500/20 rounded-lg text-indigo-400 mt-1">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-[#0F0F11] border border-slate-800/80 text-slate-400 shadow-sm rounded-2xl rounded-tl-none p-3 text-xs flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
              <span>Thinking...</span>
            </div>
          </div>
        )}

        <div ref={threadEndRef} />
      </div>

      {/* Prompts Suggestions when starting out */}
      {messages.length === 1 && (
        <div className="p-3 bg-[#0A0A0B] border-t border-slate-800 flex flex-col gap-1.5">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide px-1.5">Suggested Prompts:</p>
          <div className="grid grid-cols-2 gap-1.5">
            {promptSuggestions.map((sug, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSend(sug)}
                className="text-left bg-slate-900/60 hover:bg-slate-800 border border-slate-800/80 hover:border-slate-800 p-2 rounded-xl text-[10px] text-slate-300 font-semibold truncate transition cursor-pointer flex items-center justify-between gap-1 group"
              >
                <span>{sug}</span>
                <ArrowRight className="w-3 h-3 text-slate-600 group-hover:text-indigo-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(inputText);
        }}
        className="p-3 border-t border-slate-800 bg-[#0A0A0B] flex gap-2"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Ask about South African invoicing, tax or pricing..."
          className="flex-1 px-4 py-2.5 bg-slate-900/40 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-600 outline-none focus:border-indigo-500 focus:bg-slate-900/80 transition"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !inputText.trim()}
          className={`p-2.5 rounded-xl text-white transition flex items-center justify-center shrink-0 cursor-pointer ${
            loading || !inputText.trim()
              ? 'bg-slate-900 text-slate-600 border border-slate-800'
              : 'bg-indigo-600 hover:bg-indigo-500'
          }`}
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
