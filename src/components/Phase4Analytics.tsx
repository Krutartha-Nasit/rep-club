import React, { useState, useMemo, useEffect } from 'react';
import { Crown, TrendingUp, Smartphone, Download, Trophy, Sparkles } from 'lucide-react';

interface PrRecord {
  exerciseName: string;
  bestWeight: number;
  bestReps: number;
  bestE1rm: number;
  dateStr: string;
  history: { date: string; e1rm: number; weight: number; reps: number }[];
}

export const InstallAppBanner: React.FC<{ onToast: (msg: string) => void }> = ({ onToast }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;
    setIsStandalone(standalone);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (isStandalone) return null;

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
        onToast('Installing REP CLUB to your home screen!');
      }
    } else {
      onToast('Tap your browser Share / Menu button → "Add to Home Screen" for full-screen mode!');
    }
  };

  return (
    <div className="rounded-3xl border border-[#B8FF00]/30 bg-gradient-to-r from-[#161911] to-[#111114] p-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-2xl bg-[#B8FF00]/15 border border-[#B8FF00]/40 flex items-center justify-center shrink-0">
          <Smartphone className="w-5 h-5 text-[#B8FF00]" />
        </div>
        <div>
          <p className="text-xs font-black text-white uppercase">Install Full-Screen App</p>
          <p className="text-[11px] text-zinc-400">
            Zero browser bars + offline gym mode
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={handleInstall}
        className="shrink-0 flex items-center gap-1 rounded-xl bg-[#B8FF00] px-3.5 py-2 text-xs font-black text-black active:scale-95 transition"
      >
        <Download className="w-3.5 h-3.5" /> INSTALL
      </button>
    </div>
  );
};

