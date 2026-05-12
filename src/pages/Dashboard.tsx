import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Flame, Trophy, Activity, Plus, ChevronRight, Zap, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { db, WorkoutRecord, OperationType, handleFirestoreError } from '../lib/firebase';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { format } from 'date-fns';
import { Counter } from '../components/Counter';
import { cn } from '../lib/utils';

export function Dashboard() {
  const { user, profile } = useAuth();
  const [recentWorkouts, setRecentWorkouts] = useState<WorkoutRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const path = `users/${user.uid}/workouts`;
    const q = query(
      collection(db, path),
      orderBy('timestamp', 'desc'),
      limit(5)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const workouts = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as WorkoutRecord[];
      setRecentWorkouts(workouts);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, [user]);

  const level = Math.floor((profile?.xp || 0) / 1000) + 1;
  const xpInLevel = (profile?.xp || 0) % 1000;
  const xpPercent = (xpInLevel / 1000) * 100;
  const streak = profile?.streakCount || 0;

  // Athlete Aura based on discipline (streak/activity)
  const auraClass = streak > 5 ? 'aura-high' : 'aura-low';

  return (
    <div className={cn("min-h-screen pb-28 pt-8 px-4 max-w-lg mx-auto transition-all duration-1000", auraClass)}>
      {/* HUD Header */}
      <header className="mb-8 grid grid-cols-[minmax(0,1fr)_110px] gap-4 items-end">
        <div className="min-w-0">
          <motion.h2 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-gray-500 font-mono text-[10px] uppercase tracking-[0.3em] mb-1 truncate"
          >
            Terminal // {format(new Date(), 'dd.MM.yy')}
          </motion.h2>
          <Link to="/profile" className="block hover:opacity-80 transition-opacity">
            <motion.h1 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-3xl font-black tracking-tighter uppercase truncate whitespace-nowrap"
            >
              {profile?.username || 'ATHLETE'}_<span className="text-brand-neon">01</span>
            </motion.h1>
          </Link>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-1.5 justify-end mb-1">
            <Flame className={cn("transition-all duration-500", streak > 0 ? "text-brand-neon drop-shadow-[0_0_8px_rgba(214,0,128,0.5)]" : "text-gray-600")} size={18} />
            <Counter value={streak} className="text-xl font-black italic text-glow-neon text-brand-neon" suffix="D" />
          </div>
          <span className="text-[10px] text-gray-500 font-black uppercase tracking-widest leading-none block">Active Streak</span>
        </div>
      </header>

      {/* XP System HUD */}
      <section className="hud-card p-6 rounded-3xl mb-8 relative overflow-hidden group">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-brand-neon/10 rounded-xl flex items-center justify-center border border-brand-neon/20">
              <Zap className="text-brand-neon" size={20} fill="currentColor" />
            </div>
            <div>
              <h3 className="font-black italic text-sm uppercase tracking-tighter">LVL <Counter value={level} /></h3>
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Rank: Elite Specialist</p>
            </div>
          </div>
          <div className="text-right font-mono text-[10px]">
            <span className="text-brand-neon font-bold">{xpInLevel}</span> / 1000 XP
          </div>
        </div>
        
        {/* Progress Bar */}
        <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${xpPercent}%` }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className="h-full bg-gradient-to-r from-brand-blue to-brand-neon shadow-[0_0_10px_rgba(214,0,128,0.3)]"
          />
        </div>
        
        {/* Animated background lines */}
        <div className="absolute inset-0 opacity-10 pointer-events-none overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-brand-neon to-transparent -translate-y-12 group-hover:translate-y-32 transition-all duration-[2000ms]" />
        </div>
      </section>

      {/* Grid HUD Cards */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <motion.div
          whileHover={{ y: -5 }}
          className="hud-card p-5 rounded-3xl flex flex-col items-center justify-center text-center group"
        >
          <Activity size={24} className="text-brand-blue mb-3 group-hover:scale-110 transition-transform" />
          <Counter value={profile?.totalRepsWeek || 0} className="text-2xl font-black tracking-tighter" />
          <span className="text-[10px] text-gray-500 font-black uppercase tracking-widest mt-1">Weekly Volume</span>
        </motion.div>

        <motion.div
           whileHover={{ y: -5 }}
          className="hud-card p-5 rounded-3xl flex flex-col items-center justify-center text-center group"
        >
          <Target size={24} className="text-brand-purple mb-3 group-hover:scale-110 transition-transform" />
          <Counter value={profile?.totalWorkouts || 0} className="text-2xl font-black tracking-tighter" />
          <span className="text-[10px] text-gray-500 font-black uppercase tracking-widest mt-1">Session Count</span>
        </motion.div>
      </div>

      {/* Start Action */}
      <Link to="/workouts/add" className="block mb-8 relative group">
        <div className="absolute inset-0 bg-brand-neon blur-xl opacity-20 group-hover:opacity-40 transition-opacity" />
        <div className="bg-brand-neon p-6 rounded-3xl flex items-center justify-between overflow-hidden relative border border-white/20">
          <div className="relative z-10">
            <h3 className="text-brand-dark font-black text-2xl italic uppercase tracking-tighter">
              Initiate Training
            </h3>
            <p className="text-brand-dark/60 font-bold text-xs uppercase tracking-widest">
              Log Protocol // Status: Ready
            </p>
          </div>
          <motion.div 
            whileHover={{ scale: 1.1, rotate: 90 }}
            className="w-14 h-14 bg-brand-dark rounded-2xl flex items-center justify-center relative z-10"
          >
            <Plus className="text-brand-neon" size={28} />
          </motion.div>
          
          {/* HUD Mesh pattern */}
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '8px 8px' }} />
        </div>
      </Link>

      {/* Activity Timeline */}
      <section className="mb-4">
        <div className="flex justify-between items-center mb-6 px-1">
          <div className="flex items-center gap-2">
            <Activity size={16} className="text-brand-neon" />
            <h3 className="font-black text-gray-400 uppercase text-xs tracking-[0.2em]">Mission Logs</h3>
          </div>
          <Link to="/progress" className="text-brand-blue text-[10px] font-black uppercase tracking-widest flex items-center gap-1 hover:text-white transition-colors">
            Analyze All <ChevronRight size={14} />
          </Link>
        </div>

        <div className="space-y-4">
          <AnimatePresence mode="popLayout">
            {loading ? (
               Array(3).fill(0).map((_, i) => (
                <div key={i} className="h-20 bg-brand-card/50 rounded-2xl border border-brand-border animate-pulse" />
              ))
            ) : recentWorkouts.length > 0 ? (
              recentWorkouts.map((workout, index) => (
                <motion.div 
                  key={workout.id}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="hud-card p-4 rounded-2xl flex items-center justify-between group hover:border-brand-neon/30 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-white/5 rounded-xl flex flex-col items-center justify-center border border-white/5 font-mono">
                      <span className="text-[10px] text-brand-blue font-bold">{format(workout.timestamp?.toDate() || new Date(), 'MMM')}</span>
                      <span className="text-sm font-black">{format(workout.timestamp?.toDate() || new Date(), 'dd')}</span>
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-gray-200 capitalize">
                        {workout.exercises.slice(0, 2).map(e => e.name).join(' + ')}
                        {workout.exercises.length > 2 && ` +${workout.exercises.length - 2}`}
                      </h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[9px] text-gray-500 font-bold uppercase tracking-widest bg-white/5 px-1.5 py-0.5 rounded">
                          {workout.exercises.length} Exercises
                        </span>
                        <span className="w-1 h-1 bg-gray-700 rounded-full" />
                        <span className="text-[9px] text-gray-500 font-bold uppercase tracking-widest">
                          {format(workout.timestamp?.toDate() || new Date(), 'HH:mm')}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-black text-brand-neon italic leading-none">
                      {workout.exercises.reduce((acc, ex) => acc + ex.sets.reduce((sAcc, s) => sAcc + s.reps, 0), 0)}
                    </p>
                    <p className="text-[8px] text-gray-600 uppercase font-black tracking-widest mt-1">Units Logged</p>
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="text-center py-12 border-2 border-dashed border-brand-border rounded-3xl bg-white/[0.02]">
                <Plus className="mx-auto text-gray-700 mb-2 opacity-50" size={32} />
                <p className="text-gray-500 text-sm font-bold italic uppercase tracking-widest">Awaiting Initial Protocol</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}
