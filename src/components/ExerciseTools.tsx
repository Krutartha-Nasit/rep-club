import React, { useState, useEffect, useRef } from 'react';
import {
  Search, X, BookOpen, CheckCircle2, AlertTriangle,
  RefreshCw, Timer, Play, Pause, RotateCcw, Plus, Minus, Sparkles
} from 'lucide-react';
import {
  EXERCISE_LIBRARY,
  type ExerciseItem,
  type MuscleGroup,
  type EquipmentType,
} from '../data/exercises';

const MUSCLE_TABS: ('All' | MuscleGroup)[] = [
  'All',
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Legs',
  'Core',
  'Cardio',
];

const EQUIPMENT_TABS: ('All' | EquipmentType)[] = [
  'All',
  'Barbell',
  'Dumbbell',
  'Cable',
  'Machine',
  'Bodyweight',
  'Kettlebell',
];

// Clean Web Audio chime so no external MP3 files are needed
function playTimerDoneChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const notes = [587.33, 880, 1174.66]; // D5 -> A5 -> D6 crisp athletic chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.12);
      gain.gain.setValueAtTime(0.18, ctx.currentTime + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.12 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.12);
      osc.stop(ctx.currentTime + idx * 0.12 + 0.36);
    });
  } catch {
    // AudioContext blocked if no prior user gesture
  }
  if ('vibrate' in navigator) {
    navigator.vibrate([220, 100, 220, 100, 350]);
  }
}

/* ============================================================================
   1. EXERCISE LIBRARY & FORM GUIDE MODAL
============================================================================ */
interface ExerciseLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectExercise?: (exercise: ExerciseItem) => void;
}

