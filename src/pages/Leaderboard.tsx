import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Trophy, Flame, Activity, Medal, Award } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { db, LeaderboardEntry, PersonalRecord, OperationType, handleFirestoreError } from '../lib/firebase';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { Counter } from '../components/Counter';
import { cn } from '../lib/utils';

export function Leaderboard() {
  const { user, profile } = useAuth();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [prs, setPrs] = useState<PersonalRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const path = 'leaderboards/global/entries';
    const q = query(
      collection(db, path),
      orderBy('xp', 'desc'),
      limit(20)
    );

    const unsubscribeLeaderboard = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => doc.data() as LeaderboardEntry);
      setEntries(data);
      if (!user) setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    let unsubscribePrs: (() => void) | undefined;
    if (user) {
      const prPath = `users/${user.uid}/prs`;
      unsubscribePrs = onSnapshot(collection(db, prPath), (snapshot) => {
        const data = snapshot.docs.map(doc => doc.data() as PersonalRecord);
        setPrs(data);
        setLoading(false);
      });
    }

    return () => {
      unsubscribeLeaderboard();
      if (unsubscribePrs) unsubscribePrs();
    };
  }, [user]);

  return (
    <div className="min-h-screen pb-28 pt-8 px-4 max-w-lg mx-auto aura-low">
      <header className="mb-8">
        <h2 className="text-gray-500 font-mono text-[10px] uppercase tracking-[0.3em] mb-1">
          Global // Rankings
        </h2>
        <h1 className="text-3xl font-black tracking-tighter uppercase italic">Elite_Units</h1>
      </header>

        <section className="mb-12">
          <div className="flex items-center gap-3 mb-6 px-1">
             <div className="w-8 h-8 rounded-lg bg-brand-neon/10 border border-brand-neon/30 flex items-center justify-center text-brand-neon">
                <Trophy size={16} />
             </div>
             <h3 className="text-xs font-black uppercase text-gray-500 tracking-[0.3em] italic">Personal Records</h3>
          </div>
          
          <div className="space-y-3">
             <div className="grid grid-cols-1 gap-3 mb-4">
                <div className="hud-card p-4 rounded-2xl border-brand-neon/30 bg-brand-neon/5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-neon/10 flex items-center justify-center text-brand-neon">
                      <Trophy size={18} />
                    </div>
                    <div>
                      <span className="text-[9px] font-black uppercase text-gray-400 tracking-widest block">Protocol Sync</span>
                      <span className="text-[8px] font-black text-gray-500 uppercase">XP Level Progress</span>
                    </div>
                  </div>
                  <div className="text-right">
                     <Counter value={profile?.xp || 0} className="text-xl font-black text-brand-neon" />
                     <p className="text-[8px] font-black text-gray-600 uppercase">Total Points</p>
                  </div>
                </div>

                <div className="hud-card p-4 rounded-2xl flex items-center justify-between border-brand-blue/30 bg-brand-blue/5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-blue/10 flex items-center justify-center text-brand-blue">
                      <Award size={18} />
                    </div>
                    <div>
                      <span className="text-[9px] font-black uppercase text-gray-400 tracking-widest block">Combat Volume</span>
                      <Counter value={profile?.streakCount || 0} className="text-sm font-black text-brand-neon" suffix="D STREAK" />
                    </div>
                  </div>
                  <div className="text-right">
                     <Counter value={profile?.totalRepsWeek || 0} className="text-xl font-black text-white italic" />
                     <p className="text-[8px] font-black text-gray-600 uppercase">Weekly Reps</p>
                  </div>
                </div>
             </div>

             <div className="grid grid-cols-1 gap-2">
                {prs.map((pr) => (
                  <motion.div 
                    key={pr.exerciseName} 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="hud-card group p-4 rounded-2xl flex items-center justify-between border-white/5 hover:border-brand-neon/30 transition-all"
                  >
                    <div className="flex items-center gap-3">
                       <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-gray-500 group-hover:text-brand-neon transition-colors">
                          <Activity size={18} />
                       </div>
                       <span className="text-[10px] font-black uppercase text-gray-300 tracking-widest italic">{pr.exerciseName}</span>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-black text-white italic">{pr.value}</span>
                      <span className="text-[8px] font-bold text-brand-neon uppercase">{pr.unit === 'seconds' ? 'SEC' : 'REPS'}</span>
                    </div>
                  </motion.div>
                ))}
             </div>
          </div>
        </section>

      {/* Top 3 Podium HUD */}
      {!loading && entries.length >= 3 && (
        <div className="grid grid-cols-3 gap-3 mb-10 items-end px-2">
          {/* 2nd Place */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-3"
          >
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl bg-brand-card border-2 border-gray-400/30 overflow-hidden">
                <img src={entries[1].photoURL || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${entries[1].userId}`} alt="" className="w-full h-full object-cover opacity-80" />
              </div>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-gray-400 rounded-lg flex items-center justify-center border-2 border-brand-dark">
                <Medal size={16} className="text-brand-dark" />
              </div>
            </div>
            <div className="text-center min-w-0 px-1 w-full">
              <p className="text-[10px] font-black uppercase tracking-tighter text-gray-400 truncate mx-auto">{entries[1].username}</p>
              <Counter value={entries[1].xp} className="text-sm font-black text-brand-blue" suffix=" XP" />
            </div>
          </motion.div>

          {/* 1st Place */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex flex-col items-center gap-3"
          >
            <div className="relative">
              <div className="absolute -inset-1 bg-brand-neon blur-md opacity-20 animate-pulse" />
              <div className="w-20 h-20 rounded-2xl bg-brand-card border-2 border-brand-neon overflow-hidden relative z-10 shadow-[0_0_20px_rgba(214,0,128,0.2)]">
                <img src={entries[0].photoURL || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${entries[0].userId}`} alt="" className="w-full h-full object-cover" />
              </div>
              <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-brand-neon rounded-xl flex items-center justify-center border-2 border-brand-dark z-20">
                <Trophy size={18} className="text-brand-dark" fill="currentColor" />
              </div>
            </div>
            <div className="text-center min-w-0 px-1 w-full">
              <p className="text-xs font-black uppercase tracking-tighter text-white truncate mx-auto">{entries[0].username}</p>
              <Counter value={entries[0].xp} className="text-lg font-black text-glow-neon text-brand-neon" suffix=" XP" />
            </div>
          </motion.div>

          {/* 3rd Place */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex flex-col items-center gap-3"
          >
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl bg-brand-card border-2 border-orange-700/30 overflow-hidden">
                <img src={entries[2].photoURL || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${entries[2].userId}`} alt="" className="w-full h-full object-cover opacity-70" />
              </div>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-orange-700 rounded-lg flex items-center justify-center border-2 border-brand-dark">
                <Medal size={16} className="text-brand-dark" />
              </div>
            </div>
            <div className="text-center min-w-0 px-1 w-full">
              <p className="text-[10px] font-black uppercase tracking-tighter text-gray-400 truncate mx-auto">{entries[2].username}</p>
              <Counter value={entries[2].xp} className="text-sm font-black text-brand-purple" suffix=" XP" />
            </div>
          </motion.div>
        </div>
      )}

      {/* Main List HUD */}
      <section className="space-y-3">
        {loading ? (
           Array(5).fill(0).map((_, i) => (
            <div key={i} className="h-20 bg-brand-card/50 rounded-2xl border border-brand-border animate-pulse" />
          ))
        ) : entries.length > 0 ? (
          entries.map((entry, i) => {
            if (i < 3) return null;
            return (
              <motion.div
                key={entry.userId}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className={cn(
                  "hud-card p-4 rounded-2xl flex items-center justify-between group hover:border-brand-neon/30 transition-all",
                  user?.uid === entry.userId && "border-brand-neon/50 bg-brand-neon/5"
                )}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="font-mono text-xs font-black text-gray-600 group-hover:text-brand-neon transition-colors flex-shrink-0">#{i + 1}</span>
                  <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 overflow-hidden flex-shrink-0">
                    <img src={entry.photoURL || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${entry.userId}`} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-black text-sm uppercase tracking-tight truncate">
                       {entry.username}
                       {user?.uid === entry.userId && <span className="ml-2 text-[8px] px-1.5 py-0.5 bg-brand-neon text-brand-dark rounded font-black italic inline-block">YOU</span>}
                    </h4>
                    <div className="flex items-center gap-3 mt-0.5">
                      <div className="flex items-center gap-1">
                        <Flame size={10} className={cn(entry.streakCount > 0 ? "text-brand-neon" : "text-gray-700")} />
                        <span className="text-[9px] font-black text-gray-500 uppercase">{entry.streakCount}D Streak</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Activity size={10} className="text-brand-blue" />
                        <span className="text-[9px] font-black text-gray-500 uppercase">{entry.totalRepsWeek} Reps</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <Counter value={entry.xp} className="text-sm font-black text-glow-neon" />
                  <p className="text-[8px] text-gray-600 font-black uppercase tracking-widest leading-none mt-1">XP Power</p>
                </div>
              </motion.div>
            );
          })
        ) : (
          <div className="text-center py-12 border-2 border-dashed border-brand-border rounded-3xl bg-white/[0.02]">
            <p className="text-gray-600 text-sm font-bold italic uppercase tracking-widest">No Competitors Logged</p>
          </div>
        )}
      </section>
    </div>
  );
}
