import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, Plus, X, Save, TrendingUp, Award, Zap, Clock, Weight, BarChart3 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { db, WorkoutRecord, OperationType, handleFirestoreError, Exercise, WorkoutSet } from '../lib/firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc, increment, getDoc, setDoc } from 'firebase/firestore';
import { cn } from '../lib/utils';

const EXERCISE_OPTIONS = [
  'Push-ups',
  'Pull-ups',
  'Dips',
  'Squats',
  'Plank (sec)',
  'L-Sit (sec)',
  'Muscle-ups',
  'Handstand (sec)'
];

export function AddWorkout() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [exercises, setExercises] = useState<Exercise[]>([
    { name: 'Push-ups', sets: [{ reps: 0, weight: 0, duration: 0, rpe: 0 }] }
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCelebrate, setShowCelebrate] = useState(false);

  const addExercise = () => {
    setExercises([...exercises, { name: 'Push-ups', sets: [{ reps: 0, weight: 0, duration: 0, rpe: 0 }] }]);
  };

  const removeExercise = (index: number) => {
    setExercises(exercises.filter((_, i) => i !== index));
  };

  const addSet = (exIndex: number) => {
    const newEx = [...exercises];
    newEx[exIndex].sets.push({ reps: 0, weight: 0, duration: 0, rpe: 0 });
    setExercises(newEx);
  };

  const updateSet = (exIndex: number, setIndex: number, field: keyof WorkoutSet, val: number) => {
    const newEx = [...exercises];
    (newEx[exIndex].sets[setIndex] as any)[field] = Math.max(0, val);
    setExercises(newEx);
  };

  const handleSubmit = async () => {
    if (!user) return;
    setIsSubmitting(true);

    try {
      const workoutTotalReps = exercises.reduce((acc, ex) => 
        acc + ex.sets.reduce((sAcc, s) => sAcc + (s.reps || 0), 0)
      , 0);

      // Award XP: 10 XP per exercise + 1 XP per rep
      const xpEarned = (exercises.length * 10) + workoutTotalReps;

      const workoutData: WorkoutRecord = {
        userId: user.uid,
        timestamp: serverTimestamp(),
        exercises: exercises.filter(ex => ex.sets.some(s => s.reps > 0)),
      };

      if (workoutData.exercises.length === 0) {
        alert("Enter data protocol to save log.");
        setIsSubmitting(false);
        return;
      }

      // 1. Add Workout
      try {
        await addDoc(collection(db, `users/${user.uid}/workouts`), workoutData);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/workouts`);
      }

      // 2. Update User Stats
      try {
        const userRef = doc(db, 'users', user.uid);
        
        const currentStreak = profile?.streakCount || 0;
        let newStreak = currentStreak;
        const now = new Date();
        const lastWorkout = profile?.lastWorkoutDate ? (profile.lastWorkoutDate as any).toDate() : null;
        
        console.log(`[Streak] Calculating: current=${currentStreak}, last=${lastWorkout?.toDateString()}`);

        if (!lastWorkout) {
          // First workout ever
          newStreak = 1;
        } else {
          // Normalize dates to midnight for calendar day comparison
          const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
          const lastWorkoutDay = new Date(lastWorkout.getFullYear(), lastWorkout.getMonth(), lastWorkout.getDate()).getTime();
          const yesterday = today - (24 * 60 * 60 * 1000);
          
          if (lastWorkoutDay === today) {
            // Already worked out today, preserve existing streak
            newStreak = Math.max(1, currentStreak);
            console.log(`[Streak] Already worked out today. Keeping: ${newStreak}`);
          } else if (lastWorkoutDay === yesterday) {
            // Worked out yesterday, increment streak
            newStreak = currentStreak + 1;
            console.log(`[Streak] Worked out yesterday. Incrementing: ${newStreak}`);
          } else {
            // Missed a day or more, reset to 1 (since they are working out NOW)
            newStreak = 1;
            console.log(`[Streak] Missed days. Resetting to 1.`);
          }
        }

        // Final safety check: if they are submitting a workout, the streak MUST be at least 1
        newStreak = Math.max(1, newStreak);
        console.log(`[Streak] Saving new streak: ${newStreak}`);

        await updateDoc(userRef, {
          totalRepsWeek: increment(workoutTotalReps),
          totalWorkouts: increment(1),
          xp: increment(xpEarned),
          streakCount: newStreak,
          lastWorkoutDate: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // Update local profile state for immediate leaderboard sync in step 4
        const updatedProfile = { ...profile, streakCount: newStreak };
        
        // 4. Update Leaderboard entry (moved up slightly or just use newStreak)
        const lbRef = doc(db, 'leaderboards/global/entries', user.uid);
        await setDoc(lbRef, {
          userId: user.uid,
          username: profile?.username || 'Athlete',
          photoURL: profile?.photoURL || '',
          streakCount: newStreak,
          xp: (profile?.xp || 0) + xpEarned,
          totalRepsWeek: (profile?.totalRepsWeek || 0) + workoutTotalReps,
        }, { merge: true });

      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      }

      // 3. Update PRs
      let hitPR = false;
      for (const ex of exercises) {
        const bestSet = Math.max(...ex.sets.map(s => s.reps));
        if (bestSet > 0) {
          try {
            const prRef = doc(db, `users/${user.uid}/prs`, ex.name);
            const prSnap = await getDoc(prRef);
            if (!prSnap.exists() || prSnap.data().value < bestSet) {
              hitPR = true;
              await setDoc(prRef, {
                userId: user.uid,
                exerciseName: ex.name,
                value: bestSet,
                unit: ex.name.includes('(sec)') ? 'seconds' : 'reps',
                date: serverTimestamp()
              });
            }
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/prs/${ex.name}`);
          }
        }
      }

      if (hitPR) {
        setShowCelebrate(true);
        setTimeout(() => navigate('/'), 2000);
      } else {
        navigate('/');
      }
    } catch (error) {
      console.error("Submission failed:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="pb-24 pt-8 px-4 max-w-lg mx-auto aura-low min-h-screen">
      <header className="flex items-center justify-between mb-8">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2 text-gray-500 hover:text-white transition-colors">
          <ChevronLeft size={24} />
        </button>
        <h1 className="text-xl font-black italic uppercase tracking-tighter text-glow-neon">Log // Protocol</h1>
        <div className="flex items-center gap-1.5 px-3 py-1 bg-brand-neon/10 border border-brand-neon/20 rounded-full">
           <Zap size={12} className="text-brand-neon" fill="currentColor" />
           <span className="text-[10px] font-black text-brand-neon uppercase">System Active</span>
        </div>
      </header>

      <div className="space-y-6">
        {exercises.map((ex, exIndex) => (
          <motion.div 
            key={exIndex}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="hud-card rounded-3xl overflow-hidden"
          >
            <div className="bg-white/5 px-5 py-4 flex justify-between items-center border-b border-brand-border">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-brand-blue/10 rounded-lg flex items-center justify-center text-brand-blue border border-brand-blue/20">
                  <BarChart3 size={16} />
                </div>
                <select 
                  value={ex.name}
                  onChange={(e) => {
                    const n = [...exercises];
                    n[exIndex].name = e.target.value;
                    setExercises(n);
                  }}
                  className="bg-transparent font-black tracking-tight text-white outline-none cursor-pointer uppercase italic text-sm"
                >
                  {EXERCISE_OPTIONS.map(opt => <option key={opt} value={opt} className="bg-brand-card">{opt}</option>)}
                </select>
              </div>
              <button 
                onClick={() => removeExercise(exIndex)}
                className="text-gray-600 hover:text-red-500 transition-colors p-1"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-5 space-y-4">
              {ex.sets.map((set, sIndex) => (
                <div key={sIndex} className="p-4 bg-white/5 border border-white/5 rounded-2xl relative overflow-hidden">
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-mono text-[10px] font-black text-brand-blue uppercase tracking-widest italic">Set {sIndex + 1}</span>
                    <BarChart3 size={12} className="text-gray-700" />
                  </div>
                  
                  <div className="grid grid-cols-4 gap-3">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[8px] font-black text-gray-500 uppercase tracking-widest text-center">Reps</label>
                      <input 
                        type="number"
                        placeholder="0"
                        value={set.reps || ''}
                        onChange={(e) => updateSet(exIndex, sIndex, 'reps', parseInt(e.target.value) || 0)}
                        className="bg-brand-dark/50 border border-brand-border rounded-xl px-2 py-3 font-mono text-center text-brand-neon focus:border-brand-neon outline-none text-lg"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[8px] font-black text-gray-500 uppercase tracking-widest text-center">Weight</label>
                      <input 
                        type="number"
                        placeholder="0"
                        value={set.weight || ''}
                        onChange={(e) => updateSet(exIndex, sIndex, 'weight', parseInt(e.target.value) || 0)}
                        className="bg-brand-dark/50 border border-brand-border rounded-xl px-2 py-3 font-mono text-center text-gray-300 focus:border-brand-blue outline-none text-lg"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[8px] font-black text-gray-500 uppercase tracking-widest text-center">Duration</label>
                      <input 
                        type="number"
                        placeholder="0"
                        value={set.duration || ''}
                        onChange={(e) => updateSet(exIndex, sIndex, 'duration', parseInt(e.target.value) || 0)}
                        className="bg-brand-dark/50 border border-brand-border rounded-xl px-2 py-3 font-mono text-center text-gray-300 focus:border-brand-purple outline-none text-lg"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[8px] font-black text-gray-500 uppercase tracking-widest text-center">RPE</label>
                      <input 
                         type="number"
                         min="1"
                         max="10"
                         placeholder="0"
                         value={set.rpe || ''}
                         onChange={(e) => updateSet(exIndex, sIndex, 'rpe', parseInt(e.target.value) || 0)}
                         className="bg-brand-dark/50 border border-brand-border rounded-xl px-2 py-3 font-mono text-center text-orange-500 focus:border-orange-500 outline-none text-lg"
                      />
                    </div>
                  </div>
                </div>
              ))}
              
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => addSet(exIndex)}
                className="w-full py-3 border border-dashed border-brand-border rounded-2xl text-gray-500 hover:text-brand-blue hover:border-brand-blue/50 transition-all text-[10px] font-black uppercase tracking-[0.2em] flex items-center justify-center gap-2"
              >
                <Plus size={14} /> Add Set Phase
              </motion.button>
            </div>
          </motion.div>
        ))}

        <button 
          onClick={addExercise}
          className="w-full py-5 border-2 border-dashed border-brand-border rounded-3xl text-gray-600 font-black uppercase tracking-[0.3em] hover:text-white hover:border-white/20 transition-all flex items-center justify-center gap-3 text-xs mb-10"
        >
          <TrendingUp size={20} /> Add Next Exercise
        </button>

        <button 
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="w-full bg-brand-neon text-brand-dark py-5 rounded-3xl font-black text-xl uppercase italic tracking-tighter glow-neon flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
        >
          {isSubmitting ? (
             <div className="w-6 h-6 border-4 border-brand-dark border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <Save size={24} /> Commit Entry
            </>
          )}
        </button>
      </div>

      {/* PR Celebration Overlay */}
      <AnimatePresence>
        {showCelebrate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-brand-dark/90 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.5, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              className="text-center"
            >
              <div className="w-32 h-32 bg-brand-neon rounded-full flex items-center justify-center mx-auto mb-6 glow-neon shadow-[0_0_50px_rgba(214,0,128,0.5)]">
                <Award size={64} className="text-brand-dark" />
              </div>
              <h2 className="text-5xl font-black italic uppercase tracking-tighter text-brand-neon mb-2">NEW PR_</h2>
              <p className="text-white font-bold uppercase tracking-[0.4em] text-sm animate-pulse">Maximum Potential Unlocked</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
