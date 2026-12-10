import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Skull, Flame, Disc, X, TrendingUp, Trophy, Sparkles } from 'lucide-react';
import { BorderBeamCard, TiltSpotlightCard, RollingCounter } from './MotionPrimitives';

/**
 * Weekly Co-Op Crew Raid Boss (Monday -> Sunday)
 */
export const CrewRaidBossCard: React.FC<{
  clubWorkouts: any[];
  members: { id: string; display_name: string }[];
  currentUserId: string;
  onClaimRaidBonus: () => void;
}> = ({ clubWorkouts, members, currentUserId, onClaimRaidBonus }) => {
  // Compute current week boundaries (Monday 00:00 -> Sunday 23:59)
  const { startOfWeekMs, weekKey, bossTargetKg, bossName } = useMemo(() => {
    const now = new Date();
    const day = now.getDay(); // 0=Sun, 1=Mon...
    const diffToMon = day === 0 ? -6 : 1 - day;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMon);
    monday.setHours(0, 0, 0, 0);

    const key = `rep_club_raid_claimed_${monday.toISOString().slice(0, 10)}_${currentUserId}`;
    const memberCount = Math.max(1, members.length);
    // Scales dynamically with crew size: 15,000 kg per member
    const target = memberCount * 15000;
    const bosses = ['IRON TITAN', 'COLOSSUS OF VOLUME', 'APEX LEVIATHAN', 'OBSIDIAN JUGGERNAUT'];
    const bossIdx = Math.floor(monday.getTime() / (7 * 86400000)) % bosses.length;

    return {
      startOfWeekMs: monday.getTime(),
      weekKey: key,
      bossTargetKg: target,
      bossName: bosses[bossIdx],
    };
  }, [members.length, currentUserId]);

  const [claimed, setClaimed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(weekKey) === '1';
    } catch {
      return false;
    }
  });

  const { totalDamageKg, damageByMember } = useMemo(() => {
    let total = 0;
    const perUser: Record<string, number> = {};

    clubWorkouts.forEach((w) => {
      const t = new Date(w.completed_at).getTime();
      if (t < startOfWeekMs) return;
      const vol = (w.workout_exercises || []).reduce(
        (acc: number, we: any) => acc + (Number(we.weight) || 0) * (Number(we.reps) || 0),
        0
      );
      total += vol;
      perUser[w.user_id] = (perUser[w.user_id] || 0) + vol;
    });

    const ranked = Object.entries(perUser)
      .map(([uid, dmg]) => ({
        uid,
        name: members.find((m) => m.id === uid)?.display_name || 'Member',
        dmg: Math.round(dmg),
      }))
      .sort((a, b) => b.dmg - a.dmg);

    return { totalDamageKg: Math.round(total), damageByMember: ranked };
  }, [clubWorkouts, startOfWeekMs, members]);

  const defeated = totalDamageKg >= bossTargetKg;
  const hpRemaining = Math.max(0, bossTargetKg - totalDamageKg);
  const dmgPct = Math.min(100, Math.round((totalDamageKg / Math.max(1, bossTargetKg)) * 100));

  const handleClaim = () => {
    try {
      localStorage.setItem(weekKey, '1');
    } catch {
      // Ignore storage error
    }
    setClaimed(true);
    onClaimRaidBonus();
  };

  return (
    <BorderBeamCard accent={defeated ? '#FACC15' : '#FB7185'}>
      <TiltSpotlightCard
        glowColor={defeated ? 'rgba(250, 204, 21, 0.16)' : 'rgba(251, 113, 133, 0.16)'}
        className="p-4 space-y-3"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              className={`h-9 w-9 rounded-xl flex items-center justify-center border ${
                defeated
                  ? 'bg-amber-400/15 border-amber-400/40 text-amber-300'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-400'
              }`}
            >
              <Skull className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-rose-400 flex items-center gap-1">
                <Flame className="w-3 h-3" /> WEEKLY CO-OP RAID BOSS
              </span>
              <h3 className="text-sm font-black text-white">{bossName}</h3>
            </div>
          </div>

          <span className="rounded-full bg-zinc-900 border border-white/10 px-2.5 py-1 font-mono text-[10px] font-black text-[#B8FF00]">
            +200 XP BOUNTY
          </span>
        </div>

        {/* Boss Health Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px] font-mono font-bold">
            <span className="text-zinc-300">
              DEALT: <RollingCounter value={totalDamageKg} suffix="kg" className="text-[#B8FF00]" />
            </span>
            <span className="text-zinc-400">
              {defeated ? 'BOSS SLAIN!' : `${hpRemaining.toLocaleString()} kg HP LEFT`}
            </span>
          </div>

          <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-950 border border-white/10 p-0.5">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${dmgPct}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              className={`h-full rounded-full ${
                defeated
                  ? 'bg-gradient-to-r from-amber-400 to-[#B8FF00]'
                  : 'bg-gradient-to-r from-rose-500 via-orange-400 to-[#B8FF00]'
              }`}
            />
          </div>
        </div>

        {/* Top Damage Dealers */}
        {damageByMember.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {damageByMember.slice(0, 3).map((m, i) => (
              <span
                key={m.uid}
                className="rounded-lg bg-zinc-900/90 border border-white/5 px-2 py-1 text-[10px] font-bold text-zinc-300"
              >
                {i === 0 ? '⚔️' : '•'} {m.name}:{' '}
                <span className="font-mono text-[#B8FF00]">{m.dmg.toLocaleString()}kg</span>
              </span>
            ))}
          </div>
        )}

        {defeated && !claimed && (
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={handleClaim}
            className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#B8FF00] py-2.5 text-xs font-black text-black shadow-[0_0_20px_rgba(184,255,0,0.4)]"
          >
            <Trophy className="w-4 h-4" /> CLAIM +200 RAID BOSS XP
          </motion.button>
        )}
      </TiltSpotlightCard>
    </BorderBeamCard>
  );
};