export const ExerciseLibraryModal: React.FC<ExerciseLibraryModalProps> = ({
  isOpen,
  onClose,
  onSelectExercise,
}) => {
  const [query, setQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<'All' | MuscleGroup>('All');
  const [selectedEquipment, setSelectedEquipment] = useState<'All' | EquipmentType>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const filtered = EXERCISE_LIBRARY.filter((ex) => {
    const matchesQuery =
      ex.name.toLowerCase().includes(query.toLowerCase()) ||
      ex.secondaryMuscles.some((m) => m.toLowerCase().includes(query.toLowerCase()));
    const matchesMuscle = selectedMuscle === 'All' || ex.muscle === selectedMuscle;
    const matchesEquip = selectedEquipment === 'All' || ex.equipment === selectedEquipment;
    return matchesQuery && matchesMuscle && matchesEquip;
  });

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#09090B]/95 backdrop-blur-md">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-[#CCFF00]" />
          <h2 className="text-base font-extrabold tracking-tight text-white">
            EXERCISE LIBRARY & FORM GUIDE
          </h2>
        </div>
        <button
          onClick={onClose}
          className="rounded-full bg-zinc-900 p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Search & Filters */}
      <div className="space-y-2.5 border-b border-zinc-800/80 bg-zinc-950 px-4 py-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bench, curl, RDL, rear delts..."
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-3 text-sm text-white placeholder-zinc-500 focus:border-[#CCFF00] focus:outline-none"
          />
        </div>

        {/* Muscle Pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {MUSCLE_TABS.map((muscle) => (
            <button
              key={muscle}
              onClick={() => setSelectedMuscle(muscle)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
                selectedMuscle === muscle
                  ? 'bg-[#CCFF00] text-black'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white'
              }`}
            >
              {muscle}
            </button>
          ))}
        </div>

        {/* Equipment Pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {EQUIPMENT_TABS.map((eq) => (
            <button
              key={eq}
              onClick={() => setSelectedEquipment(eq)}
              className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                selectedEquipment === eq
                  ? 'border-[#CCFF00]/60 bg-[#CCFF00]/15 text-[#CCFF00]'
                  : 'border-zinc-800 bg-zinc-900/60 text-zinc-400'
              }`}
            >
              {eq}
            </button>
          ))}
        </div>
      </div>

      {/* Exercise Cards */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4 pb-24">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 text-center text-sm text-zinc-400">
            No exercises matched "{query}". Try clearing a filter.
          </div>
        ) : (
          filtered.map((ex) => {
            const isExpanded = expandedId === ex.id;
            return (
              <div
                key={ex.id}
                className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/70 transition"
              >
                <div
                  onClick={() => setExpandedId(isExpanded ? null : ex.id)}
                  className="flex cursor-pointer items-center justify-between p-3.5"
                >
                  <div className="space-y-1 pr-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-white">{ex.name}</span>
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#CCFF00]">
                        {ex.muscle}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <span>{ex.equipment}</span>
                      <span>•</span>
                      <span>{ex.category}</span>
                      <span>•</span>
                      <span className="text-zinc-300">
                        Rest: {Math.floor(ex.defaultRestSec / 60)}:
                        {String(ex.defaultRestSec % 60).padStart(2, '0')}
                      </span>
                    </div>
                  </div>

                  {onSelectExercise && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectExercise(ex);
                        onClose();
                      }}
                      className="shrink-0 rounded-xl bg-[#CCFF00] px-3 py-2 text-xs font-extrabold text-black active:scale-95"
                    >
                      + ADD
                    </button>
                  )}
                </div>

                {/* Expandable Form & Cue Guide */}
                {isExpanded && (
                  <div className="space-y-3 border-t border-zinc-800 bg-zinc-950/80 p-3.5 text-xs">
                    <div>
                      <span className="font-semibold text-zinc-400">Secondary Muscles: </span>
                      <span className="text-zinc-200">{ex.secondaryMuscles.join(', ')}</span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-[#CCFF00]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>EXECUTION CUES</span>
                      </div>
                      <ul className="space-y-1 pl-4 text-zinc-200 list-disc">
                        {ex.cues.map((cue, idx) => (
                          <li key={idx}>{cue}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-amber-400">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>AVOID THESE MISTAKES</span>
                      </div>
                      <ul className="space-y-1 pl-4 text-zinc-300 list-disc">
                        {ex.mistakes.map((m, idx) => (
                          <li key={idx}>{m}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="flex items-center gap-1 font-bold text-zinc-400">
                        <RefreshCw className="h-3 w-3" /> Swaps:
                      </span>
                      {ex.swaps.map((swap) => (
                        <span
                          key={swap}
                          className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-300"
                        >
                          {swap}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

/* ============================================================================
   2. SMART FLOATING REST TIMER PILL (AUTO-TRIGGER + WAKE LOCK + CHIME)
============================================================================ */
interface SmartRestTimerPillProps {
  triggerSeconds: number | null;
  triggerKey: number;
  exerciseLabel?: string;
}

export const SmartRestTimerPill: React.FC<SmartRestTimerPillProps> = ({
  triggerSeconds,
  triggerKey,
  exerciseLabel,
}) => {
  const [totalSec, setTotalSec] = useState(90);
  const [remainingSec, setRemainingSec] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  // Auto-start whenever a set is completed
  useEffect(() => {
    if (triggerSeconds && triggerSeconds > 0) {
      setTotalSec(triggerSeconds);
      setRemainingSec(triggerSeconds);
      setIsRunning(true);
      setIsOpen(true);
    }
  }, [triggerSeconds, triggerKey]);

  // Keep screen awake during active rest countdown
  useEffect(() => {
    const manageWakeLock = async () => {
      try {
        if (isRunning && 'wakeLock' in navigator) {
          wakeLockRef.current = await (
            navigator as unknown as {
              wakeLock: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
            }
          ).wakeLock.request('screen');
        } else if (!isRunning && wakeLockRef.current) {
          await wakeLockRef.current.release();
          wakeLockRef.current = null;
        }
      } catch {
        // Ignore if battery saver blocks WakeLock
      }
    };
    manageWakeLock();
  }, [isRunning]);

  // Countdown tick
  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          playTimerDoneChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  const startPreset = (sec: number) => {
    setTotalSec(sec);
    setRemainingSec(sec);
    setIsRunning(true);
    setIsOpen(true);
  };

  const adjustTime = (delta: number) => {
    setRemainingSec((prev) => Math.max(0, prev + delta));
    setTotalSec((prev) => Math.max(15, prev + delta));
  };

  const mins = Math.floor(remainingSec / 60);
  const secs = String(remainingSec % 60).padStart(2, '0');
  const progressPct = totalSec > 0 ? Math.min(100, (remainingSec / totalSec) * 100) : 0;

  if (!isOpen && !isRunning) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/90 px-3 py-1.5 text-xs font-bold text-zinc-200 shadow-lg hover:border-[#CCFF00]/50"
      >
        <Timer className="h-3.5 w-3.5 text-[#CCFF00]" />
        <span>Rest Timer</span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-20 left-3 right-3 z-40 mx-auto max-w-md overflow-hidden rounded-2xl border border-zinc-800 bg-[#121215]/95 p-3 shadow-2xl backdrop-blur-md">
      {/* Progress Bar */}
      <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
        <div
          className="h-full bg-[#CCFF00] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            <Sparkles className="h-3 w-3 text-[#CCFF00]" />
            <span>{exerciseLabel ? `Rest • ${exerciseLabel}` : 'Smart Rest Timer'}</span>
          </div>
          <div
            className={`font-mono text-2xl font-black tracking-tight ${
              remainingSec === 0 ? 'text-[#CCFF00]' : 'text-white'
            }`}
          >
            {remainingSec === 0 ? 'NEXT SET ⚡' : `${mins}:${secs}`}
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => adjustTime(-15)}
            className="rounded-lg bg-zinc-800 px-2 py-1.5 text-xs font-bold text-zinc-300 active:scale-95"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => adjustTime(15)}
            className="rounded-lg bg-zinc-800 px-2 py-1.5 text-xs font-bold text-zinc-300 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setIsRunning((r) => !r)}
            className="rounded-xl bg-[#CCFF00] p-2 text-black active:scale-95"
          >
            {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button
            onClick={() => {
              setIsRunning(false);
              setRemainingSec(totalSec);
            }}
            className="rounded-xl bg-zinc-800 p-2 text-zinc-300 active:scale-95"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            onClick={() => {
              setIsRunning(false);
              setIsOpen(false);
            }}
            className="rounded-xl p-1.5 text-zinc-500 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Quick Presets */}
      <div className="mt-2.5 flex gap-1.5">
        {[60, 90, 120, 180].map((sec) => (
          <button
            key={sec}
            onClick={() => startPreset(sec)}
            className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 py-1 text-[11px] font-bold text-zinc-300 hover:border-[#CCFF00]/50 hover:text-[#CCFF00]"
          >
            {sec < 120 ? `${sec}s` : `${sec / 60}m`}
          </button>
        ))}
      </div>
    </div>
  );
};