export const StrengthAnalyticsSection: React.FC<{ workoutHistory: any[] }> = ({
  workoutHistory,
}) => {
  const prMap = useMemo(() => {
    const map: Record<string, PrRecord> = {};
    // Process chronologically from oldest to newest
    const sorted = [...workoutHistory].sort(
      (a, b) => new Date(a.completed_at).getTime() - new Date(b.completed_at).getTime()
    );

    sorted.forEach((w) => {
      const dateLabel = new Date(w.completed_at).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
      const sessionBestByEx: Record<
        string,
        { name: string; e1rm: number; weight: number; reps: number }
      > = {};

      (w.workout_exercises || []).forEach((we: any) => {
        const rawName = (we.exercise_name || '').trim();
        const wt = Number(we.weight) || 0;
        const rp = Number(we.reps) || 0;
        if (!rawName || wt <= 0 || rp <= 0) return;

        // Epley formula for Estimated 1RM
        const e1rm = Math.round(wt * (1 + rp / 30) * 10) / 10;
        const key = rawName.toLowerCase();

        if (!sessionBestByEx[key] || e1rm > sessionBestByEx[key].e1rm) {
          sessionBestByEx[key] = { name: rawName, e1rm, weight: wt, reps: rp };
        }
      });

      Object.entries(sessionBestByEx).forEach(([key, best]) => {
        if (!map[key]) {
          map[key] = {
            exerciseName: best.name,
            bestWeight: best.weight,
            bestReps: best.reps,
            bestE1rm: best.e1rm,
            dateStr: dateLabel,
            history: [],
          };
        }
        map[key].history.push({
          date: dateLabel,
          e1rm: best.e1rm,
          weight: best.weight,
          reps: best.reps,
        });
        if (best.e1rm >= map[key].bestE1rm) {
          map[key].bestE1rm = best.e1rm;
          map[key].bestWeight = best.weight;
          map[key].bestReps = best.reps;
          map[key].dateStr = dateLabel;
        }
      });
    });

    return map;
  }, [workoutHistory]);

  const exercisesList = useMemo(
    () => Object.values(prMap).sort((a, b) => b.bestE1rm - a.bestE1rm),
    [prMap]
  );

  const [selectedKey, setSelectedKey] = useState<string>('');
  const activeRecord =
    (selectedKey && prMap[selectedKey]) || exercisesList[0] || null;

  // Build SVG polyline points for the selected lift
  const chartGeometry = useMemo(() => {
    if (!activeRecord || activeRecord.history.length === 0) return null;
    const pts = activeRecord.history.slice(-10);
    const values = pts.map((p) => p.e1rm);
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const pad = Math.max(2.5, (maxVal - minVal) * 0.2);
    const low = Math.max(0, minVal - pad);
    const high = maxVal + pad;
    const span = Math.max(1, high - low);

    const width = 320;
    const height = 110;
    const coords = pts.map((p, idx) => {
      const x =
        pts.length === 1
          ? width / 2
          : 18 + (idx / (pts.length - 1)) * (width - 36);
      const y = height - 18 - ((p.e1rm - low) / span) * (height - 36);
      return { x, y, ...p };
    });

    const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');
    const area =
      coords.length > 1
        ? `${coords[0].x},${height - 10} ${polyline} ${
            coords[coords.length - 1].x
          },${height - 10}`
        : '';

    const first = pts[0].e1rm;
    const last = pts[pts.length - 1].e1rm;
    const deltaPct = first > 0 ? Math.round(((last - first) / first) * 100) : 0;

    return { coords, polyline, area, deltaPct, width, height };
  }, [activeRecord]);

  return (
    <div className="space-y-4">
      {/* === 1RM STRENGTH PROGRESSION CHART === */}
      <div className="bg-[#111114] p-5 rounded-3xl border border-white/10 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-black text-sm flex items-center gap-1.5 text-white">
              <TrendingUp className="w-4 h-4 text-[#B8FF00]" /> Est. 1RM Progression
            </h3>
            <p className="text-[11px] text-zinc-400">
              Calculated automatically from your heaviest sets
            </p>
          </div>
          {chartGeometry && chartGeometry.coords.length > 1 && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                chartGeometry.deltaPct >= 0
                  ? 'bg-[#B8FF00]/15 text-[#B8FF00]'
                  : 'bg-rose-500/15 text-rose-300'
              }`}
            >
              {chartGeometry.deltaPct >= 0 ? `+${chartGeometry.deltaPct}%` : `${chartGeometry.deltaPct}%`}
            </span>
          )}
        </div>

        {exercisesList.length === 0 ? (
          <p className="text-xs text-zinc-500">
            Log weighted sets in the Lift tab to unlock your 1RM progression curve.
          </p>
        ) : (
          <>
            <select
              value={activeRecord?.exerciseName.toLowerCase() || ''}
              onChange={(e) => setSelectedKey(e.target.value)}
              className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3.5 py-2.5 text-xs font-extrabold text-white outline-none focus:border-[#B8FF00]"
            >
              {exercisesList.map((rec) => (
                <option
                  key={rec.exerciseName.toLowerCase()}
                  value={rec.exerciseName.toLowerCase()}
                >
                  {rec.exerciseName} (Peak e1RM: {rec.bestE1rm} kg)
                </option>
              ))}
            </select>

            {activeRecord && chartGeometry && (
              <div className="rounded-2xl bg-zinc-950 border border-white/5 p-3 space-y-2">
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-zinc-400">
                      All-Time Peak e1RM
                    </span>
                    <p className="font-mono text-xl font-black text-[#B8FF00]">
                      {activeRecord.bestE1rm} kg
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase text-zinc-400">
                      Best Top Set
                    </span>
                    <p className="font-mono text-xs font-black text-white">
                      {activeRecord.bestWeight} kg × {activeRecord.bestReps} reps
                    </p>
                  </div>
                </div>

                <svg
                  viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
                  className="w-full h-28 overflow-visible"
                >
                  <defs>
                    <linearGradient id="e1rmFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#B8FF00" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#B8FF00" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {chartGeometry.area && (
                    <polygon points={chartGeometry.area} fill="url(#e1rmFill)" />
                  )}

                  {chartGeometry.coords.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="#B8FF00"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={chartGeometry.polyline}
                    />
                  )}

                  {chartGeometry.coords.map((pt, idx) => (
                    <g key={idx}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="4.5"
                        fill="#070709"
                        stroke="#B8FF00"
                        strokeWidth="2.5"
                      />
                      <text
                        x={pt.x}
                        y={pt.y - 9}
                        textAnchor="middle"
                        fill="#E4E4E7"
                        fontSize="9"
                        fontFamily="monospace"
                        fontWeight="bold"
                      >
                        {pt.e1rm}
                      </text>
                      <text
                        x={pt.x}
                        y={chartGeometry.height - 2}
                        textAnchor="middle"
                        fill="#71717A"
                        fontSize="8"
                        fontFamily="sans-serif"
                      >
                        {pt.date}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            )}
          </>
        )}
      </div>

      {/* === ALL-TIME PR TROPHY WALL === */}
      <div className="bg-[#111114] p-5 rounded-3xl border border-white/10 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-sm flex items-center gap-1.5 text-white">
            <Crown className="w-4 h-4 text-amber-400" /> All-Time PR Trophy Wall
          </h3>
          <span className="inline-flex items-center gap-1 text-[10px] font-black text-amber-300 bg-amber-400/10 border border-amber-400/30 px-2 py-0.5 rounded-full">
            <Trophy className="w-3 h-3" /> {exercisesList.length} LIFTS
          </span>
        </div>

        {exercisesList.length === 0 ? (
          <p className="text-xs text-zinc-500">
            Your personal records will automatically lock onto this trophy wall as you train.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {exercisesList.slice(0, 8).map((rec) => (
              <button
                key={rec.exerciseName}
                type="button"
                onClick={() => setSelectedKey(rec.exerciseName.toLowerCase())}
                className="text-left rounded-2xl bg-zinc-900/90 hover:border-amber-400/40 border border-white/5 p-3 space-y-1 transition active:scale-[0.98]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-black uppercase text-amber-400 flex items-center gap-0.5">
                    <Sparkles className="w-2.5 h-2.5" /> {rec.dateStr}
                  </span>
                  <span className="font-mono text-[10px] font-black text-[#B8FF00]">
                    e1RM {rec.bestE1rm}kg
                  </span>
                </div>
                <p className="text-xs font-extrabold text-white truncate">
                  {rec.exerciseName}
                </p>
                <p className="font-mono text-[11px] text-zinc-400">
                  {rec.bestWeight} kg × {rec.bestReps} reps
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};