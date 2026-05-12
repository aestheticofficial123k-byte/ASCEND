import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Award, TrendingUp, BarChart3, Activity, Zap } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { db, PersonalRecord, OperationType, handleFirestoreError } from '../lib/firebase';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format } from 'date-fns';
import { Counter } from '../components/Counter';
import { cn } from '../lib/utils';

export function Progress() {
  const { user, profile } = useAuth();
  const [prs, setPrs] = useState<PersonalRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const path = `users/${user.uid}/prs`;
    const q = query(collection(db, path), orderBy('value', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const records = snapshot.docs.map(doc => doc.data()) as PersonalRecord[];
      setPrs(records);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, [user]);

  const streak = profile?.streakCount || 0;
  const auraClass = streak > 5 ? 'aura-high' : 'aura-low';

  const chartData = [
    { day: 'M', reps: 45 },
    { day: 'T', reps: 52 },
    { day: 'W', reps: 38 },
    { day: 'T', reps: 65 },
    { day: 'F', reps: 48 },
    { day: 'S', reps: 70 },
    { day: 'S', reps: 55 },
  ];

  return (
    <div className={cn("min-h-screen pb-28 pt-8 md:pt-24 px-4 max-w-lg mx-auto", auraClass)}>
      <header className="mb-8">
        <h2 className="text-gray-500 font-mono text-[10px] uppercase tracking-[0.3em] mb-1">
          Biometrics // Analysis
        </h2>
        <h1 className="text-3xl font-black tracking-tighter uppercase italic">Progress_</h1>
      </header>

      {/* Activity Chart HUD */}
      <section className="hud-card p-6 rounded-3xl mb-8 relative overflow-hidden">
        <div className="flex justify-between items-center mb-8 relative z-10">
          <div className="flex items-center gap-2">
            <BarChart3 size={16} className="text-brand-neon" />
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 italic">Volume Flux</h3>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-0.5 bg-brand-neon/10 rounded-lg text-[10px] font-black italic text-brand-neon border border-brand-neon/20">
            <Zap size={10} fill="currentColor" />
            SYNCHRONIZED
          </div>
        </div>
        
        <div className="h-44 w-full relative z-10">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#232326" vertical={false} />
              <XAxis 
                dataKey="day" 
                stroke="#4a4a4d" 
                fontSize={10} 
                tickLine={false} 
                axisLine={false}
                dy={10}
              />
              <YAxis hide />
              <Tooltip 
                contentStyle={{ backgroundColor: '#141416', border: '1px solid #232326', borderRadius: '16px' }}
                itemStyle={{ color: '#D60080', fontWeight: '900', fontSize: '12px' }}
              />
              <Line 
                type="monotone" 
                dataKey="reps" 
                stroke="#D60080" 
                strokeWidth={4} 
                dot={{ fill: '#0A0A0B', stroke: '#D60080', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: '#D60080', strokeWidth: 4, fill: '#fff' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* PR Cards HUD */}
      <section>
        <div className="flex items-center justify-between mb-6 px-1">
          <div className="flex items-center gap-2">
            <Award size={16} className="text-orange-500" />
            <h3 className="font-black text-gray-400 uppercase text-xs tracking-widest italic">Peak Achievements</h3>
          </div>
          <Counter value={prs.length} className="bg-white/5 px-2 rounded-lg text-[10px] font-black" suffix=" PCS" />
        </div>

        <div className="space-y-4">
          {loading ? (
             Array(4).fill(0).map((_, i) => (
              <div key={i} className="h-16 bg-brand-card/50 rounded-2xl border border-brand-border animate-pulse" />
            ))
          ) : prs.length > 0 ? (
            prs.map((pr, i) => (
              <motion.div
                key={pr.exerciseName}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="hud-card p-5 rounded-2xl flex items-center justify-between group hover:border-brand-neon/30 transition-all"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center text-gray-400 group-hover:text-brand-neon group-hover:bg-brand-neon/10 border border-white/5 transition-all">
                    <Award size={24} />
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-gray-200 uppercase italic tracking-tight">{pr.exerciseName}</h4>
                    <p className="text-[9px] text-gray-500 font-black uppercase tracking-[0.2em] mt-1">
                      Protocol Logged // {pr.date?.toDate ? format(pr.date.toDate(), 'dd.MM.yy') : '--'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <Counter 
                    value={pr.value} 
                    className="text-2xl font-black text-white italic tracking-tighter text-glow-neon" 
                  />
                  <span className="text-[10px] text-brand-neon font-black uppercase tracking-tighter ml-1">
                    {pr.unit}
                  </span>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="text-center py-12 border-2 border-dashed border-brand-border rounded-3xl bg-white/[0.02]">
              <p className="text-gray-600 text-sm font-bold italic uppercase tracking-widest">No Biometric Peak Data</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
