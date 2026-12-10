import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BatteryCharging,
  Timer,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  X,
  ChevronRight,
  ChevronLeft,
  Flame,
  Dumbbell,
  Trophy,
} from 'lucide-react';
import { EXERCISE_LIBRARY } from '../data/exercises';
import { getRankForXp } from './VisualWidgets';
import { TiltSpotlightCard, BorderBeamCard } from './MotionPrimitives';

/**
 * 1. Real-Time Muscle Recovery Battery (0% - 100%)
 */
const RECOVERY_MUSCLES = ['Chest', 'Back', 'Shoulders', 'Legs', 'Arms', 'Core'];

export const MuscleRecoveryCard: React.FC<{ workoutHistory: any[] }> = ({
  workoutHistory,
}) => {
  const recoveryStats = useMemo(() => {
    const now = Date.now();
    // Standard 48-hour recovery window scaled by set volume
    const recoveryWindowMs = 48 * 60 * 60 * 1000;

    return RECOVERY_MUSCLES.map((muscle) => {
      let fatigueAccum = 0;
      let latestHoursAgo: number | null = null;

      workoutHistory.forEach((w) => {
        const completedMs = new Date(w.completed_at).getTime();
        const elapsedMs = now - completedMs;
        if (elapsedMs < 0 || elapsedMs > recoveryWindowMs * 1.5) return;

        let setsForMuscle = 0;
        (w.workout_exercises || []).forEach((we: any) => {
          const libMatch = EXERCISE_LIBRARY.find(
            (item) => item.name.toLowerCase() === (we.exercise_name || '').toLowerCase()
          );
          const m = we.muscle_group || libMatch?.muscle || '';
          if (m.toLowerCase() === muscle.toLowerCase()) {
            setsForMuscle += 1;
          }
        });

        if (setsForMuscle > 0) {
          const hrsAgo = elapsedMs / (1000 * 60 * 60);
          if (latestHoursAgo === null || hrsAgo < latestHoursAgo) {
            latestHoursAgo = hrsAgo;
          }
          // Each set creates ~12% initial fatigue, decaying linearly over 48-60h
          const initialFatigue = Math.min(100, setsForMuscle * 13);
          const decayFactor = Math.max(0, 1 - elapsedMs / recoveryWindowMs);
          fatigueAccum += initialFatigue * decayFactor;
        }
      });

      const pct = Math.max(5, Math.min(100, Math.round(100 - fatigueAccum)));
      const hoursLeft =
        pct >= 95 ? 0 : Math.max(1, Math.round(((100 - pct) / 100) * 36));

      return { muscle, pct, hoursLeft };
    });
  }, [workoutHistory]);

  return (
    <div className="bg-[#111114] p-5 rounded-3xl border border-white/10 space-y-3.5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-black text-xs uppercase tracking-widest flex items-center gap-1.5 text-zinc-200">
            <BatteryCharging className="w-4 h-4 text-[#B8FF00]" /> Muscle Recovery Battery
          </h3>
          <p className="text-[11px] text-zinc-400">
            Live readiness based on your last 48h set volume
          </p>
        </div>
        <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-black text-emerald-300">
          LIVE BIO
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {recoveryStats.map((item) => {
          const isPrimed = item.pct >= 85;
          const isModerate = item.pct >= 50 && item.pct < 85;
          const barColor = isPrimed
            ? 'bg-[#B8FF00]'
            : isModerate
            ? 'bg-amber-400'
            : 'bg-rose-500';
          const textColor = isPrimed
            ? 'text-[#B8FF00]'
            : isModerate
            ? 'text-amber-300'
            : 'text-rose-400';

          return (
            <div
              key={item.muscle}
              className="rounded-2xl bg-zinc-900/80 border border-white/5 p-3 space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-white">{item.muscle}</span>
                <span className={`font-mono text-xs font-black ${textColor}`}>
                  {item.pct}%
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-950">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${item.pct}%` }}
                  transition={{ type: 'spring', stiffness: 140, damping: 22 }}
                  className={`h-full rounded-full ${barColor}`}
                />
              </div>

              <p className="text-[10px] text-zinc-400">
                {item.hoursLeft === 0 ? 'Primed to train' : `Full recovery in ~${item.hoursLeft}h`}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * 2. Web Audio Beeps + HIIT / EMOM / Tabata Interval Timer
 */
function playIntervalBeep(freq = 880, duration = 0.14) {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Ignore audio context restrictions
  }
}

export const IntervalTimerCard: React.FC<{ onHaptic?: (p?: number | number[]) => void }> = ({
  onHaptic,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [workSec, setWorkSec] = useState(40);
  const [restSec, setRestSec] = useState(20);
  const [totalRounds, setTotalRounds] = useState(8);

  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<'work' | 'rest' | 'done'>('work');
  const [currentRound, setCurrentRound] = useState(1);
  const [secondsLeft, setSecondsLeft] = useState(40);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) {
          if (prev <= 4) playIntervalBeep(660, 0.09);
          return prev - 1;
        }
        // Phase transition
        if (phase === 'work') {
          if (currentRound >= totalRounds) {
            setRunning(false);
            setPhase('done');
            playIntervalBeep(1046, 0.35);
            onHaptic?.([60, 40, 120]);
            return 0;
          }
          setPhase('rest');
          playIntervalBeep(523, 0.22);
          onHaptic?.([40, 30, 40]);
          return restSec;
        } else {
          setCurrentRound((r) => r + 1);
          setPhase('work');
          playIntervalBeep(987, 0.25);
          onHaptic?.(60);
          return workSec;
        }
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [running, phase, currentRound, totalRounds, workSec, restSec, onHaptic]);

  const applyPreset = (w: number, r: number, rnd: number) => {
    setRunning(false);
    setWorkSec(w);
    setRestSec(r);
    setTotalRounds(rnd);
    setPhase('work');
    setCurrentRound(1);
    setSecondsLeft(w);
  };

  return (
    <div className="bg-[#111114] p-4 rounded-3xl border border-white/10 space-y-3">
      <div
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-between cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-sky-500/15 border border-sky-500/35 flex items-center justify-center text-sky-400">
            <Timer className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-black uppercase text-white">
              HIIT / EMOM / Tabata Timer
            </p>
            <p className="text-[11px] text-zinc-400">
              Intervals for bike sprints, rowing &amp; conditioning
            </p>
          </div>
        </div>
        <span className="text-xs font-black text-sky-400">
          {expanded ? 'HIDE' : 'OPEN'}
        </span>
      </div>

      {expanded && (
        <div className="space-y-3 pt-1 animate-tab-enter">
          {/* Quick Presets */}
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset(20, 10, 8)}
              className="flex-1 rounded-xl bg-zinc-900 border border-white/5 py-1.5 text-[10px] font-black text-zinc-300 hover:border-[#B8FF00]"
            >
              TABATA (20/10×8)
            </button>
            <button
              type="button"
              onClick={() => applyPreset(40, 20, 10)}
              className="flex-1 rounded-xl bg-zinc-900 border border-white/5 py-1.5 text-[10px] font-black text-zinc-300 hover:border-[#B8FF00]"
            >
              SPRINT (40/20×10)
            </button>
            <button
              type="button"
              onClick={() => applyPreset(60, 0, 10)}
              className="flex-1 rounded-xl bg-zinc-900 border border-white/5 py-1.5 text-[10px] font-black text-zinc-300 hover:border-[#B8FF00]"
            >
              EMOM (60s×10)
            </button>
          </div>

          {/* Active Countdown Display */}
          <div
            className={`rounded-2xl p-4 text-center border transition-colors ${
              phase === 'work'
                ? 'bg-[#B8FF00]/12 border-[#B8FF00]/40'
                : phase === 'rest'
                ? 'bg-amber-500/12 border-amber-500/40'
                : 'bg-sky-500/12 border-sky-500/40'
            }`}
          >
            <p
              className={`text-[10px] font-black uppercase tracking-widest ${
                phase === 'work'
                  ? 'text-[#B8FF00]'
                  : phase === 'rest'
                  ? 'text-amber-300'
                  : 'text-sky-300'
              }`}
            >
              {phase === 'done'
                ? 'CONDITIONING COMPLETE!'
                : `${phase.toUpperCase()} · ROUND ${currentRound} / ${totalRounds}`}
            </p>
            <p className="font-mono text-4xl font-black text-white my-1 tabular-nums">
              0:{String(secondsLeft).padStart(2, '0')}
            </p>

            <div className="flex justify-center gap-2 mt-2">
              <button
                type="button"
                onClick={() => {
                  if (phase === 'done') applyPreset(workSec, restSec, totalRounds);
                  setRunning(!running);
                }}
                className="flex items-center gap-1.5 rounded-xl bg-[#B8FF00] px-5 py-2 text-xs font-black text-black active:scale-95 transition"
              >
                {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {running ? 'PAUSE' : 'START'}
              </button>
              <button
                type="button"
                onClick={() => applyPreset(workSec, restSec, totalRounds)}
                className="flex items-center gap-1 rounded-xl bg-zinc-900 border border-white/10 px-3.5 py-2 text-xs font-bold text-zinc-300"
              >
                <RotateCcw className="w-3.5 h-3.5" /> RESET
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * 3. Interactive "REP CLUB Wrapped" Story Deck Modal
 */
export const RepClubWrappedModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  athleteName: string;
  clubName: string;
  xp: number;
  streak: number;
  workoutHistory: any[];
}> = ({ isOpen, onClose, athleteName, clubName, xp, streak, workoutHistory }) => {
  const [slideIdx, setSlideIdx] = useState(0);

  const stats = useMemo(() => {
    let totalKg = 0;
    let totalSets = 0;
    let totalMins = 0;
    const freq: Record<string, number> = {};

    workoutHistory.forEach((w) => {
      totalMins += Number(w.duration_minutes) || 0;
      (w.workout_exercises || []).forEach((we: any) => {
        totalSets += 1;
        totalKg += (Number(we.weight) || 0) * (Number(we.reps) || 0);
        const name = we.exercise_name || 'Lift';
        freq[name] = (freq[name] || 0) + 1;
      });
    });

    const topLift =
      Object.entries(freq).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Barbell Bench Press';
    // Fun real-world comparison (~1,900 kg midsize SUV)
    const suvEquiv = Math.max(1, Math.round((totalKg / 1900) * 10) / 10);

    return {
      totalKg: Math.round(totalKg),
      totalSets,
      totalMins,
      sessions: workoutHistory.length,
      topLift,
      suvEquiv,
    };
  }, [workoutHistory]);

  const rank = getRankForXp(xp).current;

  const slides = [
    {
      tag: 'REP CLUB WRAPPED',
      title: `${athleteName}'s Iron Recap`,
      bigStat: `${stats.sessions} SESSIONS`,
      sub: `${stats.totalMins} minutes locked in with ${clubName}.`,
      accent: '#B8FF00',
      icon: Flame,
    },
    {
      tag: 'TOTAL TONNAGE MOVED',
      title: 'Heavy Metal Volume',
      bigStat: `${stats.totalKg.toLocaleString()} KG`,
      sub: `That's the weight of ~${stats.suvEquiv} full-size SUVs across ${stats.totalSets} sets.`,
      accent: '#38BDF8',
      icon: Dumbbell,
    },
    {
      tag: 'SIGNATURE MOVEMENT',
      title: 'Most Trained Lift',
      bigStat: stats.topLift.toUpperCase(),
      sub: `Current Streak: ${streak} days · Division: ${rank.name} (${xp} XP).`,
      accent: '#FACC15',
      icon: Trophy,
    },
  ];

  const current = slides[slideIdx];
  const Icon = current.icon;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4"
        >
          <div className="w-full max-w-sm">
            <BorderBeamCard accent={current.accent}>
              <TiltSpotlightCard className="p-6 space-y-6 relative">
                {/* Story Progress Bars */}
                <div className="flex gap-1.5 pr-8">
                  {slides.map((_, idx) => (
                    <div
                      key={idx}
                      className="h-1 flex-1 rounded-full bg-zinc-800 overflow-hidden"
                    >
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: idx <= slideIdx ? '100%' : '0%',
                          backgroundColor: current.accent,
                        }}
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="absolute right-4 top-4 rounded-full bg-zinc-900 p-2 text-zinc-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>

                <motion.div
                  key={slideIdx}
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  className="py-6 space-y-4 text-center"
                >
                  <div
                    className="mx-auto h-14 w-14 rounded-2xl flex items-center justify-center border"
                    style={{
                      color: current.accent,
                      borderColor: `${current.accent}55`,
                      backgroundColor: `${current.accent}18`,
                    }}
                  >
                    <Icon className="w-7 h-7" />
                  </div>

                  <p
                    className="text-[10px] font-black tracking-[0.22em]"
                    style={{ color: current.accent }}
                  >
                    {current.tag}
                  </p>
                  <h3 className="text-lg font-extrabold text-zinc-300">{current.title}</h3>
                  <p
                    className="text-3xl font-black tracking-tight leading-tight"
                    style={{ color: current.accent }}
                  >
                    {current.bigStat}
                  </p>
                  <p className="text-xs text-zinc-400 leading-relaxed max-w-xs mx-auto">
                    {current.sub}
                  </p>
                </motion.div>

                {/* Story Navigation Controls */}
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    disabled={slideIdx === 0}
                    onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                    className="flex items-center gap-1 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-300 disabled:opacity-30"
                  >
                    <ChevronLeft className="w-4 h-4" /> Prev
                  </button>

                  {slideIdx < slides.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setSlideIdx((i) => i + 1)}
                      className="flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-black text-black"
                      style={{ backgroundColor: current.accent }}
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSlideIdx(0);
                        onClose();
                      }}
                      className="flex items-center gap-1 rounded-xl bg-[#B8FF00] px-4 py-2 text-xs font-black text-black"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> DONE
                    </button>
                  )}
                </div>
              </TiltSpotlightCard>
            </BorderBeamCard>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};