/**
 * Interactive Gym-Floor Barbell Plate Calculator + Warm-Up Ramp Modal
 */
const PLATE_SPECS = [
  { weight: 25, color: 'bg-red-500', height: 'h-20' },
  { weight: 20, color: 'bg-blue-500', height: 'h-20' },
  { weight: 15, color: 'bg-amber-400', height: 'h-16' },
  { weight: 10, color: 'bg-emerald-500', height: 'h-14' },
  { weight: 5, color: 'bg-zinc-200', height: 'h-11' },
  { weight: 2.5, color: 'bg-zinc-500', height: 'h-9' },
  { weight: 1.25, color: 'bg-zinc-600', height: 'h-7' },
];

export const PlateCalculatorModal: React.FC<{
  targetWeight: number | null;
  exerciseName?: string;
  onClose: () => void;
}> = ({ targetWeight, exerciseName, onClose }) => {
  const [barWeight, setBarWeight] = useState<number>(20);
  const [customTarget, setCustomTarget] = useState<number>(targetWeight || 60);

  React.useEffect(() => {
    if (targetWeight !== null) setCustomTarget(targetWeight || 60);
  }, [targetWeight]);

  const platesPerSide = useMemo(() => {
    let rem = Math.max(0, (customTarget - barWeight) / 2);
    const loaded: typeof PLATE_SPECS = [];
    for (const p of PLATE_SPECS) {
      while (rem >= p.weight - 0.001) {
        loaded.push(p);
        rem = Math.round((rem - p.weight) * 100) / 100;
      }
    }
    return loaded;
  }, [customTarget, barWeight]);

  const warmups = useMemo(() => {
    if (customTarget <= barWeight) return [];
    const round25 = (n: number) => Math.max(barWeight, Math.round(n / 2.5) * 2.5);
    return [
      { pct: 'Bar', weight: barWeight, reps: 10 },
      { pct: '50%', weight: round25(customTarget * 0.5), reps: 6 },
      { pct: '70%', weight: round25(customTarget * 0.7), reps: 3 },
      { pct: '85%', weight: round25(customTarget * 0.85), reps: 1 },
    ];
  }, [customTarget, barWeight]);

  return (
    <AnimatePresence>
      {targetWeight !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
        >
          <motion.div
            initial={{ scale: 0.9, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.92, y: 12, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            className="w-full max-w-sm rounded-3xl border border-white/15 bg-[#101014] p-5 space-y-4 shadow-2xl relative"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 rounded-full bg-zinc-900 p-2 text-zinc-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-[#B8FF00]">
                <Disc className="w-3.5 h-3.5" /> BARBELL PLATE LOADER
              </span>
              <h3 className="text-lg font-black text-white truncate pr-8">
                {exerciseName || 'Working Weight'}
              </h3>
            </div>

            {/* Target Weight & Bar Selector */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-zinc-950 border border-white/10 p-2.5">
                <label className="text-[10px] font-bold uppercase text-zinc-400">Target (kg)</label>
                <input
                  type="number"
                  step="2.5"
                  value={customTarget}
                  onChange={(e) => setCustomTarget(Number(e.target.value))}
                  className="w-full bg-transparent font-mono text-lg font-black text-[#B8FF00] outline-none"
                />
              </div>
              <div className="rounded-2xl bg-zinc-950 border border-white/10 p-2.5">
                <label className="text-[10px] font-bold uppercase text-zinc-400">Barbell</label>
                <div className="flex gap-1.5 mt-1">
                  {[20, 15].map((bw) => (
                    <button
                      key={bw}
                      type="button"
                      onClick={() => setBarWeight(bw)}
                      className={`flex-1 rounded-lg py-1 font-mono text-xs font-black ${
                        barWeight === bw
                          ? 'bg-[#B8FF00] text-black'
                          : 'bg-zinc-900 text-zinc-400'
                      }`}
                    >
                      {bw}kg
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Visual Barbell Sleeve */}
            <div className="rounded-2xl bg-zinc-950 border border-white/10 p-4 space-y-2">
              <p className="text-[10px] font-black uppercase text-zinc-400">
                Load Per Side ({Math.max(0, (customTarget - barWeight) / 2)} kg / side)
              </p>

              <div className="flex items-center h-24 px-2">
                {/* Bar Collar */}
                <div className="h-3 w-8 bg-zinc-600 rounded-l" />
                <div className="h-7 w-2.5 bg-zinc-400 rounded-sm mr-1" />
                {/* Loaded Plates */}
                {platesPerSide.length === 0 ? (
                  <span className="text-xs font-bold text-zinc-500 pl-2">Empty Bar Only</span>
                ) : (
                  <div className="flex items-center gap-1">
                    {platesPerSide.map((p, idx) => (
                      <motion.div
                        key={`${p.weight}-${idx}`}
                        initial={{ x: 24, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: idx * 0.04, type: 'spring', stiffness: 450, damping: 24 }}
                        className={`w-4 ${p.height} ${p.color} rounded-sm flex items-center justify-center shadow-md`}
                      >
                        <span className="-rotate-90 text-[8px] font-black text-black">
                          {p.weight}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                )}
                {/* Remaining Sleeve */}
                <div className="h-3 flex-1 bg-zinc-700 rounded-r ml-1" />
              </div>

              {platesPerSide.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {platesPerSide.map((p, idx) => (
                    <span
                      key={idx}
                      className="rounded-md bg-zinc-900 border border-white/10 px-2 py-0.5 font-mono text-[10px] font-black text-white"
                    >
                      {p.weight}kg
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Auto Warm-Up Ramp */}
            {warmups.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[10px] font-black uppercase text-zinc-400 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[#B8FF00]" /> Smart Warm-Up Ramp
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {warmups.map((w, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-zinc-900/90 border border-white/5 p-2 text-center"
                    >
                      <p className="text-[9px] font-bold text-zinc-400">{w.pct}</p>
                      <p className="font-mono text-xs font-black text-white">{w.weight}kg</p>
                      <p className="text-[10px] font-bold text-[#B8FF00]">×{w.reps}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/**
 * Progressive Overload Smart Nudge Strip
 */
export const OverloadNudgeBadge: React.FC<{
  prevWeight: number;
  prevReps: number;
  onApplyOverload: (nextWeight: number) => void;
}> = ({ prevWeight, prevReps, onApplyOverload }) => {
  const suggestedWeight = prevWeight > 0 ? prevWeight + 2.5 : 22.5;
  return (
    <div className="flex items-center justify-between rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1.5 text-[11px]">
      <span className="text-emerald-300 font-semibold flex items-center gap-1">
        <TrendingUp className="w-3.5 h-3.5 shrink-0" />
        Goal: Beat {prevWeight}kg × {prevReps}
      </span>
      <motion.button
        whileTap={{ scale: 0.92 }}
        type="button"
        onClick={() => onApplyOverload(suggestedWeight)}
        className="rounded-lg bg-emerald-400/20 hover:bg-emerald-400/30 border border-emerald-400/40 px-2 py-0.5 font-mono text-[10px] font-black text-emerald-200"
      >
        +2.5kg ({suggestedWeight}kg)
      </motion.button>
    </div>
  );
};