import React, { useState, useEffect } from 'react';
import {
  Flame,
  Plus,
  Trash2,
  Footprints,
  Scale,
  Check,
  Settings2,
  Send,
  Search,
  ChevronDown,
  ChevronUp,
  Activity,
} from 'lucide-react';
import { useAnimatedNumber } from './VisualWidgets';
import {
  INDIAN_FOOD_LIBRARY,
  type DietCategory,
  type FoodItem,
} from '../data/indianFoods';

export interface MealEntry {
  id: string;
  name: string;
  diet?: DietCategory;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  ironMg: number;
  calciumMg: number;
  b12Mcg: number;
  potassiumMg: number;
  zincMg: number;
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
  carbsTarget: number;
  fatTarget: number;
  mealsByDate: Record<string, MealEntry[]>;
  cardioLogs: CardioEntry[];
  weightLogs: WeightEntry[];
}

const FUEL_STORAGE_KEY = 'rep_club_fuel_cardio_v2';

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
      calorieTarget: 2200,
      proteinTarget: 150,
      carbsTarget: 240,
      fatTarget: 65,
      mealsByDate: {},
      cardioLogs: [],
      weightLogs: [],
    };
  });

  const [subView, setSubView] = useState<'fuel' | 'cardio' | 'weight'>('fuel');
  const [editingTargets, setEditingTargets] = useState(false);
  const [targetCalInput, setTargetCalInput] = useState(store.calorieTarget);
  const [targetProInput, setTargetProInput] = useState(store.proteinTarget);
  const [targetCarbInput, setTargetCarbInput] = useState(store.carbsTarget);
  const [targetFatInput, setTargetFatInput] = useState(store.fatTarget);

  // Food library filter & serving multiplier
  const [foodQuery, setFoodQuery] = useState('');
  const [dietFilter, setDietFilter] = useState<'All' | DietCategory>('All');
  const [servingMultiplier, setServingMultiplier] = useState<number>(1);
  const [expandedFoodId, setExpandedFoodId] = useState<string | null>(null);
  const [showMicrosDrawer, setShowMicrosDrawer] = useState(false);

  // Custom meal state
  const [mealName, setMealName] = useState('');
  const [mealCal, setMealCal] = useState('');
  const [mealPro, setMealPro] = useState('');
  const [mealCarbs, setMealCarbs] = useState('');
  const [mealFat, setMealFat] = useState('');

  // Cardio state
  const [cardioType, setCardioType] = useState<CardioEntry['type']>('Zone 2 Run');
  const [distKm, setDistKm] = useState('5.0');
  const [durMin, setDurMin] = useState('30');
  const [avgHr, setAvgHr] = useState('');
  const [postingCardio, setPostingCardio] = useState(false);

  // Weight state (empty by default so every user logs their own)
  const [weightInput, setWeightInput] = useState(
    store.weightLogs.length > 0
      ? store.weightLogs[store.weightLogs.length - 1].weightKg.toString()
      : ''
  );

  useEffect(() => {
    try {
      localStorage.setItem(FUEL_STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage errors
    }
  }, [store]);

  const todayMeals = store.mealsByDate[todayKey] || [];
  const totals = todayMeals.reduce(
    (acc, m) => ({
      calories: acc.calories + m.calories,
      protein: acc.protein + m.protein,
      carbs: acc.carbs + (m.carbs || 0),
      fat: acc.fat + (m.fat || 0),
      fiber: acc.fiber + (m.fiber || 0),
      ironMg: acc.ironMg + (m.ironMg || 0),
      calciumMg: acc.calciumMg + (m.calciumMg || 0),
      b12Mcg: acc.b12Mcg + (m.b12Mcg || 0),
      potassiumMg: acc.potassiumMg + (m.potassiumMg || 0),
      zincMg: acc.zincMg + (m.zincMg || 0),
    }),
    {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      ironMg: 0,
      calciumMg: 0,
      b12Mcg: 0,
      potassiumMg: 0,
      zincMg: 0,
    }
  );

  const animatedCal = useAnimatedNumber(totals.calories, 350);
  const animatedPro = useAnimatedNumber(totals.protein, 350);

  const calPct = Math.min(100, Math.round((totals.calories / Math.max(1, store.calorieTarget)) * 100));
  const proPct = Math.min(100, Math.round((totals.protein / Math.max(1, store.proteinTarget)) * 100));

  const logFoodFromLibrary = (item: FoodItem, mult = servingMultiplier) => {
    onHaptic(22);
    const label = mult === 1 ? item.name : `${item.name} (${mult}x)`;
    const entry: MealEntry = {
      id: Date.now().toString() + Math.random().toString(36).slice(2, 5),
      name: label,
      diet: item.diet,
      calories: Math.round(item.calories * mult),
      protein: Math.round(item.protein * mult * 10) / 10,
      carbs: Math.round(item.carbs * mult * 10) / 10,
      fat: Math.round(item.fat * mult * 10) / 10,
      fiber: Math.round(item.fiber * mult * 10) / 10,
      ironMg: Math.round(item.micros.ironMg * mult * 10) / 10,
      calciumMg: Math.round(item.micros.calciumMg * mult),
      b12Mcg: Math.round(item.micros.b12Mcg * mult * 10) / 10,
      potassiumMg: Math.round(item.micros.potassiumMg * mult),
      zincMg: Math.round(item.micros.zincMg * mult * 10) / 10,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setStore((prev) => ({
      ...prev,
      mealsByDate: {
        ...prev.mealsByDate,
        [todayKey]: [entry, ...(prev.mealsByDate[todayKey] || [])],
      },
    }));
    onToast(`Logged ${label} (${entry.calories} kcal · ${entry.protein}g P)`);
  };

  const handleCustomMealSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealName.trim() || !mealCal) return;
    onHaptic(22);
    const entry: MealEntry = {
      id: Date.now().toString(),
      name: mealName.trim(),
      calories: Math.round(Number(mealCal) || 0),
      protein: Math.round(Number(mealPro) || 0),
      carbs: Math.round(Number(mealCarbs) || 0),
      fat: Math.round(Number(mealFat) || 0),
      fiber: 0,
      ironMg: 0,
      calciumMg: 0,
      b12Mcg: 0,
      potassiumMg: 0,
      zincMg: 0,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setStore((prev) => ({
      ...prev,
      mealsByDate: {
        ...prev.mealsByDate,
        [todayKey]: [entry, ...(prev.mealsByDate[todayKey] || [])],
      },
    }));
    setMealName('');
    setMealCal('');
    setMealPro('');
    setMealCarbs('');
    setMealFat('');
    onToast(`Logged ${entry.name}`);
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
      calorieTarget: Math.max(800, Number(targetCalInput) || 2200),
      proteinTarget: Math.max(30, Number(targetProInput) || 150),
      carbsTarget: Math.max(20, Number(targetCarbInput) || 240),
      fatTarget: Math.max(15, Number(targetFatInput) || 65),
    }));
    setEditingTargets(false);
    onToast('Your daily macro targets are saved!');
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
      onToast(`Saved ${cardioType} (${distanceKm} km in ${durationMin}m)`);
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
        weightLogs: [...filtered, { date: todayKey, weightKg: Number(val.toFixed(1)) }].slice(-20),
      };
    });
    onToast(`Logged bodyweight: ${val.toFixed(1)} kg`);
  };

  const radius = 32;
  const circ = 2 * Math.PI * radius;
  const calOffset = circ - (calPct / 100) * circ;
  const proOffset = circ - (proPct / 100) * circ;

  const filteredFoods = INDIAN_FOOD_LIBRARY.filter((f) => {
    const matchesDiet = dietFilter === 'All' || f.diet === dietFilter;
    const matchesSearch = f.name.toLowerCase().includes(foodQuery.toLowerCase());
    return matchesDiet && matchesSearch;
  });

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

  const latestWeight = store.weightLogs[store.weightLogs.length - 1];
  const firstWeight = store.weightLogs[0];
  const weightDelta =
    latestWeight && firstWeight && store.weightLogs.length > 1
      ? Number((latestWeight.weightKg - firstWeight.weightKg).toFixed(1))
      : null;

  return (
    <div className="space-y-4">
      {/* === DAILY NUTRITION & TELEMETRY HERO === */}
      <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#16161C] to-[#0E0E12] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#B8FF00]/15 border border-[#B8FF00]/30 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#B8FF00]">
              <Activity className="h-3 w-3" /> Macros · Micros · Cardio
            </span>
            <h2 className="mt-1 text-lg font-black tracking-tight text-white">
              Fuel &amp; Conditioning
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setEditingTargets(!editingTargets)}
            className="flex items-center gap-1 rounded-xl bg-zinc-900 border border-white/10 px-2.5 py-2 text-[11px] font-bold text-zinc-300 hover:text-[#B8FF00] active:scale-95 transition"
          >
            <Settings2 className="h-3.5 w-3.5" /> Targets
          </button>
        </div>

        {editingTargets && (
          <form
            onSubmit={handleSaveTargets}
            className="space-y-2 rounded-2xl bg-zinc-950 border border-white/10 p-3 animate-tab-enter"
          >
            <div className="grid grid-cols-4 gap-2">
              <div>
                <label className="text-[9px] font-bold uppercase text-zinc-400">Kcal</label>
                <input
                  type="number"
                  value={targetCalInput}
                  onChange={(e) => setTargetCalInput(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2 py-1.5 text-xs font-black text-white"
                />
              </div>
              <div>
                <label className="text-[9px] font-bold uppercase text-zinc-400">Protein (g)</label>
                <input
                  type="number"
                  value={targetProInput}
                  onChange={(e) => setTargetProInput(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2 py-1.5 text-xs font-black text-[#B8FF00]"
                />
              </div>
              <div>
                <label className="text-[9px] font-bold uppercase text-zinc-400">Carbs (g)</label>
                <input
                  type="number"
                  value={targetCarbInput}
                  onChange={(e) => setTargetCarbInput(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2 py-1.5 text-xs font-black text-sky-400"
                />
              </div>
              <div>
                <label className="text-[9px] font-bold uppercase text-zinc-400">Fat (g)</label>
                <input
                  type="number"
                  value={targetFatInput}
                  onChange={(e) => setTargetFatInput(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2 py-1.5 text-xs font-black text-amber-400"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#B8FF00] py-2 text-xs font-black text-black active:scale-95 transition"
            >
              SAVE MY TARGETS
            </button>
          </form>
        )}

        {/* Dual Progress Rings */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-3 rounded-2xl bg-zinc-950/85 border border-white/5 p-3">
            <div className="relative h-20 w-20 shrink-0 flex items-center justify-center">
              <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r={radius} stroke="rgba(255,255,255,0.08)" strokeWidth="6" fill="transparent" />
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  stroke="#38BDF8"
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
              <p className="text-[11px] text-zinc-400">/ {store.calorieTarget} kcal</p>
            </div>
          </div>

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
              <p className="text-[11px] text-zinc-400">/ {store.proteinTarget}g goal</p>
            </div>
          </div>
        </div>

        {/* Carbs / Fat / Fiber Strip + Micronutrient Drawer Toggle */}
        <div className="rounded-2xl bg-zinc-950/85 border border-white/5 p-3 space-y-2.5">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-[10px] font-bold uppercase text-zinc-400">Carbs</p>
              <p className="text-xs font-black text-sky-400">
                {Math.round(totals.carbs)}g <span className="text-zinc-500">/ {store.carbsTarget}g</span>
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-zinc-400">Fats</p>
              <p className="text-xs font-black text-amber-400">
                {Math.round(totals.fat)}g <span className="text-zinc-500">/ {store.fatTarget}g</span>
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-zinc-400">Fiber</p>
              <p className="text-xs font-black text-emerald-400">{totals.fiber.toFixed(1)}g</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowMicrosDrawer(!showMicrosDrawer)}
            className="w-full flex items-center justify-between border-t border-white/5 pt-2 text-[11px] font-bold text-zinc-300 hover:text-[#B8FF00]"
          >
            <span>Daily Micronutrients (Iron, Calcium, B12, Potassium, Zinc)</span>
            {showMicrosDrawer ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          {showMicrosDrawer && (
            <div className="grid grid-cols-5 gap-1.5 pt-1 text-center animate-tab-enter">
              <div className="rounded-xl bg-zinc-900 p-2">
                <p className="text-[9px] font-bold text-zinc-400">IRON</p>
                <p className="text-xs font-black text-white">{totals.ironMg.toFixed(1)}mg</p>
              </div>
              <div className="rounded-xl bg-zinc-900 p-2">
                <p className="text-[9px] font-bold text-zinc-400">CALCIUM</p>
                <p className="text-xs font-black text-white">{Math.round(totals.calciumMg)}mg</p>
              </div>
              <div className="rounded-xl bg-zinc-900 p-2">
                <p className="text-[9px] font-bold text-zinc-400">VIT B12</p>
                <p className="text-xs font-black text-[#B8FF00]">{totals.b12Mcg.toFixed(1)}µg</p>
              </div>
              <div className="rounded-xl bg-zinc-900 p-2">
                <p className="text-[9px] font-bold text-zinc-400">POTASS.</p>
                <p className="text-xs font-black text-white">{Math.round(totals.potassiumMg)}mg</p>
              </div>
              <div className="rounded-xl bg-zinc-900 p-2">
                <p className="text-[9px] font-bold text-zinc-400">ZINC</p>
                <p className="text-xs font-black text-white">{totals.zincMg.toFixed(1)}mg</p>
              </div>
            </div>
          )}
        </div>

        {/* Sub-navigation Switcher */}
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-zinc-950 p-1 border border-white/5">
          {[
            { id: 'fuel', label: 'Indian Foods', icon: Flame },
            { id: 'cardio', label: 'Run & Erg', icon: Footprints },
            { id: 'weight', label: 'Bodyweight', icon: Scale },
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

      {/* === SUB-VIEW 1: INDIAN DISHES & MACROS/MICROS DATABASE === */}
      {subView === 'fuel' && (
        <div className="space-y-4 animate-tab-enter">
          <div className="rounded-3xl border border-white/10 bg-[#111114] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-white">
                Indian &amp; Gym Food Database ({INDIAN_FOOD_LIBRARY.length} Dishes)
              </h3>
              {/* Serving Multiplier Pills */}
              <div className="flex items-center gap-1">
                {[0.5, 1, 1.5, 2].map((mult) => (
                  <button
                    key={mult}
                    type="button"
                    onClick={() => setServingMultiplier(mult)}
                    className={`rounded-lg px-2 py-0.5 text-[10px] font-black transition ${
                      servingMultiplier === mult
                        ? 'bg-[#B8FF00] text-black'
                        : 'bg-zinc-900 text-zinc-400'
                    }`}
                  >
                    {mult}x
                  </button>
                ))}
              </div>
            </div>

            {/* Diet Filter Pills */}
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {(['All', 'Non-Veg', 'Egg', 'Veg', 'Supplement'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setDietFilter(cat)}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-extrabold border transition ${
                    dietFilter === cat
                      ? 'bg-[#B8FF00]/20 text-[#B8FF00] border-[#B8FF00]/50'
                      : 'bg-zinc-900 text-zinc-400 border-white/5'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Search Bar */}
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-2.5" />
              <input
                type="text"
                placeholder="Search chicken, paneer, biryani, dal, eggs, dosa..."
                value={foodQuery}
                onChange={(e) => setFoodQuery(e.target.value)}
                className="w-full rounded-xl bg-zinc-900 border border-zinc-800 pl-10 pr-3.5 py-2 text-xs outline-none focus:border-[#B8FF00]"
              />
            </div>

            {/* Food List */}
            <div className="space-y-2 max-h-96 overflow-y-auto pr-0.5">
              {filteredFoods.map((item) => {
                const isExpanded = expandedFoodId === item.id;
                const badgeColor =
                  item.diet === 'Non-Veg'
                    ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                    : item.diet === 'Egg'
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    : item.diet === 'Veg'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-sky-500/15 text-sky-300 border-sky-500/30';

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-white/10 bg-zinc-900/80 p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className="cursor-pointer flex-1"
                        onClick={() => setExpandedFoodId(isExpanded ? null : item.id)}
                      >
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[9px] font-black uppercase ${badgeColor}`}
                          >
                            {item.diet}
                          </span>
                          <p className="text-xs font-extrabold text-white">{item.name}</p>
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-0.5">
                          {item.servingLabel} ·{' '}
                          <span className="font-bold text-white">
                            {Math.round(item.calories * servingMultiplier)} kcal
                          </span>{' '}
                          ·{' '}
                          <span className="font-bold text-[#B8FF00]">
                            {(item.protein * servingMultiplier).toFixed(0)}g P
                          </span>{' '}
                          · {(item.carbs * servingMultiplier).toFixed(0)}g C ·{' '}
                          {(item.fat * servingMultiplier).toFixed(0)}g F
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => logFoodFromLibrary(item)}
                        className="shrink-0 rounded-xl bg-[#B8FF00] px-3 py-1.5 text-[11px] font-black text-black active:scale-95 transition"
                      >
                        + LOG
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-zinc-950 p-2 text-[10px] text-zinc-300 border border-white/5">
                        <span>Fiber: {(item.fiber * servingMultiplier).toFixed(1)}g</span>
                        <span>Iron: {(item.micros.ironMg * servingMultiplier).toFixed(1)}mg</span>
                        <span>Calcium: {Math.round(item.micros.calciumMg * servingMultiplier)}mg</span>
                        <span>B12: {(item.micros.b12Mcg * servingMultiplier).toFixed(1)}µg</span>
                        <span>Potassium: {Math.round(item.micros.potassiumMg * servingMultiplier)}mg</span>
                        <span>Zinc: {(item.micros.zincMg * servingMultiplier).toFixed(1)}mg</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Custom Meal Entry */}
          <form
            onSubmit={handleCustomMealSubmit}
            className="rounded-3xl border border-white/10 bg-[#111114] p-4 space-y-3"
          >
            <h3 className="text-xs font-black uppercase tracking-wider text-zinc-300">
              Custom Meal Entry
            </h3>
            <input
              type="text"
              placeholder="Meal name (e.g. Post-Workout Shawarma or Home Thali)"
              value={mealName}
              onChange={(e) => setMealName(e.target.value)}
              className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3.5 py-2.5 text-xs outline-none focus:border-[#B8FF00]"
            />
            <div className="grid grid-cols-4 gap-2">
              <input
                type="number"
                placeholder="Kcal"
                value={mealCal}
                onChange={(e) => setMealCal(e.target.value)}
                className="rounded-xl bg-zinc-900 border border-zinc-800 px-2.5 py-2 text-xs font-bold outline-none focus:border-[#B8FF00]"
              />
              <input
                type="number"
                placeholder="Protein"
                value={mealPro}
                onChange={(e) => setMealPro(e.target.value)}
                className="rounded-xl bg-zinc-900 border border-zinc-800 px-2.5 py-2 text-xs font-bold outline-none focus:border-[#B8FF00]"
              />
              <input
                type="number"
                placeholder="Carbs"
                value={mealCarbs}
                onChange={(e) => setMealCarbs(e.target.value)}
                className="rounded-xl bg-zinc-900 border border-zinc-800 px-2.5 py-2 text-xs font-bold outline-none focus:border-[#B8FF00]"
              />
              <input
                type="number"
                placeholder="Fat"
                value={mealFat}
                onChange={(e) => setMealFat(e.target.value)}
                className="rounded-xl bg-zinc-900 border border-zinc-800 px-2.5 py-2 text-xs font-bold outline-none focus:border-[#B8FF00]"
              />
            </div>
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-[#B8FF00] font-black py-2.5 text-xs active:scale-95 transition"
            >
              <Plus className="h-3.5 w-3.5" /> ADD CUSTOM MEAL
            </button>
          </form>

          {/* Today's Food Log */}
          <div className="rounded-3xl border border-white/10 bg-[#111114] p-4 space-y-2.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-zinc-400">
              Today&apos;s Fuel Log ({todayMeals.length})
            </h3>
            {todayMeals.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No meals logged today yet. Search or tap any dish above.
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
                      <span className="font-bold text-[#B8FF00]">{m.protein}g P</span> · {m.carbs}g C ·{' '}
                      {m.fat}g F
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

      {/* === SUB-VIEW 2: RUN & CONDITIONING LOGGER === */}
      {subView === 'cardio' && (
        <div className="space-y-4 animate-tab-enter">
          <div className="rounded-3xl border border-white/10 bg-[#111114] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-white">
                Log Run / Conditioning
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
                <label className="text-[10px] font-bold uppercase text-zinc-400">Avg HR (opt)</label>
                <input
                  type="number"
                  placeholder="145"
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

      {/* === SUB-VIEW 3: NEUTRAL BODYWEIGHT LOG === */}
      {subView === 'weight' && (
        <div className="space-y-4 animate-tab-enter">
          <div className="rounded-3xl border border-white/10 bg-[#111114] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                  <Scale className="h-4 w-4 text-[#B8FF00]" /> Bodyweight Check-In
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Log your morning weigh-ins to track your personal trend
                </p>
              </div>
              {latestWeight && (
                <div className="text-right">
                  <span className="text-base font-black text-[#B8FF00]">
                    {latestWeight.weightKg.toFixed(1)} kg
                  </span>
                  {weightDelta !== null && (
                    <p className="text-[10px] font-bold text-zinc-400">
                      {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg since start
                    </p>
                  )}
                </div>
              )}
            </div>

            <form onSubmit={handleLogWeight} className="flex gap-2">
              <input
                type="number"
                step="0.1"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                placeholder="Enter weight in kg (e.g. 72.5)"
                className="flex-1 rounded-xl bg-zinc-900 border border-zinc-800 px-3.5 py-2.5 text-xs font-black text-white outline-none focus:border-[#B8FF00]"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#B8FF00] px-4 text-xs font-black text-black active:scale-95 transition"
              >
                LOG KG
              </button>
            </form>

            {store.weightLogs.length === 0 ? (
              <p className="text-xs text-zinc-500 pt-1">
                No weigh-ins logged yet. Enter your current weight above to start tracking.
              </p>
            ) : (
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
            )}
          </div>
        </div>
      )}
    </div>
  );
};