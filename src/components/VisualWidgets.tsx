import React, { useEffect, useState } from 'react';
import { Shield, Flame, Zap, Crown, Sparkles, X } from 'lucide-react';

export interface RankTier {
  name: string;
  minXp: number;
  maxXp: number;
  color: string;
  glow: string;
  bgGradient: string;
}

export const RANK_TIERS: RankTier[] = [
  {
    name: 'IRON',
    minXp: 0,
    maxXp: 250,
    color: '#A1A1AA',
    glow: 'rgba(161, 161, 170, 0.25)',
    bgGradient: 'from-zinc-700/30 to-zinc-900/80',
  },
  {
    name: 'BRONZE',
    minXp: 250,
    maxXp: 600,
    color: '#F59E0B',
    glow: 'rgba(245, 158, 11, 0.3)',
    bgGradient: 'from-amber-600/25 to-zinc-900/90',
  },
  {
    name: 'SILVER',
    minXp: 600,
    maxXp: 1100,
    color: '#E2E8F0',
    glow: 'rgba(226, 232, 240, 0.3)',
    bgGradient: 'from-slate-300/20 to-zinc-900/90',
  },
  {
    name: 'GOLD',
    minXp: 1100,
    maxXp: 1800,
    color: '#FACC15',
    glow: 'rgba(250, 204, 21, 0.35)',
    bgGradient: 'from-yellow-500/25 to-zinc-900/90',
  },
  {
    name: 'PLATINUM',
    minXp: 1800,
    maxXp: 2800,
    color: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.35)',
    bgGradient: 'from-sky-500/25 to-zinc-900/90',
  },
  {
    name: 'TITAN',
    minXp: 2800,
    maxXp: 5000,
    color: '#B8FF00',
    glow: 'rgba(184, 255, 0, 0.45)',
    bgGradient: 'from-[#B8FF00]/25 to-zinc-900/95',
  },
];

export function getRankForXp(xp: number): {
  current: RankTier;
  next: RankTier | null;
  progressPct: number;
} {
  let idx = 0;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (xp >= RANK_TIERS[i].minXp) idx = i;
  }
  const current = RANK_TIERS[idx];
  const next = RANK_TIERS[idx + 1] || null;
  if (!next) return { current, next: null, progressPct: 100 };
  const span = next.minXp - current.minXp;
  const progressPct = Math.min(100, Math.max(4, ((xp - current.minXp) / span) * 100));
  return { current, next, progressPct };
}

/* Smooth Number Counter Hook */
export function useAnimatedNumber(target: number, durationMs = 550): number {
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    let startTimestamp: number | null = null;
    const startVal = display;
    const delta = target - startVal;
    if (delta === 0) return;

    let frameId: number;
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const elapsed = timestamp - startTimestamp;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + delta * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, durationMs]);

  return display;
}

/* ============================================================================
   1. LIFTOFF-STYLE RANK EMBLEM & CIRCULAR XP GAUGE
============================================================================ */
export const RankHeroBanner: React.FC<{
  xp: number;
  streak: number;
  workoutsCount: number;
  weeklyGoal: number;
  weeklyDone: number;
  checkedInToday: boolean;
}> = ({ xp, streak, workoutsCount, weeklyGoal, weeklyDone, checkedInToday }) => {
  const { current, next, progressPct } = getRankForXp(xp);
  const animatedXp = useAnimatedNumber(xp);
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPct / 100) * circumference;

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br ${current.bgGradient} p-5 shadow-2xl transition-all duration-300`}
    >
      <div
        className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full blur-3xl animate-pulse"
        style={{ backgroundColor: current.glow }}
      />

      <div className="flex items-center justify-between gap-4">
        {/* Circular Rank Gauge */}
        <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
          <svg className="h-24 w-24 -rotate-90 transform" viewBox="0 0 84 84">
            <circle
              cx="42"
              cy="42"
              r={radius}
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="6"
              fill="transparent"
            />
            <circle
              cx="42"
              cy="42"
              r={radius}
              stroke={current.color}
              strokeWidth="6"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
              className="transition-all duration-700 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <Crown className="h-5 w-5 transition-transform duration-300 hover:scale-110" style={{ color: current.color }} />
            <span
              className="mt-0.5 text-[10px] font-black tracking-widest"
              style={{ color: current.color }}
            >
              {current.name}
            </span>
          </div>
        </div>

        {/* Right Info */}
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                checkedInToday
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-[#B8FF00]/15 text-[#B8FF00] border border-[#B8FF00]/30'
              }`}
            >
              <Zap className="h-3 w-3" />
              {checkedInToday ? 'Locked In Today' : 'Ready to Lift'}
            </span>

            <div className="flex items-center gap-1 rounded-xl bg-orange-500/15 border border-orange-500/30 px-2.5 py-1 text-xs font-black text-orange-400">
              <Flame className="h-3.5 w-3.5 fill-orange-400 animate-flame" /> {streak}d
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black tracking-tight text-white tabular-nums">
                {animatedXp.toLocaleString()} XP
              </span>
              {next && (
                <span className="text-[11px] font-semibold text-zinc-400">
                  / {next.minXp} for {next.name}
                </span>
              )}
            </div>
          </div>

          {/* Weekly Target Pill Bar */}
          <div className="flex items-center gap-1.5 pt-0.5">
            {Array.from({ length: Math.max(1, weeklyGoal) }).map((_, idx) => {
              const filled = idx < weeklyDone;
              return (
                <div
                  key={idx}
                  className={`h-2 flex-1 rounded-full transition-all duration-500 ${
                    filled
                      ? 'bg-[#B8FF00] shadow-[0_0_10px_rgba(184,255,0,0.5)] scale-y-110'
                      : 'bg-white/10'
                  }`}
                />
              );
            })}
            <span className="ml-1 text-[10px] font-extrabold text-zinc-300">
              {weeklyDone}/{weeklyGoal} wk
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Mini Telemetry */}
      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center">
        <div>
          <p className="text-[10px] font-bold uppercase text-zinc-400">Division</p>
          <p className="text-xs font-black" style={{ color: current.color }}>
            {current.name} TIER
          </p>
        </div>
        <div className="border-x border-white/10">
          <p className="text-[10px] font-bold uppercase text-zinc-400">Sessions</p>
          <p className="text-xs font-black text-white">{workoutsCount} Logged</p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase text-zinc-400">Next Rank</p>
          <p className="text-xs font-black text-zinc-200">
            {next ? `${next.minXp - xp} XP` : 'MAXED'}
          </p>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   2. ANATOMICAL MUSCLE HEATMAP (FRONT & BACK SILHOUETTE)
