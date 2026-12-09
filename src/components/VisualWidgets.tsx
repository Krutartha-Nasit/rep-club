import React from 'react';
import { Shield, Flame, Zap, Crown } from 'lucide-react';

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
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPct / 100) * circumference;

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br ${current.bgGradient} p-5 shadow-2xl`}
    >
      {/* Subtle Radial Glow */}
      <div
        className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full blur-3xl"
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
              className="transition-all duration-700"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <Crown className="h-5 w-5" style={{ color: current.color }} />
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
              <Flame className="h-3.5 w-3.5 fill-orange-400" /> {streak}d
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black tracking-tight text-white">
                {xp.toLocaleString()} XP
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
                  className={`h-2 flex-1 rounded-full transition-all ${
                    filled
                      ? 'bg-[#B8FF00] shadow-[0_0_10px_rgba(184,255,0,0.45)]'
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
    if (sets >= 6) return '#B8FF00'; // Hot / High Volume
    if (sets >= 3) return '#65A30D'; // Trained
    if (sets >= 1) return '#3F6212'; // Lightly Hit
    return '#27272A'; // Fresh / Untrained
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

      {/* Front + Back SVG Body Map */}
      <div className="grid grid-cols-2 gap-3 rounded-2xl bg-zinc-950/90 p-3 border border-white/5">
        {/* FRONT VIEW */}
        <div className="flex flex-col items-center">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
            Front
          </span>
          <svg viewBox="0 0 120 210" className="h-44 w-auto">
            {/* Head & Neck */}
            <circle cx="60" cy="18" r="11" fill="#27272A" />
            <rect x="55" y="29" width="10" height="8" rx="3" fill="#27272A" />
            {/* Shoulders (Front Delts) */}
            <ellipse cx="34" cy="46" rx="9" ry="8" fill={getFill('Shoulders')} />
            <ellipse cx="86" cy="46" rx="9" ry="8" fill={getFill('Shoulders')} />
            {/* Chest (Pecs) */}
            <path d="M41 40 Q60 44 79 40 L76 62 Q60 66 44 62 Z" fill={getFill('Chest')} />
            {/* Core (Abs) */}
            <rect x="47" y="65" width="26" height="36" rx="6" fill={getFill('Core')} />
            {/* Biceps */}
            <rect x="24" y="54" width="10" height="26" rx="5" fill={getFill('Biceps')} />
            <rect x="86" y="54" width="10" height="26" rx="5" fill={getFill('Biceps')} />
            {/* Forearms */}
            <rect x="22" y="82" width="9" height="24" rx="4" fill="#27272A" />
            <rect x="89" y="82" width="9" height="24" rx="4" fill="#27272A" />
            {/* Quads (Legs) */}
            <rect x="41" y="105" width="16" height="46" rx="7" fill={getFill('Legs')} />
            <rect x="63" y="105" width="16" height="46" rx="7" fill={getFill('Legs')} />
            {/* Calves */}
            <rect x="43" y="155" width="12" height="38" rx="5" fill={getFill('Legs')} />
            <rect x="65" y="155" width="12" height="38" rx="5" fill={getFill('Legs')} />
          </svg>
        </div>

        {/* BACK VIEW */}
        <div className="flex flex-col items-center">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
            Back
          </span>
          <svg viewBox="0 0 120 210" className="h-44 w-auto">
            {/* Head & Neck */}
            <circle cx="60" cy="18" r="11" fill="#27272A" />
            <rect x="55" y="29" width="10" height="8" rx="3" fill="#27272A" />
            {/* Rear Delts */}
            <ellipse cx="34" cy="46" rx="9" ry="8" fill={getFill('Shoulders')} />
            <ellipse cx="86" cy="46" rx="9" ry="8" fill={getFill('Shoulders')} />
            {/* Upper & Mid Back / Lats */}
            <path d="M40 39 L80 39 L74 82 L46 82 Z" fill={getFill('Back')} />
            {/* Lower Back */}
            <rect x="48" y="84" width="24" height="16" rx="4" fill={getFill('Back')} />
            {/* Triceps */}
            <rect x="24" y="54" width="10" height="26" rx="5" fill={getFill('Triceps')} />
            <rect x="86" y="54" width="10" height="26" rx="5" fill={getFill('Triceps')} />
            {/* Forearms */}
            <rect x="22" y="82" width="9" height="24" rx="4" fill="#27272A" />
            <rect x="89" y="82" width="9" height="24" rx="4" fill="#27272A" />
            {/* Glutes & Hamstrings (Legs) */}
            <rect x="41" y="103" width="16" height="48" rx="7" fill={getFill('Legs')} />
            <rect x="63" y="103" width="16" height="48" rx="7" fill={getFill('Legs')} />
            {/* Calves */}
            <rect x="43" y="155" width="12" height="38" rx="5" fill={getFill('Legs')} />
            <rect x="65" y="155" width="12" height="38" rx="5" fill={getFill('Legs')} />
          </svg>
        </div>
      </div>

      {/* Muscle Volume Pills */}
      <div className="flex flex-wrap gap-1.5">
        {musclesList.map((m) => {
          const count = muscleSets[m] || 0;
          return (
            <span
              key={m}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border ${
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