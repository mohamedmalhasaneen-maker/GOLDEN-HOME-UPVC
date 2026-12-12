import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Send, Sparkles, WifiOff } from 'lucide-react';
import { Addon, Profile } from '../types';
import { PROFILES, ADDONS } from '../constants';
import { getOfflineAiReply } from '../pwa/offlineAi';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface AiMekawyChatProps {
  isOnline?: boolean;
  profiles?: Record<string, Profile>;
  addons?: Record<string, Addon>;
}

const SUGGESTED_PROMPTS = [
  "ما هي أسعار قطاعات UPVC المتاحة؟",
  "هل تقدمون معاينة مجانية لرفع المقاسات؟",
  "ما هو الفرق بين سلك البليسيه والبلاك أوت؟",
  "كيف أحسب تكلفة شباك في حاسبة الموقع؟"
];

const INITIAL_WELCOME = "مرحباً بك يا فندم في GOLDEN HOME! 🌟 أنا مساعدك الذكي. يمكنني إجابتك على كافة استفساراتك حول قطاعات الـ UPVC، أنواع الزجاج الفاخرة، والأسعار. كيف يمكنني خدمتك اليوم؟";

export default function AiMekawyChat({
  isOnline = true,
  profiles = PROFILES,
  addons = ADDONS,
}: AiMekawyChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: INITIAL_WELCOME,
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: Math.random().toString(),
      role: 'user',
      content: textToSend,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    const currentlyOnline = isOnline && (typeof navigator === 'undefined' || navigator.onLine);

    if (!currentlyOnline) {
      const localReply = getOfflineAiReply(textToSend, profiles, addons);
      setTimeout(() => {
        setMessages(prev => [...prev, {
          id: Math.random().toString(),
          role: 'assistant',
          content: localReply,
          timestamp: new Date()
        }]);
        setIsLoading(false);
      }, 150);
      return;
    }

    try {
      // Create message history payload for the backend
      const payload = messages.concat(userMsg).map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ messages: payload })
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error('offline-fallback');
      }

      const data = await res.json();
      
      setMessages(prev => [...prev, {
        id: Math.random().toString(),
        role: 'assistant',
        content: data.reply,
        timestamp: new Date()
      }]);
    } catch {
      // Seamless local fallback without exposing raw API/network error messages
      const localReply = getOfflineAiReply(textToSend, profiles, addons);
      setMessages(prev => [...prev, {
        id: Math.random().toString(),
        role: 'assistant',
        content: localReply,
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <div className="fixed bottom-24 md:bottom-8 left-6 z-40 print:hidden">
        <motion.button
          whileHover={{ scale: 1.08, y: -2 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen(true)}
          className="relative bg-[#171717] hover:bg-black text-[#F1DDAA] p-4 sm:p-5 rounded-full shadow-lg hover:shadow-xl cursor-pointer flex items-center justify-center gap-2 border-2 border-[#D6AD55]/70 transition-all group overflow-hidden"
          style={{ direction: 'rtl' }}
        >
          {/* Subtle moving glow light */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#D6AD55]/20 via-transparent to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
          
          <span className="glass-icon-dark p-1 rounded-full text-[#D6AD55] inline-flex items-center justify-center">
            <Sparkles className="w-4 h-4 animate-pulse" />
          </span>
          <span className="text-xs sm:text-sm font-black hidden sm:inline ml-1">مساعد GOLDEN HOME لخدمتك</span>
          
          <div className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D6AD55] opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-[#D6AD55]"></span>
          </div>
        </motion.button>
      </div>

      {/* Chat Window Panel */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 sm:inset-auto sm:bottom-28 sm:left-6 sm:w-96 h-[100dvh] sm:h-[550px] bg-white sm:rounded-3xl shadow-2xl border border-[#D6AD55]/40 z-50 flex flex-col overflow-hidden text-right print:hidden" dir="rtl">
            {/* Header decoration */}
            <div className="h-1.5 bg-gradient-to-r from-[#B88A35] via-[#D6AD55] to-[#F1DDAA]" />
            
            {/* Header */}
            <div className="bg-[#171717] text-white p-4 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="relative p-2 glass-icon-dark rounded-xl border-[#D6AD55]/40">
                  <Sparkles size={18} className="text-[#D6AD55]" />
                  <span className={`absolute bottom-0 right-0 h-2 w-2 rounded-full ring-2 ring-[#171717] ${isOnline ? 'bg-emerald-500' : 'bg-[#D6AD55]'}`} />
                </div>
                <div>
                  <h4 className="font-black text-sm tracking-tight text-white">مساعد GOLDEN HOME الذكي</h4>
                  <p className={`text-[10px] font-bold ${isOnline ? 'text-emerald-400' : 'text-[#F1DDAA]'}`}>
                    {isOnline ? 'مستشارك الذكي وجاهز للرد فوراً' : 'الوضع المحلي (بدون إنترنت) — الأسعار والمعرفة السريعة'}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-white/10 rounded-xl text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {!isOnline && (
              <div className="bg-[#F1DDAA]/30 border-b border-[#D6AD55]/40 px-3.5 py-2 text-[11px] font-bold text-[#171717] flex items-center gap-2">
                <WifiOff size={13} className="text-[#B88A35] shrink-0" />
                <span>أنت بدون إنترنت: أرد عليك الآن من قاعدة البيانات المحلية. الذكاء الاصطناعي المتقدم يتطلب اتصالاً بالإنترنت.</span>
              </div>
            )}

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/55 scrollbar-thin">
              {messages.map((msg) => (
                <div 
                  key={msg.id} 
                  className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end'}`}
                >
                  <div className={`max-w-[85%] rounded-2xl p-3.5 text-xs font-bold leading-relaxed shadow-sm ${
                    msg.role === 'user' 
                      ? 'bg-slate-200 text-slate-800 rounded-tr-none' 
                      : 'bg-[#171717] text-white border border-[#D6AD55]/30 rounded-tl-none'
                  }`}>
                    {/* Preserve line-breaks and basic bold formatting from backend reply */}
                    <div className="whitespace-pre-wrap">
                      {msg.content.split('**').map((part, index) => 
                        index % 2 === 1 ? <strong key={index} className="text-[#D6AD55]">{part}</strong> : part
                      ).map((part, idx) => 
                        typeof part === 'string' 
                          ? part.split('*').map((item, idy) => idy % 2 === 1 ? <strong key={idy} className="text-[#D6AD55]">{item}</strong> : item)
                          : part
                      )}
                    </div>
                    <span className={`block text-[8px] mt-1.5 text-left opacity-60 ${
                      msg.role === 'user' ? 'text-slate-500' : 'text-slate-300'
                    }`}>
                      {msg.timestamp.toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))}
              
              {isLoading && (
                <div className="flex justify-end">
                  <div className="bg-[#171717] text-white border border-[#D6AD55]/30 rounded-2xl p-4 text-xs font-bold rounded-tl-none flex items-center gap-2">
                    <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 bg-[#D6AD55] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 bg-[#D6AD55] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 bg-[#D6AD55] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                    <span>يكتب الذكاء الاصطناعي...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Suggested Prompts (only when user has just welcome or simple thread) */}
            {messages.length <= 2 && (
              <div className="p-3 bg-white border-t border-slate-100 flex flex-col gap-1.5">
                <p className="text-[10px] text-slate-400 font-bold mb-1">أسئلة مقترحة:</p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_PROMPTS.map((prompt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSend(prompt)}
                      disabled={isLoading}
                      className="text-[10px] font-bold text-[#171717] bg-slate-50 hover:bg-[#F1DDAA]/35 hover:border-[#D6AD55]/60 border border-slate-200 px-2.5 py-1.5 rounded-xl cursor-pointer text-right transition-colors disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input Footer */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                handleSend(input);
              }}
              className="p-3 bg-slate-50 border-t border-slate-150 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="أرسل استفسارك لـ GOLDEN HOME..."
                className="flex-1 bg-white text-xs font-bold border border-slate-200 focus:outline-none focus:border-[#D6AD55] focus:ring-2 focus:ring-[#D6AD55]/30 rounded-xl px-3.5 py-3 text-right text-slate-800"
                disabled={isLoading}
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="p-3 bg-[#171717] hover:bg-black text-[#D6AD55] border border-[#D6AD55]/50 rounded-xl transition-all cursor-pointer disabled:opacity-40 disabled:hover:bg-[#171717]"
              >
                <Send size={15} className="rotate-180" />
              </button>
            </form>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