============================================================================ */
export const MuscleHeatmapCard: React.FC<{
  muscleSets: Record<string, number>;
}> = ({ muscleSets }) => {
  const getFill = (muscle: string) => {
    const sets = muscleSets[muscle] || 0;
    if (sets >= 6) return '#B8FF00';
    if (sets >= 3) return '#65A30D';
    if (sets >= 1) return '#3F6212';
    return '#27272A';
  };

  const musclesList = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Core'];

  return (
    <div className="rounded-3xl border border-white/10 bg-[#111114] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-black uppercase tracking-widest text-white flex items-center gap-1.5">
            <Shield className="h-4 w-4 text-[#B8FF00]" /> 7-Day Muscle Heatmap
          </h3>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            Highlighted zones show muscles trained this week
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-400">
          <span className="h-2.5 w-2.5 rounded-sm bg-zinc-800 inline-block" /> Fresh
          <span className="h-2.5 w-2.5 rounded-sm bg-[#B8FF00] inline-block ml-1" /> Trained
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-2xl bg-zinc-950/90 p-3 border border-white/5">
        <div className="flex flex-col items-center">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
            Front
          </span>
          <svg viewBox="0 0 120 210" className="h-44 w-auto">
            <circle cx="60" cy="18" r="11" fill="#27272A" />
            <rect x="55" y="29" width="10" height="8" rx="3" fill="#27272A" />
            <ellipse cx="34" cy="46" rx="9" ry="8" fill={getFill('Shoulders')} className="transition-colors duration-500" />
            <ellipse cx="86" cy="46" rx="9" ry="8" fill={getFill('Shoulders')} className="transition-colors duration-500" />
            <path d="M41 40 Q60 44 79 40 L76 62 Q60 66 44 62 Z" fill={getFill('Chest')} className="transition-colors duration-500" />
            <rect x="47" y="65" width="26" height="36" rx="6" fill={getFill('Core')} className="transition-colors duration-500" />
            <rect x="24" y="54" width="10" height="26" rx="5" fill={getFill('Biceps')} className="transition-colors duration-500" />
            <rect x="86" y="54" width="10" height="26" rx="5" fill={getFill('Biceps')} className="transition-colors duration-500" />
            <rect x="22" y="82" width="9" height="24" rx="4" fill="#27272A" />
            <rect x="89" y="82" width="9" height="24" rx="4" fill="#27272A" />
            <rect x="41" y="105" width="16" height="46" rx="7" fill={getFill('Legs')} className="transition-colors duration-500" />
            <rect x="63" y="105" width="16" height="46" rx="7" fill={getFill('Legs')} className="transition-colors duration-500" />
            <rect x="43" y="155" width="12" height="38" rx="5" fill={getFill('Legs')} className="transition-colors duration-500" />
            <rect x="65" y="155" width="12" height="38" rx="5" fill={getFill('Legs')} className="transition-colors duration-500" />
          </svg>
        </div>

        <div className="flex flex-col items-center">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
            Back
          </span>
          <svg viewBox="0 0 120 210" className="h-44 w-auto">
            <circle cx="60" cy="18" r="11" fill="#27272A" />
            <rect x="55" y="29" width="10" height="8" rx="3" fill="#27272A" />
            <ellipse cx="34" cy="46" rx="9" ry="8" fill={getFill('Shoulders')} className="transition-colors duration-500" />
            <ellipse cx="86" cy="46" rx="9" ry="8" fill={getFill('Shoulders')} className="transition-colors duration-500" />
            <path d="M40 39 L80 39 L74 82 L46 82 Z" fill={getFill('Back')} className="transition-colors duration-500" />
            <rect x="48" y="84" width="24" height="16" rx="4" fill={getFill('Back')} className="transition-colors duration-500" />
            <rect x="24" y="54" width="10" height="26" rx="5" fill={getFill('Triceps')} className="transition-colors duration-500" />
            <rect x="86" y="54" width="10" height="26" rx="5" fill={getFill('Triceps')} className="transition-colors duration-500" />
            <rect x="22" y="82" width="9" height="24" rx="4" fill="#27272A" />
            <rect x="89" y="82" width="9" height="24" rx="4" fill="#27272A" />
            <rect x="41" y="103" width="16" height="48" rx="7" fill={getFill('Legs')} className="transition-colors duration-500" />
            <rect x="63" y="103" width="16" height="48" rx="7" fill={getFill('Legs')} className="transition-colors duration-500" />
            <rect x="43" y="155" width="12" height="38" rx="5" fill={getFill('Legs')} className="transition-colors duration-500" />
            <rect x="65" y="155" width="12" height="38" rx="5" fill={getFill('Legs')} className="transition-colors duration-500" />
          </svg>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {musclesList.map((m) => {
          const count = muscleSets[m] || 0;
          return (
            <span
              key={m}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border transition-all ${
                count > 0
                  ? 'border-[#B8FF00]/40 bg-[#B8FF00]/10 text-[#B8FF00]'
                  : 'border-white/5 bg-zinc-900/70 text-zinc-500'
              }`}
            >
              {m}: {count} sets
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   3. KINETIC PR & WORKOUT COMPLETE CELEBRATION OVERLAY
============================================================================ */
export interface CelebrationData {
  type: 'pr' | 'workout';
  title: string;
  subtitle: string;
  badgeText: string;
  accentColor?: string;
}

export const CelebrationOverlay: React.FC<{
  data: CelebrationData | null;
  onClose: () => void;
}> = ({ data, onClose }) => {
  if (!data) return null;

  const accent = data.accentColor || (data.type === 'pr' ? '#FACC15' : '#B8FF00');
  const particles = [
    { left: '18%', delay: '0s', char: '⚡' },
    { left: '34%', delay: '0.1s', char: '👑' },
    { left: '52%', delay: '0.05s', char: '🔥' },
    { left: '68%', delay: '0.15s', char: '✨' },
    { left: '82%', delay: '0.08s', char: '💪' },
  ];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xs overflow-hidden rounded-3xl border border-white/15 bg-[#121216] p-6 text-center shadow-2xl animate-modal-spring"
      >
        {/* Radial Spotlight */}
        <div
          className="pointer-events-none absolute inset-x-0 -top-16 mx-auto h-40 w-40 rounded-full blur-3xl"
          style={{ backgroundColor: `${accent}45` }}
        />

        {/* Floating Particle Burst */}
        {particles.map((p, idx) => (
          <span
            key={idx}
            style={{ left: p.left, animationDelay: p.delay }}
            className="pointer-events-none absolute bottom-12 text-lg animate-confetti"
          >
            {p.char}
          </span>
        ))}

        <button
          onClick={onClose}
          className="absolute right-3.5 top-3.5 rounded-full bg-white/5 p-1.5 text-zinc-400 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div
          className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl border-2 shadow-xl"
          style={{
            borderColor: accent,
            backgroundColor: `${accent}20`,
            boxShadow: `0 0 35px ${accent}40`,
          }}
        >
          {data.type === 'pr' ? (
            <Crown className="h-10 w-10" style={{ color: accent }} />
          ) : (
            <Sparkles className="h-10 w-10" style={{ color: accent }} />
          )}
        </div>

        <span
          className="inline-block rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest"
          style={{ backgroundColor: `${accent}22`, color: accent }}
        >
          {data.badgeText}
        </span>

        <h3 className="mt-3 text-2xl font-black tracking-tight text-white">{data.title}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">{data.subtitle}</p>

        <button
          onClick={onClose}
          style={{ backgroundColor: accent }}
          className="mt-6 w-full rounded-2xl py-3 text-xs font-black uppercase tracking-wider text-black active:scale-95 transition"
        >
          LET&apos;S KEEP GOING →
        </button>
      </div>
    </div>
  );
};