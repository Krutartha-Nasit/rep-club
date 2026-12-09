import React, { useState, useEffect } from 'react';
import {
  Flame,
  Plus,
  Trash2,
  Footprints,
  Scale,
  Check,
  Sparkles,
  Settings2,
  Send,
  TrendingDown,
} from 'lucide-react';
import { useAnimatedNumber } from './VisualWidgets';

export interface MealEntry {
  id: string;
  name: string;
  calories: number;
  protein: number;
  time: string;
}

export interface CardioEntry {
  id: string;
  type: 'Zone 2 Run' | 'Tempo Run' | 'Rowing Sprints' | 'Bike Intervals';
  distanceKm: number;
  durationMin: number;
  avgHr?: number;
  date: string;
  postedToClub?: boolean;
}

export interface WeightEntry {
  date: string;
  weightKg: number;
}

interface FuelStore {
  calorieTarget: number;
  proteinTarget: number;
  mealsByDate: Record<string, MealEntry[]>;
  cardioLogs: CardioEntry[];
  weightLogs: WeightEntry[];
}

const FUEL_STORAGE_KEY = 'rep_club_fuel_cardio_v1';

const VEG_QUICK_MEALS: { name: string; calories: number; protein: number; tag: string }[] = [
  { name: 'Whey Isolate Scoop (Water)', calories: 120, protein: 25, tag: 'SHAKE' },
  { name: 'Soya Chunks Bhurji (50g dry)', calories: 175, protein: 26, tag: 'HIGH PRO' },
  { name: 'Grilled Paneer Tikka (150g)', calories: 390, protein: 27, tag: 'MEAL' },
  { name: 'Hung Curd / Greek Yogurt Bowl (200g)', calories: 160, protein: 18, tag: 'SNACK' },
  { name: 'Tofu Scramble + 2 Multigrain Toast', calories: 340, protein: 24, tag: 'MEAL' },
  { name: 'Dal Tadka + 2 Phulka + Sabzi', calories: 460, protein: 18, tag: 'THALI' },
  { name: 'Protein Oats + Chia + Almonds', calories: 380, protein: 22, tag: 'BREAKFAST' },
  { name: 'Roasted Chana + Peanuts (40g)', calories: 190, protein: 9, tag: 'CRUNCH' },
];

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export const FuelAndRunTab: React.FC<{
  onPostCardioToClub: (entry: CardioEntry) => Promise<void>;
  onToast: (msg: string) => void;
  onHaptic: (pattern?: number | number[]) => void;
}> = ({ onPostCardioToClub, onToast, onHaptic }) => {
  const todayKey = getTodayKey();

  const [store, setStore] = useState<FuelStore>(() => {
    try {
      const raw = localStorage.getItem(FUEL_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // Fallback defaults
    }
    return {
      calorieTarget: 1900,
      proteinTarget: 135,
      mealsByDate: {},
      cardioLogs: [],
      weightLogs: [{ date: todayKey, weightKg: 73.0 }],
    };
  });

  const [subView, setSubView] = useState<'fuel' | 'cardio' | 'weight'>('fuel');
  const [editingTargets, setEditingTargets] = useState(false);
  const [targetCalInput, setTargetCalInput] = useState(store.calorieTarget);
  const [targetProInput, setTargetProInput] = useState(store.proteinTarget);

  // Custom meal state
  const [mealName, setMealName] = useState('');
  const [mealCal, setMealCal] = useState('');
  const [mealPro, setMealPro] = useState('');

  // Cardio state
  const [cardioType, setCardioType] = useState<CardioEntry['type']>('Zone 2 Run');
  const [distKm, setDistKm] = useState('5.0');
  const [durMin, setDurMin] = useState('32');
  const [avgHr, setAvgHr] = useState('142');
  const [postingCardio, setPostingCardio] = useState(false);

  // Weight state
  const [weightInput, setWeightInput] = useState(
    store.weightLogs[store.weightLogs.length - 1]?.weightKg.toString() || '73.0'
  );

  useEffect(() => {
    try {
      localStorage.setItem(FUEL_STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage errors
    }
  }, [store]);

  const todayMeals = store.mealsByDate[todayKey] || [];
  const totalCal = todayMeals.reduce((sum, m) => sum + m.calories, 0);
  const totalPro = todayMeals.reduce((sum, m) => sum + m.protein, 0);

  const animatedCal = useAnimatedNumber(totalCal, 400);
  const animatedPro = useAnimatedNumber(totalPro, 400);

  const calPct = Math.min(100, Math.round((totalCal / Math.max(1, store.calorieTarget)) * 100));
  const proPct = Math.min(100, Math.round((totalPro / Math.max(1, store.proteinTarget)) * 100));

  const addMeal = (name: string, calories: number, protein: number) => {
    onHaptic(22);
    const entry: MealEntry = {
      id: Date.now().toString() + Math.random().toString(36).slice(2, 5),
      name,
      calories: Math.round(calories),
      protein: Math.round(protein),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setStore((prev) => ({
      ...prev,
      mealsByDate: {
        ...prev.mealsByDate,
        [todayKey]: [entry, ...(prev.mealsByDate[todayKey] || [])],
      },
    }));
    onToast(`Logged ${name} (+${entry.protein}g protein)`);
  };

  const handleCustomMealSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealName.trim() || !mealCal) return;
    addMeal(mealName.trim(), Number(mealCal) || 0, Number(mealPro) || 0);
    setMealName('');
    setMealCal('');
    setMealPro('');
  };

  const deleteMeal = (id: string) => {
    onHaptic(15);
    setStore((prev) => ({
      ...prev,
      mealsByDate: {
        ...prev.mealsByDate,
        [todayKey]: (prev.mealsByDate[todayKey] || []).filter((m) => m.id !== id),
      },
    }));
  };

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    onHaptic(25);
    setStore((prev) => ({
      ...prev,
      calorieTarget: Math.max(800, Number(targetCalInput) || 1900),
      proteinTarget: Math.max(30, Number(targetProInput) || 135),
    }));
    setEditingTargets(false);
    onToast('Daily nutrition targets updated!');
  };

  const handleLogCardio = async (alsoPostToClub: boolean) => {
    const distanceKm = Math.max(0.1, Number(distKm) || 0);
    const durationMin = Math.max(1, Number(durMin) || 0);
    const entry: CardioEntry = {
      id: Date.now().toString(),
      type: cardioType,
      distanceKm,
      durationMin,
      avgHr: avgHr ? Number(avgHr) : undefined,
      date: new Date().toISOString(),
      postedToClub: alsoPostToClub,
    };

    if (alsoPostToClub) {
      setPostingCardio(true);
      await onPostCardioToClub(entry);
      setPostingCardio(false);
    } else {
      onHaptic(25);
      onToast(`Logged ${cardioType} (${distanceKm} km in ${durationMin}m)`);
    }

    setStore((prev) => ({
      ...prev,
      cardioLogs: [entry, ...prev.cardioLogs],
    }));
  };

  const handleLogWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(weightInput);
    if (!val || val < 30 || val > 250) return;
    onHaptic(25);
    setStore((prev) => {
      const filtered = prev.weightLogs.filter((w) => w.date !== todayKey);
      return {
        ...prev,
        weightLogs: [...filtered, { date: todayKey, weightKg: Number(val.toFixed(1)) }].slice(-14),
      };
    });
    onToast(`Logged today's weight: ${val.toFixed(1)} kg`);
  };

  // Ring geometry
  const radius = 32;
  const circ = 2 * Math.PI * radius;
  const calOffset = circ - (calPct / 100) * circ;
  const proOffset = circ - (proPct / 100) * circ;

  // Weekly cardio distance
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const weeklyKm = store.cardioLogs
    .filter((c) => new Date(c.date).getTime() >= sevenDaysAgo)
    .reduce((sum, c) => sum + c.distanceKm, 0);

  const computedPace =
    Number(distKm) > 0 && Number(durMin) > 0
      ? (() => {
          const paceDecimal = Number(durMin) / Number(distKm);
          const mins = Math.floor(paceDecimal);
          const secs = Math.round((paceDecimal - mins) * 60);
          return `${mins}:${String(secs).padStart(2, '0')} /km`;
        })()
      : '--:-- /km';

  return (
    <div className="space-y-4">
      {/* TOP MACRO RING HERO CARD */}
      <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#16161C] to-[#0E0E12] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#B8FF00]/15 border border-[#B8FF00]/30 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#B8FF00]">
              <Sparkles className="h-3 w-3" /> Lean Cut Telemetry
            </span>
            <h2 className="mt-1 text-lg font-black tracking-tight text-white">
              Daily Fuel &amp; Conditioning
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setEditingTargets(!editingTargets)}
            className="rounded-xl bg-zinc-900 border border-white/10 p-2 text-zinc-400 hover:text-[#B8FF00] active:scale-95 transition"
            title="Edit Macro Targets"
          >
            <Settings2 className="h-4 w-4" />
          </button>
        </div>

        {editingTargets && (
          <form
            onSubmit={handleSaveTargets}
            className="grid grid-cols-3 gap-2 rounded-2xl bg-zinc-950 border border-white/10 p-3 animate-tab-enter"
          >
            <div>
              <label className="text-[10px] font-bold uppercase text-zinc-400">Daily Kcal</label>
              <input
                type="number"
                value={targetCalInput}
                onChange={(e) => setTargetCalInput(Number(e.target.value))}
                className="mt-1 w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-xs font-black text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-zinc-400">Protein (g)</label>
              <input
                type="number"
                value={targetProInput}
                onChange={(e) => setTargetProInput(Number(e.target.value))}
                className="mt-1 w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-xs font-black text-[#B8FF00]"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full rounded-lg bg-[#B8FF00] py-2 text-xs font-black text-black active:scale-95 transition"
              >
                SAVE
              </button>
            </div>
          </form>
        )}

        {/* Dual SVG Rings */}
        <div className="grid grid-cols-2 gap-3">
          {/* Calories Ring */}
          <div className="flex items-center gap-3 rounded-2xl bg-zinc-950/85 border border-white/5 p-3">
            <div className="relative h-20 w-20 shrink-0 flex items-center justify-center">
              <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r={radius} stroke="rgba(255,255,255,0.08)" strokeWidth="6" fill="transparent" />
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  stroke={totalCal > store.calorieTarget ? '#F87171' : '#38BDF8'}
                  strokeWidth="6"
                  strokeDasharray={circ}
                  strokeDashoffset={calOffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-500"
                />
              </svg>
              <span className="absolute text-xs font-black text-white">{calPct}%</span>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-zinc-400">Calories</p>
              <p className="text-base font-black text-white tabular-nums">{animatedCal}</p>
              <p className="text-[11px] text-zinc-400">
                / {store.calorieTarget} kcal
              </p>
              <p className="text-[10px] font-bold text-sky-400 mt-0.5">
                {Math.max(0, store.calorieTarget - totalCal)} left
              </p>
            </div>
          </div>

          {/* Protein Ring */}
          <div className="flex items-center gap-3 rounded-2xl bg-zinc-950/85 border border-white/5 p-3">
            <div className="relative h-20 w-20 shrink-0 flex items-center justify-center">
              <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r={radius} stroke="rgba(255,255,255,0.08)" strokeWidth="6" fill="transparent" />
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  stroke="#B8FF00"
                  strokeWidth="6"
                  strokeDasharray={circ}
                  strokeDashoffset={proOffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-500"
                />
              </svg>
              <span className="absolute text-xs font-black text-[#B8FF00]">{proPct}%</span>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-zinc-400">Protein</p>
              <p className="text-base font-black text-[#B8FF00] tabular-nums">{animatedPro}g</p>
              <p className="text-[11px] text-zinc-400">
                / {store.proteinTarget}g goal
              </p>
              <p className="text-[10px] font-bold text-emerald-400 mt-0.5">
                {totalPro >= store.proteinTarget
                  ? 'Target hit!'
                  : `${store.proteinTarget - totalPro}g to go`}
              </p>
            </div>
          </div>
        </div>

        {/* Sub-navigation Switcher */}
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-zinc-950 p-1 border border-white/5">
          {[
            { id: 'fuel', label: 'Veg Fuel', icon: Flame },
            { id: 'cardio', label: 'Run & Erg', icon: Footprints },
            { id: 'weight', label: 'Cut Trend', icon: Scale },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onHaptic(15);
                  setSubView(tab.id as any);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black transition ${
                  active ? 'bg-[#B8FF00] text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* === SUB-VIEW 1: 1-TAP VEG FUEL LOGGER === */}
      {subView === 'fuel' && (
        <div className="space-y-4 animate-tab-enter">
          <div className="rounded-3xl border border-white/10 bg-[#111114] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-white">
                1-Tap Vegetarian Protein Staples
              </h3>
              <span className="text-[10px] font-bold text-zinc-400">Tap to log</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {VEG_QUICK_MEALS.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => addMeal(item.name, item.calories, item.protein)}
                  className="flex flex-col justify-between rounded-2xl border border-white/10 bg-zinc-900/80 p-3 text-left hover:border-[#B8FF00]/50 active:scale-95 transition"
                >
                  <div>
                    <span className="inline-block rounded bg-[#B8FF00]/15 px-1.5 py-0.5 text-[9px] font-black text-[#B8FF00]">
                      {item.tag}
                    </span>
                    <p className="mt-1 text-xs font-bold text-white leading-snug">{item.name}</p>
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-white/5 pt-1.5 text-[11px] font-extrabold">
                    <span className="text-zinc-400">{item.calories} kcal</span>
                    <span className="text-[#B8FF00]">+{item.protein}g P</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Meal Entry */}
          <form
            onSubmit={handleCustomMealSubmit}
            className="rounded-3xl border border-white/10 bg-[#111114] p-4 space-y-3"
          >
            <h3 className="text-xs font-black uppercase tracking-wider text-zinc-300">
              Custom Meal / Snack
            </h3>
            <input
              type="text"
              placeholder="Meal name (e.g. Paneer Wrap or Soya Rice Bowl)"
              value={mealName}
              onChange={(e) => setMealName(e.target.value)}
              className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3.5 py-2.5 text-xs outline-none focus:border-[#B8FF00]"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                placeholder="Calories"
                value={mealCal}
                onChange={(e) => setMealCal(e.target.value)}
                className="rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs font-bold outline-none focus:border-[#B8FF00]"
              />
              <input
                type="number"
                placeholder="Protein (g)"
                value={mealPro}
                onChange={(e) => setMealPro(e.target.value)}
                className="rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs font-bold outline-none focus:border-[#B8FF00]"
              />
              <button
                type="submit"
                className="flex items-center justify-center gap-1 rounded-xl bg-[#B8FF00] text-black font-black text-xs active:scale-95 transition"
              >
                <Plus className="h-3.5 w-3.5" /> LOG
              </button>
            </div>
          </form>

          {/* Today's Food Log */}
          <div className="rounded-3xl border border-white/10 bg-[#111114] p-4 space-y-2.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-zinc-400">
              Today&apos;s Fuel Log ({todayMeals.length})
            </h3>
            {todayMeals.length === 0 ? (
              <p className="text-xs text-zinc-500">
                Nothing logged today yet. Tap any quick meal above to start tracking.
              </p>
            ) : (
              todayMeals.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-2xl bg-zinc-900/80 border border-white/5 px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-xs font-bold text-white">{m.name}</p>
                    <p className="text-[11px] text-zinc-400">
                      {m.time} · {m.calories} kcal ·{' '}
                      <span className="font-bold text-[#B8FF00]">{m.protein}g protein</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteMeal(m.id)}
                    className="p-1.5 text-zinc-500 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* === SUB-VIEW 2: ZONE 2 / TEMPO RUN & CONDITIONING LOGGER === */}
      {subView === 'cardio' && (
        <div className="space-y-4 animate-tab-enter">
          <div className="rounded-3xl border border-white/10 bg-[#111114] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-white">
                Log Hybrid Run / Conditioning
              </h3>
              <span className="rounded-full bg-sky-500/15 border border-sky-500/30 px-2.5 py-0.5 text-[10px] font-black text-sky-300">
                7d Volume: {weeklyKm.toFixed(1)} km
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(['Zone 2 Run', 'Tempo Run', 'Rowing Sprints', 'Bike Intervals'] as const).map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      onHaptic(15);
                      setCardioType(t);
                    }}
                    className={`rounded-xl py-2 px-3 text-xs font-extrabold border transition ${
                      cardioType === t
                        ? 'bg-[#B8FF00] text-black border-[#B8FF00]'
                        : 'bg-zinc-900 text-zinc-400 border-white/5'
                    }`}
                  >
                    {t}
                  </button>
                )
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] font-bold uppercase text-zinc-400">Distance (km)</label>
                <input
                  type="number"
                  step="0.1"
                  value={distKm}
                  onChange={(e) => setDistKm(e.target.value)}
                  className="mt-1 w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs font-black text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-zinc-400">Minutes</label>
                <input
                  type="number"
                  value={durMin}
                  onChange={(e) => setDurMin(e.target.value)}
                  className="mt-1 w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs font-black text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-zinc-400">Avg HR (bpm)</label>
                <input
                  type="number"
                  value={avgHr}
                  onChange={(e) => setAvgHr(e.target.value)}
                  className="mt-1 w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs font-black text-rose-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-zinc-950 border border-white/5 px-3.5 py-2.5">
              <span className="text-xs font-bold text-zinc-400">Calculated Pace</span>
              <span className="font-mono text-sm font-black text-[#B8FF00]">{computedPace}</span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleLogCardio(false)}
                className="rounded-xl bg-zinc-800 hover:bg-zinc-700 py-3 text-xs font-black text-white active:scale-95 transition"
              >
                SAVE SOLO
              </button>
              <button
                type="button"
                disabled={postingCardio}
                onClick={() => handleLogCardio(true)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#B8FF00] py-3 text-xs font-black text-black active:scale-95 transition"
              >
                <Send className="h-3.5 w-3.5" />
                {postingCardio ? 'POSTING...' : 'POST +50 XP'}
              </button>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[#111114] p-4 space-y-2.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-zinc-400">
              Recent Conditioning Sessions
            </h3>
            {store.cardioLogs.length === 0 ? (
              <p className="text-xs text-zinc-500">No runs or cardio logged yet.</p>
            ) : (
              store.cardioLogs.slice(0, 8).map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-2xl bg-zinc-900/80 border border-white/5 px-3.5 py-2.5"
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-black text-white">{c.type}</p>
                      {c.postedToClub && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-[#B8FF00]/15 px-1.5 py-0.5 text-[9px] font-black text-[#B8FF00]">
                          <Check className="h-2.5 w-2.5" /> CLUB
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-400">
                      {new Date(c.date).toLocaleDateString()} · {c.distanceKm} km in {c.durationMin}m
                      {c.avgHr ? ` · ${c.avgHr} bpm` : ''}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-black text-[#B8FF00]">
                    {(c.durationMin / Math.max(0.1, c.distanceKm)).toFixed(1)} min/km
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* === SUB-VIEW 3: BODYWEIGHT CUT TRENDLINE === */}
      {subView === 'weight' && (
        <div className="space-y-4 animate-tab-enter">
          <div className="rounded-3xl border border-white/10 bg-[#111114] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                  <TrendingDown className="h-4 w-4 text-[#B8FF00]" /> Lean Cut Progress
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Goal: 73.0 kg → 65.0 kg lean physique
                </p>
              </div>
              <span className="text-base font-black text-[#B8FF00]">
                {store.weightLogs[store.weightLogs.length - 1]?.weightKg.toFixed(1)} kg
              </span>
            </div>

            <form onSubmit={handleLogWeight} className="flex gap-2">
              <input
                type="number"
                step="0.1"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                placeholder="Morning weight (kg)"
                className="flex-1 rounded-xl bg-zinc-900 border border-zinc-800 px-3.5 py-2.5 text-xs font-black text-white outline-none focus:border-[#B8FF00]"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#B8FF00] px-4 text-xs font-black text-black active:scale-95 transition"
              >
                LOG KG
              </button>
            </form>

            <div className="space-y-1.5 pt-2">
              {[...store.weightLogs].reverse().map((w) => (
                <div
                  key={w.date}
                  className="flex items-center justify-between rounded-xl bg-zinc-900/70 px-3 py-2 text-xs border border-white/5"
                >
                  <span className="text-zinc-400">{w.date}</span>
                  <span className="font-mono font-black text-white">{w.weightKg.toFixed(1)} kg</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};