import React, { useState } from 'react';
import {
  Swords,
  Trophy,
  Download,
  Share2,
  X,
  Dumbbell,
  Clock,
  Layers,
  Flame,
  Check,
  Sparkles,
} from 'lucide-react';
import { getRankForXp } from './VisualWidgets';

export interface DuelRecord {
  id: string;
  group_id: string;
  challenger_id: string;
  opponent_id: string;
  metric: 'volume' | 'workouts' | 'sets';
  xp_stake: number;
  starts_at: string;
  ends_at: string;
  winner_claimed_by: string | null;
}

export interface FlexReceiptData {
  athleteName: string;
  username: string;
  xp: number;
  clubName: string;
  inviteCode: string;
  workoutTitle: string;
  dateStr: string;
  durationMins: number;
  totalVolumeKg: number;
  totalSets: number;
  exercises: { name: string; bestSet: string; setCount: number }[];
}

export const CrewDuelsSection: React.FC<{
  duels: DuelRecord[];
  members: { id: string; display_name: string; username: string; xp: number }[];
  currentUserId: string;
  clubWorkouts: any[];
  onCreateDuel: (opponentId: string, metric: 'volume' | 'workouts' | 'sets') => Promise<void>;
  onClaimDuelWin: (duel: DuelRecord) => Promise<void>;
}> = ({
  duels,
  members,
  currentUserId,
  clubWorkouts,
  onCreateDuel,
  onClaimDuelWin,
}) => {
  const opponents = members.filter((m) => m.id !== currentUserId);
  const [selectedOpponent, setSelectedOpponent] = useState<string>(opponents[0]?.id || '');
  const [metric, setMetric] = useState<'volume' | 'workouts' | 'sets'>('volume');
  const [creating, setCreating] = useState(false);

  const computeScore = (userId: string, duel: DuelRecord): number => {
    const startMs = new Date(duel.starts_at).getTime();
    const endMs = new Date(duel.ends_at).getTime();
    const relevant = clubWorkouts.filter((w) => {
      const t = new Date(w.completed_at).getTime();
      return w.user_id === userId && t >= startMs && t <= endMs;
    });

    if (duel.metric === 'workouts') {
      return relevant.length;
    }
    if (duel.metric === 'sets') {
      return relevant.reduce((sum, w) => sum + (w.workout_exercises?.length || 0), 0);
    }
    // Total volume lifted (kg)
    return Math.round(
      relevant.reduce(
        (sum, w) =>
          sum +
          (w.workout_exercises || []).reduce(
            (sAcc: number, we: any) =>
              sAcc + (Number(we.weight) || 0) * (Number(we.reps) || 0),
            0
          ),
        0
      )
    );
  };

  const handleLaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = selectedOpponent || opponents[0]?.id;
    if (!targetId) return;
    setCreating(true);
    await onCreateDuel(targetId, metric);
    setCreating(false);
  };

  return (
    <div className="bg-[#111114] p-5 rounded-3xl border border-white/10 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-black text-base flex items-center gap-2 text-white">
            <Swords className="w-5 h-5 text-[#B8FF00]" /> 1v1 Crew Duels
          </h3>
          <p className="text-[11px] text-zinc-400">
            7-day head-to-head battles · Winner claims +150 XP
          </p>
        </div>
        <span className="rounded-full bg-[#B8FF00]/15 border border-[#B8FF00]/30 px-2.5 py-0.5 text-[10px] font-black text-[#B8FF00]">
          LIVE TELEMETRY
        </span>
      </div>

      {/* Launch New Duel Form */}
      {opponents.length === 0 ? (
        <div className="rounded-2xl bg-zinc-900/70 border border-white/5 p-3.5 text-xs text-zinc-400">
          Invite a friend using your club code so you can challenge them to a 1v1 weekly duel!
        </div>
      ) : (
        <form
          onSubmit={handleLaunch}
          className="rounded-2xl bg-zinc-950/90 border border-white/5 p-3.5 space-y-2.5"
        >
          <p className="text-[10px] font-black uppercase tracking-wider text-zinc-400">
            Call Out a Teammate
          </p>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={selectedOpponent || opponents[0]?.id}
              onChange={(e) => setSelectedOpponent(e.target.value)}
              className="rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs font-bold text-white outline-none focus:border-[#B8FF00]"
            >
              {opponents.map((op) => (
                <option key={op.id} value={op.id}>
                  vs {op.display_name}
                </option>
              ))}
            </select>

            <select
              value={metric}
              onChange={(e) => setMetric(e.target.value as any)}
              className="rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs font-bold text-[#B8FF00] outline-none focus:border-[#B8FF00]"
            >
              <option value="volume">Total Volume (kg)</option>
              <option value="workouts">Workouts Logged</option>
              <option value="sets">Total Sets Completed</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full rounded-xl bg-[#B8FF00] hover:bg-[#a6e600] py-2.5 text-xs font-black text-black active:scale-95 transition"
          >
            {creating ? 'ISSUING CHALLENGE...' : '⚔️ START 7-DAY DUEL (+150 XP STAKE)'}
          </button>
        </form>
      )}

      {/* Active & Completed Duels */}
      {duels.length === 0 ? (
        <p className="text-xs text-zinc-500">No active duels yet. Start one above!</p>
      ) : (
        <div className="space-y-3">
          {duels.map((d) => {
            const p1 = members.find((m) => m.id === d.challenger_id);
            const p2 = members.find((m) => m.id === d.opponent_id);
            const s1 = computeScore(d.challenger_id, d);
            const s2 = computeScore(d.opponent_id, d);
            const total = Math.max(1, s1 + s2);
            const p1Pct = s1 === 0 && s2 === 0 ? 50 : Math.round((s1 / total) * 100);

            const isEnded = new Date(d.ends_at).getTime() <= Date.now();
            const daysLeft = Math.max(
              0,
              Math.ceil((new Date(d.ends_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
            );
            const unitLabel =
              d.metric === 'volume' ? 'kg' : d.metric === 'workouts' ? 'sessions' : 'sets';

            const userWon =
              isEnded &&
              !d.winner_claimed_by &&
              ((currentUserId === d.challenger_id && s1 > s2) ||
                (currentUserId === d.opponent_id && s2 > s1));

            return (
              <div
                key={d.id}
                className="rounded-2xl bg-zinc-900/90 border border-white/10 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between text-[10px] font-black uppercase">
                  <span className="text-[#B8FF00]">
                    {d.metric === 'volume'
                      ? 'TONNAGE BATTLE'
                      : d.metric === 'workouts'
                      ? 'CONSISTENCY BATTLE'
                      : 'SET VOLUME BATTLE'}
                  </span>
                  <span className="text-zinc-400">
                    {d.winner_claimed_by
                      ? 'COMPLETED ✓'
                      : isEnded
                      ? 'TIME UP'
                      : `${daysLeft}d left`}
                  </span>
                </div>

                {/* Head-to-Head Scoreboard */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-black text-white">
                      {p1?.display_name || 'Challenger'}
                    </p>
                    <p className="font-mono text-sm font-black text-[#B8FF00]">
                      {s1.toLocaleString()} {unitLabel}
                    </p>
                  </div>
                  <span className="rounded-lg bg-zinc-950 px-2 py-1 text-[10px] font-black text-zinc-500">
                    VS
                  </span>
                  <div className="text-right">
                    <p className="text-xs font-black text-white">
                      {p2?.display_name || 'Opponent'}
                    </p>
                    <p className="font-mono text-sm font-black text-sky-400">
                      {s2.toLocaleString()} {unitLabel}
                    </p>
                  </div>
                </div>

                {/* Tug-of-War Progress Bar */}
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-sky-500/30 flex">
                  <div
                    className="h-full bg-[#B8FF00] transition-all duration-500"
                    style={{ width: `${p1Pct}%` }}
                  />
                </div>

                {userWon && (
                  <button
                    type="button"
                    onClick={() => onClaimDuelWin(d)}
                    className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#B8FF00] py-2 text-xs font-black text-black animate-pulse"
                  >
                    <Trophy className="w-3.5 h-3.5" /> CLAIM +{d.xp_stake} XP VICTORY REWARD
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const WorkoutFlexReceiptModal: React.FC<{
  data: FlexReceiptData | null;
  onClose: () => void;
  onToast: (msg: string) => void;
}> = ({ data, onClose, onToast }) => {
  const [exporting, setExporting] = useState(false);

  if (!data) return null;

  const rank = getRankForXp(data.xp).current;

  const renderReceiptCanvas = (): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    const width = 1080;
    const height = 1350;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;

    // Deep obsidian background
    ctx.fillStyle = '#070709';
    ctx.fillRect(0, 0, width, height);

    // Subtle neon radial glow at top
    const grad = ctx.createRadialGradient(540, 120, 40, 540, 120, 620);
    grad.addColorStop(0, 'rgba(184, 255, 0, 0.22)');
    grad.addColorStop(1, 'rgba(7, 7, 9, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Outer card border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(64, 64, width - 128, height - 128, 48);
    ctx.stroke();

    ctx.fillStyle = '#111115';
    ctx.fill();

    // Top Brand Header
    ctx.fillStyle = '#B8FF00';
    ctx.font = '900 34px system-ui, -apple-system, sans-serif';
    ctx.fillText('REP CLUB // VERIFIED RECEIPT', 120, 165);

    ctx.fillStyle = '#A1A1AA';
    ctx.font = '700 26px monospace';
    ctx.fillText(`${data.clubName.toUpperCase()} · ${data.dateStr}`, 120, 212);

    // Workout Title
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 62px system-ui, -apple-system, sans-serif';
    ctx.fillText(data.workoutTitle.slice(0, 24), 120, 315);

    // Athlete + Division Pill
    ctx.fillStyle = rank.color;
    ctx.font = '900 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(`@${data.username.toUpperCase()} · ${rank.name} DIVISION`, 120, 370);

    // 3 Telemetry Boxes
    const stats = [
      { label: 'DURATION', val: `${data.durationMins} MIN` },
      { label: 'VOLUME', val: `${data.totalVolumeKg.toLocaleString()} KG` },
      { label: 'SETS', val: `${data.totalSets} SETS` },
    ];
    stats.forEach((st, idx) => {
      const boxX = 120 + idx * 285;
      const boxY = 425;
      ctx.fillStyle = '#18181F';
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, 265, 145, 26);
      ctx.fill();

      ctx.fillStyle = '#A1A1AA';
      ctx.font = '800 22px system-ui, sans-serif';
      ctx.fillText(st.label, boxX + 26, boxY + 52);

      ctx.fillStyle = idx === 1 ? '#B8FF00' : '#FFFFFF';
      ctx.font = '900 38px monospace';
      ctx.fillText(st.val, boxX + 26, boxY + 110);
    });

    // Divider
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(120, 625);
    ctx.lineTo(width - 120, 625);
    ctx.stroke();

    // Exercise Breakdown
    ctx.fillStyle = '#A1A1AA';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('SESSION BREAKDOWN', 120, 675);

    data.exercises.slice(0, 6).forEach((ex, idx) => {
      const y = 740 + idx * 78;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 30px system-ui, sans-serif';
      ctx.fillText(`${ex.setCount}×  ${ex.name.slice(0, 28)}`, 120, y);

      ctx.fillStyle = '#B8FF00';
      ctx.font = '800 28px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(ex.bestSet, width - 120, y);
      ctx.textAlign = 'left';
    });

    // Footer Invite Stamp
    ctx.fillStyle = '#18181F';
    ctx.beginPath();
    ctx.roundRect(120, height - 210, width - 240, 95, 24);
    ctx.fill();

    ctx.fillStyle = '#B8FF00';
    ctx.font = '900 28px monospace';
    ctx.fillText(`JOIN CREW · INVITE CODE: ${data.inviteCode}`, 155, height - 152);

    return canvas;
  };

  const handleDownloadOrShare = async (mode: 'download' | 'share') => {
    setExporting(true);
    try {
      const canvas = renderReceiptCanvas();
      const blob: Blob | null = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (!blob) throw new Error('Could not generate image');

      const fileName = `rep-club-${data.workoutTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });

      if (
        mode === 'share' &&
        typeof navigator !== 'undefined' &&
        navigator.canShare &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: `${data.workoutTitle} — REP CLUB`,
          text: `Locked in ${data.workoutTitle} (${data.totalVolumeKg.toLocaleString()} kg lifted) on REP CLUB!`,
          files: [file],
        });
        onToast('Shared workout receipt!');
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
        onToast('Saved high-res PNG flex card!');
      }
    } catch {
      onToast('Could not export image on this browser.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-tab-enter">
      <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-[#0D0D11] p-5 shadow-2xl space-y-4 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-zinc-900 p-2 text-zinc-400 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Visual Receipt Preview */}
        <div className="rounded-2xl border border-[#B8FF00]/35 bg-gradient-to-b from-[#161813] to-[#0A0A0D] p-4 space-y-3.5 shadow-[0_0_30px_rgba(184,255,0,0.12)]">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-widest text-[#B8FF00]">
              <Sparkles className="w-3 h-3" /> REP CLUB RECEIPT
            </span>
            <span className="font-mono text-[10px] text-zinc-400">{data.dateStr}</span>
          </div>

          <div>
            <h3 className="text-xl font-black text-white leading-tight">{data.workoutTitle}</h3>
            <p className="text-xs font-bold mt-0.5" style={{ color: rank.color }}>
              {data.athleteName} (@{data.username}) · {rank.name}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-black/50 border border-white/5 p-2">
              <p className="text-[9px] font-bold text-zinc-400 flex items-center gap-1">
                <Clock className="w-2.5 h-2.5" /> TIME
              </p>
              <p className="font-mono text-xs font-black text-white mt-0.5">
                {data.durationMins}m
              </p>
            </div>
            <div className="rounded-xl bg-black/50 border border-white/5 p-2">
              <p className="text-[9px] font-bold text-zinc-400 flex items-center gap-1">
                <Dumbbell className="w-2.5 h-2.5 text-[#B8FF00]" /> TONNAGE
              </p>
              <p className="font-mono text-xs font-black text-[#B8FF00] mt-0.5">
                {data.totalVolumeKg.toLocaleString()}kg
              </p>
            </div>
            <div className="rounded-xl bg-black/50 border border-white/5 p-2">
              <p className="text-[9px] font-bold text-zinc-400 flex items-center gap-1">
                <Layers className="w-2.5 h-2.5" /> SETS
              </p>
              <p className="font-mono text-xs font-black text-white mt-0.5">
                {data.totalSets}
              </p>
            </div>
          </div>

          <div className="border-t border-dashed border-white/15 pt-2.5 space-y-1.5">
            {data.exercises.slice(0, 5).map((ex, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs">
                <span className="font-bold text-zinc-200 truncate pr-2">
                  {ex.setCount}× {ex.name}
                </span>
                <span className="font-mono text-[11px] font-black text-[#B8FF00] shrink-0">
                  {ex.bestSet}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-xl bg-zinc-950/90 border border-white/10 px-3 py-2 text-[10px] font-mono">
            <span className="text-zinc-400 flex items-center gap-1">
              <Flame className="w-3 h-3 text-[#B8FF00]" /> {data.clubName}
            </span>
            <span className="font-black text-[#B8FF00]">CODE: {data.inviteCode}</span>
          </div>
        </div>

        {/* Share / Download Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={exporting}
            onClick={() => handleDownloadOrShare('download')}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 py-3 text-xs font-black text-white active:scale-95 transition"
          >
            <Download className="w-3.5 h-3.5" /> SAVE PNG
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => handleDownloadOrShare('share')}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#B8FF00] py-3 text-xs font-black text-black active:scale-95 transition"
          >
            <Share2 className="w-3.5 h-3.5" /> SHARE CARD
          </button>
        </div>
      </div>
    </div>
  );
};