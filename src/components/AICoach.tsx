import React, { useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../AuthContext';

const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });

export function AICoach() {
  const { profile } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);

  const askCoach = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setResponse('');

    try {
      const stats = `Streak: ${profile?.streakCount}, Weekly Reps: ${profile?.totalRepsWeek}, Total Workouts: ${profile?.totalWorkouts}`;
      const systemInstruction = `You are ASCEND AI, a world-class calisthenics coach. 
      The user's current stats are: ${stats}.
      Provide short, motivational, and technical advice on calisthenics (pushups, pullups, dips, squats, planks).
      Be concise and intense. Use emojis like 🔥, 💪, ⚡.
      Limit response to 3 sentences max.`;

      const result = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          systemInstruction,
        },
      });

      setResponse(result.text || "Keep pushing, athlete!");
    } catch (error) {
      console.error("AI Coach Error:", error);
      setResponse("My sensors are offline, but your muscles shouldn't be. Keep training! 🔥");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-24 right-4 z-40 w-14 h-14 bg-brand-blue rounded-full flex items-center justify-center glow-blue text-brand-dark shadow-2xl hover:scale-110 active:scale-95 transition-transform"
      >
        <Bot size={24} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 100, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 100, scale: 0.9 }}
            className="fixed bottom-28 right-4 left-4 z-50 md:left-auto md:w-96 bg-brand-card border border-brand-border rounded-3xl overflow-hidden shadow-2xl flex flex-col"
          >
            <div className="bg-brand-blue p-4 flex justify-between items-center">
              <div className="flex items-center gap-2 text-brand-dark">
                <Sparkles size={20} />
                <span className="font-black italic uppercase tracking-tighter">ASCEND AI Coach</span>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-brand-dark/60 hover:text-brand-dark">
                <X size={20} />
              </button>
            </div>

            <div className="p-4 bg-brand-dark/50">
              {response ? (
                <div className="bg-brand-card border border-brand-border p-4 rounded-2xl mb-4 animate-in fade-in slide-in-from-bottom-2">
                  <p className="text-sm font-medium leading-relaxed">{response}</p>
                </div>
              ) : (
                <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-4">
                  Ask for a tip or workout idea...
                </p>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && askCoach()}
                  placeholder="How can I improve my pull-ups?"
                  className="flex-1 bg-brand-card border border-brand-border rounded-xl px-4 py-3 text-sm focus:border-brand-blue outline-none transition-colors"
                />
                <button 
                  onClick={askCoach}
                  disabled={loading}
                  className="bg-brand-blue text-brand-dark p-3 rounded-xl hover:bg-brand-neon transition-colors disabled:opacity-50"
                >
                  {loading ? <div className="w-5 h-5 border-2 border-brand-dark border-t-transparent rounded-full animate-spin" /> : <Send size={20} />}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
