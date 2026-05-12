import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Shield, CreditCard, HelpCircle, LogOut, Settings, Bell, ChevronRight, Edit2, Check, X } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { db, OperationType, handleFirestoreError } from '../lib/firebase';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';

export function Profile() {
  const { user, profile, logout } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [newUsername, setNewUsername] = useState(profile?.username || '');
  const [showToast, setShowToast] = useState<string | null>(null);

  const menuSections = [
    {
      title: 'Protocol Settings',
      items: [
        { label: 'Notifications', icon: Bell, value: 'Enabled' },
        { label: 'Security & Privacy', icon: Shield },
      ]
    },
    {
      title: 'Performance Analysis',
      items: [
        { label: 'Subscription Status', icon: CreditCard, value: 'PRO' },
        { label: 'Support & Help', icon: HelpCircle },
      ]
    }
  ];

  const handleAction = (label: string) => {
    setShowToast(`${label} // Coming Soon`);
    setTimeout(() => setShowToast(null), 2000);
  };

  const handleUpdateUsername = async () => {
    if (!user || !newUsername.trim()) return;
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        username: newUsername.trim(),
        updatedAt: serverTimestamp()
      });
      setIsEditing(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  return (
    <div className="pb-32 pt-8 md:pt-24 px-4 max-w-lg mx-auto aura-low min-h-screen">
      <header className="mb-12 flex flex-col items-center text-center">
        <div className="relative mb-6">
          <div className="w-28 h-28 rounded-[2.5rem] bg-brand-card border-2 border-brand-neon p-1 glow-neon ring-8 ring-brand-neon/10 rotate-3 transition-transform hover:rotate-0 duration-500">
            <img 
              src={user?.photoURL || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${user?.uid}`} 
              alt="Profile" 
              className="w-full h-full object-cover rounded-[2rem]"
            />
          </div>
          
          <button 
            onClick={() => {
              if (isEditing) handleUpdateUsername();
              else {
                setNewUsername(profile?.username || '');
                setIsEditing(true);
              }
            }}
            className="absolute -bottom-1 -right-1 bg-brand-neon text-brand-dark p-2.5 rounded-2xl border-4 border-brand-dark hover:scale-110 active:scale-95 transition-all shadow-xl"
          >
            {isEditing ? <Check size={18} /> : <Edit2 size={18} />}
          </button>
          
          {isEditing && (
            <button 
              onClick={() => setIsEditing(false)}
              className="absolute -top-1 -right-1 bg-red-500 text-white p-2.5 rounded-2xl border-4 border-brand-dark hover:scale-110 active:scale-95 transition-all shadow-xl"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className="w-full max-w-[280px] space-y-2">
          {isEditing ? (
            <motion.input 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              type="text"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              className="w-full bg-brand-card border-2 border-brand-neon rounded-2xl px-4 py-2 text-white text-center font-black uppercase text-xl outline-none glow-neon"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handleUpdateUsername()}
            />
          ) : (
            <h1 className="text-3xl font-black tracking-tighter uppercase italic truncate">
              {profile?.username || 'NEO_ATHLETE'}
            </h1>
          )}
          
          <p className="text-gray-500 font-mono text-[10px] uppercase tracking-[0.4em] truncate px-4">
            ID: {user?.email}
          </p>
        </div>
        
        <div className="mt-6 flex gap-3">
          <div className="px-4 py-2 bg-brand-neon/10 border border-brand-neon/20 rounded-2xl flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-brand-neon rounded-full" />
            <span className="text-[10px] font-black text-brand-neon uppercase tracking-widest italic">Tier 4 Analyst</span>
          </div>
          <div className="px-4 py-2 bg-brand-blue/10 border border-brand-blue/20 rounded-2xl flex items-center gap-2">
            <span className="text-[10px] font-black text-brand-blue uppercase tracking-widest italic">LVL {Math.floor((profile?.xp || 0) / 1000) + 1}</span>
          </div>
        </div>
      </header>

      {/* Profile Sections */}
      <div className="space-y-8">
        {menuSections.map((section) => (
          <div key={section.title} className="space-y-4">
            <h3 className="px-1 text-[10px] font-black text-gray-600 uppercase tracking-[0.4em] italic">{section.title}</h3>
            <section className="space-y-3">
              {section.items.map((item, i) => (
                <motion.button
                  key={item.label}
                  whileHover={{ x: 5 }}
                  onClick={() => handleAction(item.label)}
                  className="w-full hud-card p-4 rounded-2xl flex items-center justify-between group transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center text-gray-500 group-hover:text-brand-neon transition-colors border border-white/5">
                      <item.icon size={20} />
                    </div>
                    <span className="font-black text-xs uppercase tracking-widest text-gray-300 italic group-hover:text-white transition-colors">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.value && (
                      <span className="text-[9px] font-black text-brand-neon bg-brand-neon/10 px-2 py-1 rounded-lg border border-brand-neon/20">
                        {item.value}
                      </span>
                    )}
                    <ChevronRight size={18} className="text-gray-700 group-hover:text-white transition-all translate-x-0 group-hover:translate-x-1" />
                  </div>
                </motion.button>
              ))}
            </section>
          </div>
        ))}

        <button
          onClick={logout}
          className="w-full py-5 hud-card border-red-500/20 text-red-500 rounded-2xl font-black text-xs uppercase tracking-[0.5em] flex items-center justify-center gap-3 hover:bg-red-500/10 hover:border-red-500/40 transition-all group"
        >
          <LogOut size={16} className="group-hover:-translate-x-1 transition-transform" /> TERMINATE_SESSION
        </button>
      </div>

      <footer className="mt-16 pb-12 text-center opacity-30">
        <p className="text-[8px] font-mono uppercase tracking-[0.3em] font-bold">Encrypted Nexus // Ascend v1.0.4 </p>
      </footer>

      {/* Toast Notification */}
      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="fixed bottom-24 left-4 right-4 z-50 hud-card p-4 rounded-2xl border-brand-blue/50 text-center"
          >
            <p className="text-xs font-black uppercase text-brand-blue italic tracking-widest">{showToast}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
