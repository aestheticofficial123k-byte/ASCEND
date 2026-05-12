import React from 'react';
import { motion } from 'motion/react';
import { LogIn, ArrowRight } from 'lucide-react';
import { useAuth } from '../AuthContext';

export function Login() {
  const { signIn } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-dark relative overflow-hidden">
      {/* Background Decorative Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-brand-neon/10 blur-[120px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-brand-blue/10 blur-[120px] rounded-full" />

      <div className="z-10 text-center px-4 max-w-md w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="mx-auto w-16 h-16 bg-brand-neon rounded-2xl flex items-center justify-center mb-6 glow-neon">
            <span className="text-brand-dark font-black text-4xl">A</span>
          </div>
          
          <h1 className="text-5xl font-black tracking-tighter mb-4 text-white uppercase italic">
            Ascend
          </h1>
          <p className="text-gray-400 mb-12 text-lg font-medium leading-relaxed">
            Ultimate Calisthenics Tracker. <br/>
            Log workouts. Track PRs. Compete.
          </p>

          <button
            onClick={signIn}
            className="w-full flex items-center justify-center gap-3 bg-white text-brand-dark font-bold py-4 px-8 rounded-xl hover:bg-brand-neon transition-all group"
          >
            <LogIn size={20} />
            <span>Continue with Google</span>
            <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </button>
          
          <p className="mt-8 text-xs text-gray-500 font-mono uppercase tracking-widest">
            Level up your human potential
          </p>
        </motion.div>
      </div>
    </div>
  );
}
