import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { supabase } from './lib/supabase';
import {
  Flame, Trophy, Dumbbell, Users, User, Bell, Plus, Check,
  Heart, MessageSquare, Send, Trash2, Camera, Zap, Shield,
  Award, Play, Square, LogOut, Copy, Search, BookOpen, Timer,
  Bookmark, FolderOpen, ChevronDown, ChevronUp, Sparkles, RotateCcw,
  Crown, Info, Utensils, Share2, Disc
} from 'lucide-react';
import { ExerciseLibraryModal, SmartRestTimerPill } from './components/ExerciseTools';
import {
  RankHeroBanner,
  MuscleHeatmapCard,
  CelebrationOverlay,
  getRankForXp,
  useAnimatedNumber,
  type CelebrationData,
} from './components/VisualWidgets';
import { FuelAndRunTab, type CardioEntry } from './components/FuelAndRunTab';
import {
  CrewDuelsSection,
  WorkoutFlexReceiptModal,
  type DuelRecord,
  type FlexReceiptData,
} from './components/Phase3Features';
import {
  InstallAppBanner,
  StrengthAnalyticsSection,
} from './components/Phase4Analytics';
import {
  CrewRaidBossCard,
  PlateCalculatorModal,
  OverloadNudgeBadge,
} from './components/Phase5Features';
import {
  MuscleRecoveryCard,
  IntervalTimerCard,
  RepClubWrappedModal,
} from './components/Phase6Features';
import { TiltSpotlightCard } from './components/MotionPrimitives';
import { EXERCISE_LIBRARY, type ExerciseItem } from './data/exercises';

interface Profile {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  fitness_goal: string;
  weekly_goal: number;
  xp: number;
  total_workouts: number;
  current_streak: number;
  longest_streak: number;
}

interface Club {
  id: string;
  name: string;
  invite_code: string;
  created_by: string;
}

interface ActiveExercise {
  name: string;
  sets: { weight: number; reps: number; done?: boolean }[];
}

interface SavedRoutine {
  id: string;
  name: string;
  split: string;
  exercises: { name: string; sets: { weight: number; reps: number }[] }[];
}

const ROUTINES_STORAGE_KEY = 'rep_club_saved_routines_v1';
const ACTIVE_WORKOUT_STORAGE_KEY = 'rep_club_active_workout_v1';

function loadSavedActiveWorkout() {
  try {
    const raw = localStorage.getItem(ACTIVE_WORKOUT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const BUILTIN_TEMPLATES: SavedRoutine[] = [
  {
    id: 'tpl-push',
    name: 'Push Power (Chest / Shoulders / Tris)',
    split: 'Push',
    exercises: [
      { name: 'Barbell Bench Press', sets: [{ weight: 40, reps: 8 }, { weight: 40, reps: 8 }, { weight: 40, reps: 8 }] },
      { name: 'Incline Dumbbell Press', sets: [{ weight: 15, reps: 10 }, { weight: 15, reps: 10 }, { weight: 15, reps: 10 }] },
      { name: 'Dumbbell Lateral Raise', sets: [{ weight: 7.5, reps: 15 }, { weight: 7.5, reps: 15 }, { weight: 7.5, reps: 15 }] },
      { name: 'Cable Tricep Pushdown (Rope or Straight Bar)', sets: [{ weight: 20, reps: 12 }, { weight: 20, reps: 12 }, { weight: 20, reps: 12 }] },
    ],
  },
  {
    id: 'tpl-pull',
    name: 'Pull Density (Back / Rear Delts / Bis)',
    split: 'Pull',
    exercises: [
      { name: 'Wide-Grip Lat Pulldown', sets: [{ weight: 45, reps: 10 }, { weight: 45, reps: 10 }, { weight: 45, reps: 10 }] },
      { name: 'Chest-Supported Dumbbell / Machine Row', sets: [{ weight: 17.5, reps: 10 }, { weight: 17.5, reps: 10 }, { weight: 17.5, reps: 10 }] },
      { name: 'Reverse Cable / Pec Deck Rear Delt Fly', sets: [{ weight: 15, reps: 15 }, { weight: 15, reps: 15 }] },
      { name: 'Incline Dumbbell Curl', sets: [{ weight: 10, reps: 12 }, { weight: 10, reps: 12 }, { weight: 10, reps: 12 }] },
    ],
  },
  {
    id: 'tpl-legs',
    name: 'Leg & Core Foundation',
    split: 'Legs',
    exercises: [
      { name: 'Barbell Back Squat', sets: [{ weight: 50, reps: 8 }, { weight: 50, reps: 8 }, { weight: 50, reps: 8 }] },
      { name: 'Romanian Deadlift (RDL)', sets: [{ weight: 40, reps: 10 }, { weight: 40, reps: 10 }, { weight: 40, reps: 10 }] },
      { name: 'Seated Leg Extension', sets: [{ weight: 30, reps: 12 }, { weight: 30, reps: 12 }] },
      { name: 'Hanging Leg / Knee Raise', sets: [{ weight: 0, reps: 12 }, { weight: 0, reps: 12 }, { weight: 0, reps: 12 }] },
    ],
  },
];

function triggerHaptic(pattern: number | number[] = 25) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore on unsupported devices
    }
  }
}

export default function App() {
  const initialDraft = useRef(loadSavedActiveWorkout()).current;

  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [authError, setAuthError] = useState('');

  // Automatically restore the Lift tab if an active workout draft survived a reload
  const [activeTab, setActiveTab] = useState<'home' | 'feed' | 'workout' | 'fuel' | 'ranks' | 'profile'>(
    initialDraft?.workoutActive || (initialDraft?.exercises?.length ?? 0) > 0 ? 'workout' : 'home'
  );
  const [profile, setProfile] = useState<Profile | null>(null);
  const [, setClubs] = useState<Club[]>([]);
  const [activeClub, setActiveClub] = useState<Club | null>(null);
  const [clubMembers, setClubMembers] = useState<Profile[]>([]);
  const [checkedInTodayIds, setCheckedInTodayIds] = useState<Set<string>>(new Set());

  const [clubNameInput, setClubNameInput] = useState('');
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [clubError, setClubError] = useState('');

  const [posts, setPosts] = useState<any[]>([]);
  const [newPostText, setNewPostText] = useState('');
  const [postImageFile, setPostImageFile] = useState<File | null>(null);
  const [uploadingPost, setUploadingPost] = useState(false);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [workoutActive, setWorkoutActive] = useState<boolean>(
    initialDraft?.workoutActive ?? false
  );
  const [workoutStartedAt, setWorkoutStartedAt] = useState<number | null>(
    initialDraft?.workoutStartedAt ?? null
  );
  const [workoutTitle, setWorkoutTitle] = useState<string>(
    initialDraft?.workoutTitle ?? 'Push Power'
  );
  const [workoutType, setWorkoutType] = useState<string>(
    initialDraft?.workoutType ?? 'Push'
  );
  const [secondsElapsed, setSecondsElapsed] = useState<number>(() => {
    if (initialDraft?.workoutActive && initialDraft?.workoutStartedAt) {
      return Math.max(0, Math.floor((Date.now() - initialDraft.workoutStartedAt) / 1000));
    }
    return initialDraft?.secondsElapsed ?? 0;
  });
  const [exercises, setExercises] = useState<ActiveExercise[]>(
    initialDraft?.exercises ?? []
  );
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [workoutNotes, setWorkoutNotes] = useState<string>(
    initialDraft?.workoutNotes ?? ''
  );
  const [savingWorkout, setSavingWorkout] = useState(false);
  const [workoutHistory, setWorkoutHistory] = useState<any[]>([]);
  const [clubWorkouts, setClubWorkouts] = useState<any[]>([]);
  const [clubDuels, setClubDuels] = useState<DuelRecord[]>([]);
  const [flexReceipt, setFlexReceipt] = useState<FlexReceiptData | null>(null);
  const [plateCalcTarget, setPlateCalcTarget] = useState<{
    weight: number;
    name: string;
  } | null>(null);
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);
  const [inlineGuideEx, setInlineGuideEx] = useState<string | null>(null);
  const [lastLiftMap, setLastLiftMap] = useState<Record<string, { weight: number; reps: number; e1rm: number }>>({});
  const [celebratedPrKeys, setCelebratedPrKeys] = useState<Set<string>>(new Set());
  const [celebration, setCelebration] = useState<CelebrationData | null>(null);

  const [savedRoutines, setSavedRoutines] = useState<SavedRoutine[]>(() => {
    try {
      const raw = localStorage.getItem(ROUTINES_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [showRoutinesDrawer, setShowRoutinesDrawer] = useState(false);

  const [challenges, setChallenges] = useState<any[]>([]);
  const [newChallengeTitle, setNewChallengeTitle] = useState('');
  const [newChallengeTarget] = useState(20);
  const [nudges, setNudges] = useState<any[]>([]);
  const [nudgedToday, setNudgedToday] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);

  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [restTrigger, setRestTrigger] = useState<{ sec: number | null; key: number; label?: string }>({
    sec: null,
    key: 0,
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const persistRoutines = (next: SavedRoutine[]) => {
    setSavedRoutines(next);
    try {
      localStorage.setItem(ROUTINES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const triggerRestForExercise = (exerciseName: string) => {
    const matched = EXERCISE_LIBRARY.find(
      (e) => e.name.toLowerCase() === exerciseName.toLowerCase()
    );
    const restSec = matched?.defaultRestSec ?? 90;
    setRestTrigger((prev) => ({
      sec: restSec,
      key: prev.key + 1,
      label: exerciseName,
    }));
  };

  const startOrResumeWorkout = () => {
    setWorkoutActive(true);
    setWorkoutStartedAt((prev) => prev ?? Date.now() - secondsElapsed * 1000);
  };

  const pauseWorkout = () => {
    setWorkoutActive(false);
    setWorkoutStartedAt(null);
  };

  const discardActiveWorkout = () => {
    triggerHaptic(30);
    setWorkoutActive(false);
    setWorkoutStartedAt(null);
    setSecondsElapsed(0);
    setExercises([]);
    setWorkoutNotes('');
    setCelebratedPrKeys(new Set());
    try {
      localStorage.removeItem(ACTIVE_WORKOUT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    showToast('Active workout draft cleared.');
  };

  const addExerciseToSession = (name: string) => {
    triggerHaptic(20);
    const prev = lastLiftMap[name.toLowerCase()];
    setExercises((curr) => [
      ...curr,
      {
        name,
        sets: [
          {
            weight: prev?.weight ?? 20,
            reps: prev?.reps ?? 10,
            done: false,
          },
        ],
      },
    ]);
    if (!workoutActive) startOrResumeWorkout();
  };

  useEffect(() => {
    if (initialDraft?.workoutActive || (initialDraft?.exercises?.length ?? 0) > 0) {
      showToast('⚡ Active workout restored automatically');
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) loadUserAndClubs(session.user.id);
      else setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) loadUserAndClubs(session.user.id);
      else {
        setProfile(null);
        setClubs([]);
        setActiveClub(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Sleep-proof real-clock timer anchored to workoutStartedAt
  useEffect(() => {
    if (!workoutActive) return;
    const startTs = workoutStartedAt ?? Date.now() - secondsElapsed * 1000;
    if (!workoutStartedAt) setWorkoutStartedAt(startTs);

    const interval = setInterval(() => {
      setSecondsElapsed(Math.max(0, Math.floor((Date.now() - startTs) / 1000)));
    }, 1000);
    return () => clearInterval(interval);
  }, [workoutActive, workoutStartedAt]);

  // Auto-save active workout state on every edit so browser reloads never lose sets
  useEffect(() => {
    try {
      if (workoutActive || exercises.length > 0) {
        localStorage.setItem(
          ACTIVE_WORKOUT_STORAGE_KEY,
          JSON.stringify({
            workoutActive,
            workoutStartedAt,
            workoutTitle,
            workoutType,
            secondsElapsed,
            exercises,
            workoutNotes,
          })
        );
      } else {
        localStorage.removeItem(ACTIVE_WORKOUT_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [
    workoutActive,
    workoutStartedAt,
    workoutTitle,
    workoutType,
    secondsElapsed,
    exercises,
    workoutNotes,
  ]);

  const loadUserAndClubs = async (userId: string) => {
    setLoading(true);
    const { data: prof } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (prof) setProfile(prof);

    const { data: memberships } = await supabase
      .from('group_members')
      .select('group_id, groups(*)')
      .eq('user_id', userId);

    const userClubs: Club[] = (memberships || []).map((m: any) => m.groups).filter(Boolean);
    setClubs(userClubs);
    if (userClubs.length > 0) {
      const current = activeClub && userClubs.find(c => c.id === activeClub.id) ? activeClub : userClubs[0];
      setActiveClub(current);
      await loadClubData(current.id, userId);
    }
    setLoading(false);
  };

  const loadClubData = async (clubId: string, userId: string) => {
    const { data: mems } = await supabase
      .from('group_members')
      .select('profiles(*)')
      .eq('group_id', clubId);
    const memberProfiles: Profile[] = (mems || []).map((m: any) => m.profiles).filter(Boolean);
    setClubMembers(memberProfiles);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const { data: todayWorkouts } = await supabase
      .from('workouts')
      .select('user_id')
      .eq('group_id', clubId)
      .gte('completed_at', startOfDay.toISOString());
    setCheckedInTodayIds(new Set((todayWorkouts || []).map((w: any) => w.user_id)));

    const { data: feedData, error: feedErr } = await supabase
      .from('posts')
      .select('*, profiles!posts_user_id_fkey(username, display_name, avatar_url), post_likes(user_id), comments(id, content, created_at, user_id)')
      .eq('group_id', clubId)
      .order('created_at', { ascending: false })
      .limit(30);
    if (feedErr) {
      console.error('Feed load error:', feedErr);
      showToast(`Feed error: ${feedErr.message}`);
    }
    setPosts(feedData || []);

    const { data: hist } = await supabase
      .from('workouts')
      .select('*, workout_exercises(*)')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false })
      .limit(25);
    setWorkoutHistory(hist || []);

    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
    const { data: allClubW } = await supabase
      .from('workouts')
      .select('*, workout_exercises(*)')
      .eq('group_id', clubId)
      .gte('completed_at', fourteenDaysAgo);
    setClubWorkouts(allClubW || []);

    const { data: duelsData } = await supabase
      .from('club_duels')
      .select('*')
      .eq('group_id', clubId)
      .order('created_at', { ascending: false })
      .limit(12);
    setClubDuels((duelsData as DuelRecord[]) || []);

    const liftLookup: Record<string, { weight: number; reps: number; e1rm: number }> = {};
    (hist || []).forEach((w: any) => {
      (w.workout_exercises || []).forEach((we: any) => {
        const key = (we.exercise_name || '').toLowerCase();
        const wt = Number(we.weight) || 0;
        const rp = Number(we.reps) || 0;
        const e1rm = wt * (1 + rp / 30);
        if (key) {
          if (!liftLookup[key]) {
            liftLookup[key] = { weight: wt || 20, reps: rp || 10, e1rm };
          } else if (e1rm > liftLookup[key].e1rm) {
            liftLookup[key].e1rm = e1rm;
          }
        }
      });
    });
    setLastLiftMap(liftLookup);

    const { data: chals } = await supabase
      .from('challenges')
      .select('*, challenge_participants(user_id, progress)')
      .eq('group_id', clubId)
      .order('created_at', { ascending: false });
    setChallenges(chals || []);

    const { data: myNudges } = await supabase
      .from('friend_nudges')
      .select('*, sender:profiles!friend_nudges_sender_id_fkey(display_name, username)')
      .eq('receiver_id', userId)
      .order('created_at', { ascending: false })
      .limit(10);
    setNudges(myNudges || []);
  };

  useEffect(() => {
    if (!activeClub || !session) return;
    const channel = supabase
      .channel(`club-${activeClub.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts', filter: `group_id=eq.${activeClub.id}` }, () => {
        loadClubData(activeClub.id, session.user.id);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_likes' }, () => {
        loadClubData(activeClub.id, session.user.id);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, () => {
        loadClubData(activeClub.id, session.user.id);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'club_duels', filter: `group_id=eq.${activeClub.id}` }, () => {
        loadClubData(activeClub.id, session.user.id);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'friend_nudges', filter: `receiver_id=eq.${session.user.id}` }, (payload) => {
        triggerHaptic([40, 40, 40]);
        showToast(`⚡ Friend Nudge: ${payload.new.message}`);
        loadClubData(activeClub.id, session.user.id);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeClub, session]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (authMode === 'signup') {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) return setAuthError(error.message);
      if (data.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          username: username.toLowerCase().replace(/[^a-z0-9_]/g, '') || `athlete_${Date.now().toString().slice(-4)}`,
          display_name: displayName || username || 'Athlete',
          weekly_goal: 4,
        });
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setAuthError(error.message);
    }
  };

  const handleCreateClub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clubNameInput.trim() || !session) return;
    setClubError('');
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    const { data: newGroup, error } = await supabase
      .from('groups')
      .insert({ name: clubNameInput.trim(), invite_code: code, created_by: session.user.id })
      .select()
      .single();
    if (error) return setClubError(error.message);

    await supabase.from('group_members').insert({ group_id: newGroup.id, user_id: session.user.id, role: 'admin' });
    setClubNameInput('');
    showToast(`Club created! Invite Code: ${code}`);
    await loadUserAndClubs(session.user.id);
  };

  const handleJoinClub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCodeInput.trim() || !session) return;
    setClubError('');
    const { data: group, error } = await supabase
      .from('groups')
      .select('*')
      .eq('invite_code', inviteCodeInput.trim().toUpperCase())
      .single();
    if (error || !group) return setClubError('Invalid invite code. Check with your friend.');

    const { error: joinErr } = await supabase
      .from('group_members')
      .insert({ group_id: group.id, user_id: session.user.id, role: 'member' });
    if (joinErr) return setClubError('You are already in this club or cannot join.');

    setInviteCodeInput('');
    showToast(`Joined ${group.name}!`);
    await loadUserAndClubs(session.user.id);
  };

  const handleNudgeFriend = async (friend: Profile) => {
    if (!activeClub || !session || nudgedToday.has(friend.id)) return;
    triggerHaptic(35);
    const msg = `${profile?.display_name || 'Your buddy'} nudged you: "Don't break the streak — log today's workout!"`;
    const { error } = await supabase.from('friend_nudges').insert({
      group_id: activeClub.id,
      sender_id: session.user.id,
      receiver_id: friend.id,
      message: msg,
    });
    if (!error) {
      setNudgedToday(new Set(nudgedToday).add(friend.id));
      showToast(`Sent accountability nudge to ${friend.display_name}!`);
    }
  };

  const handleCreateDuel = async (opponentId: string, metric: 'volume' | 'workouts' | 'sets') => {
    if (!activeClub || !session) return;
    triggerHaptic(35);
    const startsAt = new Date();
    const endsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const { error } = await supabase.from('club_duels').insert({
      group_id: activeClub.id,
      challenger_id: session.user.id,
      opponent_id: opponentId,
      metric,
      xp_stake: 150,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
    });
    if (error) {
      showToast(`Duel error: ${error.message}`);
      return;
    }
    const opName = clubMembers.find((m) => m.id === opponentId)?.display_name || 'teammate';
    await supabase.from('posts').insert({
      group_id: activeClub.id,
      user_id: session.user.id,
      post_type: 'update',
      content: `⚔️ ${profile?.display_name || 'Member'} challenged ${opName} to a 7-Day 1v1 Duel (${metric.toUpperCase()}) for +150 XP!`,
    });
    showToast(`1v1 Duel started vs ${opName}!`);
    await loadClubData(activeClub.id, session.user.id);
  };

  const handleClaimDuelWin = async (duel: DuelRecord) => {
    if (!activeClub || !session || !profile) return;
    triggerHaptic([50, 40, 100]);
    await supabase
      .from('club_duels')
      .update({ winner_claimed_by: session.user.id })
      .eq('id', duel.id);

    await supabase
      .from('profiles')
      .update({ xp: (profile.xp || 0) + duel.xp_stake })
      .eq('id', session.user.id);

    setCelebration({
      type: 'workout',
      badgeText: `+${duel.xp_stake} DUEL XP`,
      title: '1v1 Duel Victory!',
      subtitle: `You outworked your rival over 7 days and claimed +${duel.xp_stake} XP!`,
      accentColor: '#B8FF00',
    });
    await loadUserAndClubs(session.user.id);
  };

  const handleSaveAsRoutine = () => {
    if (exercises.length === 0) {
      showToast('Add at least one exercise before saving a routine.');
      return;
    }
    triggerHaptic(25);
    const name = workoutTitle.trim() || `${workoutType} Routine`;
    const newRoutine: SavedRoutine = {
      id: Date.now().toString(),
      name,
      split: workoutType,
      exercises: exercises.map((ex) => ({
        name: ex.name,
        sets: ex.sets.map((s) => ({ weight: s.weight, reps: s.reps })),
      })),
    };
    persistRoutines([newRoutine, ...savedRoutines]);
    showToast(`Saved "${name}" to your Routines!`);
  };

  const handleLoadRoutine = (routine: SavedRoutine) => {
    triggerHaptic(30);
    setWorkoutTitle(routine.name);
    setWorkoutType(routine.split);
    setExercises(
      routine.exercises.map((ex) => {
        const prev = lastLiftMap[ex.name.toLowerCase()];
        return {
          name: ex.name,
          sets: ex.sets.map((s) => ({
            weight: prev?.weight ?? s.weight,
            reps: prev?.reps ?? s.reps,
            done: false,
          })),
        };
      })
    );
    startOrResumeWorkout();
    setShowRoutinesDrawer(false);
    showToast(`Loaded "${routine.name}" — auto-saved as you lift!`);
  };

  const handleFinishWorkout = async () => {
    if (!activeClub || !session) {
      showToast('Error: No active club or user session.');
      return;
    }
    setSavingWorkout(true);
    const mins = Math.max(1, Math.round(secondsElapsed / 60));
    const finalTitle = workoutTitle.trim() || `${workoutType} Session`;
    const prevXp = profile?.xp || 0;
    const prevRank = getRankForXp(prevXp).current.name;
    const nextRankObj = getRankForXp(prevXp + 50).current;
    const promoted = nextRankObj.name !== prevRank;

    const { data: workout, error: workoutErr } = await supabase
      .from('workouts')
      .insert({
        user_id: session.user.id,
        group_id: activeClub.id,
        title: finalTitle,
        split_type: workoutType,
        workout_type: finalTitle,
        duration_minutes: mins,
        notes: workoutNotes,
        completed_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (workoutErr || !workout) {
      console.error('Workout insert failed:', workoutErr);
      setSavingWorkout(false);
      showToast(`Save failed: ${workoutErr?.message || 'Check Supabase RLS policies'}`);
      return;
    }

    if (exercises.length > 0) {
      const rows = exercises.flatMap((ex) => {
        const libMatch = EXERCISE_LIBRARY.find(
          (item) => item.name.toLowerCase() === ex.name.toLowerCase()
        );
        const muscleGroup = libMatch?.muscle || workoutType || 'Core';

        return ex.sets.map((s, idx) => ({
          workout_id: workout.id,
          exercise_name: ex.name,
          muscle_group: muscleGroup,
          set_number: idx + 1,
          reps: Number(s.reps) || 0,
          weight: Number(s.weight) || 0,
        }));
      });

      const { error: setsErr } = await supabase.from('workout_exercises').insert(rows);
      if (setsErr) {
        console.error('Sets insert failed:', setsErr);
        showToast(`Workout saved, but sets failed: ${setsErr.message}`);
      }
    }

    const summaryLines = exercises.map(
      (ex) => `• ${ex.name} (${ex.sets.length} sets)`
    );
    const postBody = [
      `Completed ${finalTitle} (${mins} mins)`,
      ...summaryLines,
      workoutNotes.trim() ? `"${workoutNotes.trim()}"` : '',
    ]
      .filter(Boolean)
      .join('\n');

    await supabase.from('posts').insert({
      group_id: activeClub.id,
      user_id: session.user.id,
      post_type: 'workout',
      content: postBody,
      image_url: null,
    });

    const newXp = prevXp + 50;
    const newTotal = (profile?.total_workouts || 0) + 1;
    const newStreak = checkedInTodayIds.has(session.user.id)
      ? Math.max(1, profile?.current_streak || 1)
      : (profile?.current_streak || 0) + 1;

    await supabase
      .from('profiles')
      .update({
        xp: newXp,
        total_workouts: newTotal,
        current_streak: newStreak,
        longest_streak: Math.max(profile?.longest_streak || 0, newStreak),
      })
      .eq('id', session.user.id);

    const receiptExercises = exercises.map((ex) => {
      const best = ex.sets.reduce(
        (top, s) => ((s.weight || 0) >= (top.weight || 0) ? s : top),
        ex.sets[0] || { weight: 0, reps: 0 }
      );
      return {
        name: ex.name,
        setCount: ex.sets.length,
        bestSet: `${best.weight}kg × ${best.reps}`,
      };
    });
    const sessionTotalSets = exercises.reduce((sum, ex) => sum + ex.sets.length, 0);

    triggerHaptic([50, 40, 100]);
    try {
      localStorage.removeItem(ACTIVE_WORKOUT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setSavingWorkout(false);
    setWorkoutActive(false);
    setWorkoutStartedAt(null);
    setSecondsElapsed(0);
    setExercises([]);
    setWorkoutNotes('');
    setCelebratedPrKeys(new Set());

    setCelebration({
      type: 'workout',
      badgeText: promoted ? `RANK UP: ${nextRankObj.name}` : '+50 XP EARNED',
      title: promoted ? `Promoted to ${nextRankObj.name}!` : 'Session Locked In!',
      subtitle: promoted
        ? `You crossed ${nextRankObj.minXp} XP and climbed into the ${nextRankObj.name} Division.`
        : `${finalTitle} (${mins} mins) posted to ${activeClub.name}. Your streak is alive.`,
      accentColor: promoted ? nextRankObj.color : '#B8FF00',
    });

    if (receiptExercises.length > 0) {
      setFlexReceipt({
        athleteName: profile?.display_name || 'Athlete',
        username: profile?.username || 'member',
        xp: newXp,
        clubName: activeClub.name,
        inviteCode: activeClub.invite_code,
        workoutTitle: finalTitle,
        dateStr: new Date().toLocaleDateString(),
        durationMins: mins,
        totalVolumeKg: Math.round(totalVolumeKg),
        totalSets: sessionTotalSets,
        exercises: receiptExercises,
      });
    }

    await loadUserAndClubs(session.user.id);
    setActiveTab('feed');
  };

  const handlePostCardioToClub = async (entry: CardioEntry) => {
    if (!activeClub || !session) return;
    const paceStr = (entry.durationMin / Math.max(0.1, entry.distanceKm)).toFixed(2);
    const titleStr = `${entry.type} — ${entry.distanceKm} km`;
    const prevXp = profile?.xp || 0;

    const { error: wErr } = await supabase.from('workouts').insert({
      user_id: session.user.id,
      group_id: activeClub.id,
      title: titleStr,
      split_type: 'Cardio',
      workout_type: titleStr,
      duration_minutes: entry.durationMin,
      notes: `Pace: ${paceStr} min/km${entry.avgHr ? ` | Avg HR: ${entry.avgHr} bpm` : ''}`,
      completed_at: new Date().toISOString(),
    });

    if (wErr) {
      showToast(`Cardio post failed: ${wErr.message}`);
      return;
    }

    await supabase.from('posts').insert({
      group_id: activeClub.id,
      user_id: session.user.id,
      post_type: 'workout',
      content: `🏃‍♂️ ${entry.type}: ${entry.distanceKm} km in ${entry.durationMin} mins (${paceStr} min/km${entry.avgHr ? ` · ${entry.avgHr} bpm` : ''})`,
      image_url: null,
    });

    const newStreak = checkedInTodayIds.has(session.user.id)
      ? Math.max(1, profile?.current_streak || 1)
      : (profile?.current_streak || 0) + 1;

    await supabase
      .from('profiles')
      .update({
        xp: prevXp + 50,
        total_workouts: (profile?.total_workouts || 0) + 1,
        current_streak: newStreak,
        longest_streak: Math.max(profile?.longest_streak || 0, newStreak),
      })
      .eq('id', session.user.id);

    triggerHaptic([45, 35, 80]);
    setCelebration({
      type: 'workout',
      badgeText: '+50 HYBRID XP',
      title: `${entry.type} Logged!`,
      subtitle: `${entry.distanceKm} km in ${entry.durationMin} mins posted to ${activeClub.name}.`,
      accentColor: '#38BDF8',
    });

    await loadUserAndClubs(session.user.id);
    setActiveTab('feed');
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!newPostText.trim() && !postImageFile) || !activeClub || !session) return;
    setUploadingPost(true);
    let imageUrl: string | null = null;

    if (postImageFile) {
      const ext = postImageFile.name.split('.').pop();
      const filePath = `${session.user.id}/${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage.from('workout-media').upload(filePath, postImageFile);
      if (uploadErr) {
        showToast(`Photo upload failed: ${uploadErr.message}`);
      } else {
        const { data } = supabase.storage.from('workout-media').getPublicUrl(filePath);
        imageUrl = data.publicUrl;
      }
    }

    const { error: postErr } = await supabase.from('posts').insert({
      group_id: activeClub.id,
      user_id: session.user.id,
      post_type: imageUrl ? 'photo' : 'update',
      content: newPostText.trim(),
      image_url: imageUrl,
    });

    if (postErr) {
      setUploadingPost(false);
      showToast(`Post failed: ${postErr.message}`);
      return;
    }

    triggerHaptic(25);
    setNewPostText('');
    setPostImageFile(null);
    setUploadingPost(false);
    showToast('Posted to club feed!');
    await loadClubData(activeClub.id, session.user.id);
  };

  const handleToggleLike = async (post: any) => {
    if (!session) return;
    triggerHaptic(18);
    const alreadyLiked = post.post_likes?.some((l: any) => l.user_id === session.user.id);
    if (alreadyLiked) {
      await supabase.from('post_likes').delete().eq('post_id', post.id).eq('user_id', session.user.id);
    } else {
      await supabase.from('post_likes').insert({ post_id: post.id, user_id: session.user.id });
    }
    if (activeClub) loadClubData(activeClub.id, session.user.id);
  };

  const handleAddComment = async (postId: string) => {
    const text = commentInputs[postId]?.trim();
    if (!text || !session) return;
    await supabase.from('comments').insert({ post_id: postId, user_id: session.user.id, content: text });
    setCommentInputs({ ...commentInputs, [postId]: '' });
    if (activeClub) loadClubData(activeClub.id, session.user.id);
  };

  const handleCreateChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChallengeTitle.trim() || !activeClub || !session) return;
    const end = new Date();
    end.setDate(end.getDate() + 30);
    const { data: chal } = await supabase
      .from('challenges')
      .insert({
        group_id: activeClub.id,
        created_by: session.user.id,
        title: newChallengeTitle.trim(),
        target_workouts: newChallengeTarget,
        start_date: new Date().toISOString(),
        end_date: end.toISOString(),
      })
      .select()
      .single();

    if (chal) {
      await supabase.from('challenge_participants').insert({ challenge_id: chal.id, user_id: session.user.id, progress: 0 });
    }
    setNewChallengeTitle('');
    showToast('Group challenge launched!');
    loadClubData(activeClub.id, session.user.id);
  };

  const totalVolumeKg = exercises.reduce(
    (sum, ex) => sum + ex.sets.reduce((sAcc, s) => sAcc + (Number(s.weight) || 0) * (Number(s.reps) || 0), 0),
    0
  );
  const animatedVolumeKg = useAnimatedNumber(totalVolumeKg, 300);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070709] flex items-center justify-center">
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#B8FF00] text-black font-black text-lg flex items-center justify-center mx-auto mb-3 animate-glow-breathe animate-pulse">
            RC
          </div>
          <p className="text-zinc-400 text-xs font-bold tracking-[0.2em]">LOADING REP CLUB...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-[#070709] text-white flex flex-col justify-center px-6 max-w-md mx-auto animate-tab-enter">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#B8FF00]/10 border border-[#B8FF00]/30 text-[#B8FF00] text-xs font-bold mb-4">
            <Zap className="w-3.5 h-3.5" /> PRIVATE FITNESS ACCOUNTABILITY
          </div>
          <h1 className="text-4xl font-black tracking-tight">REP CLUB</h1>
          <p className="text-zinc-400 mt-2 text-sm">Rank up, log lifts, and hold your crew accountable.</p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4 bg-[#111114] p-6 rounded-3xl border border-white/10 shadow-2xl">
          <div className="flex bg-zinc-900 p-1 rounded-xl">
            <button type="button" onClick={() => setAuthMode('login')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${authMode === 'login' ? 'bg-[#B8FF00] text-black' : 'text-zinc-400'}`}>
              LOG IN
            </button>
            <button type="button" onClick={() => setAuthMode('signup')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${authMode === 'signup' ? 'bg-[#B8FF00] text-black' : 'text-zinc-400'}`}>
              CREATE ACCOUNT
            </button>
          </div>

          {authMode === 'signup' && (
            <>
              <input type="text" placeholder="Display Name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required className="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:border-[#B8FF00] outline-none" />
              <input type="text" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} required className="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:border-[#B8FF00] outline-none" />
            </>
          )}

          <input type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:border-[#B8FF00] outline-none" />
          <input type="password" placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} required className="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:border-[#B8FF00] outline-none" />

          {authError && <p className="text-red-400 text-xs font-medium">{authError}</p>}

          <button type="submit" className="w-full bg-[#B8FF00] hover:bg-[#a6e600] text-black font-black py-3.5 rounded-xl text-sm tracking-wide active:scale-[0.98] transition">
            {authMode === 'login' ? 'ENTER CLUB →' : 'JOIN REP CLUB →'}
          </button>
        </form>
      </div>
    );
  }

  if (!activeClub) {
    return (
      <div className="min-h-screen bg-[#070709] text-white flex flex-col justify-center px-6 max-w-md mx-auto animate-tab-enter">
        <h2 className="text-2xl font-black mb-1">Join Your Crew</h2>
        <p className="text-zinc-400 text-sm mb-6">REP CLUB is strictly private. Enter a friend's invite code or start a new club.</p>

        <form onSubmit={handleJoinClub} className="bg-[#111114] p-5 rounded-3xl border border-white/10 mb-4 space-y-3">
          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Have an Invite Code?</label>
          <div className="flex gap-2">
            <input type="text" placeholder="e.g. A9B2X1" value={inviteCodeInput} onChange={(e) => setInviteCodeInput(e.target.value)} className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm uppercase font-mono focus:border-[#B8FF00] outline-none" />
            <button type="submit" className="bg-[#B8FF00] text-black font-black px-5 rounded-xl text-sm active:scale-95 transition">JOIN</button>
          </div>
        </form>

        <form onSubmit={handleCreateClub} className="bg-[#111114] p-5 rounded-3xl border border-white/10 space-y-3">
          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Or Start a Private Club</label>
          <input type="text" placeholder="Club Name (e.g. Big Boys Club)" value={clubNameInput} onChange={(e) => setClubNameInput(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:border-[#B8FF00] outline-none" />
          <button type="submit" className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-3 rounded-xl text-sm active:scale-[0.98] transition">CREATE PRIVATE CLUB</button>
        </form>

        {clubError && <p className="text-red-400 text-xs mt-3 text-center">{clubError}</p>}
      </div>
    );
  }

  const xp = profile?.xp || 0;
  const rankInfo = getRankForXp(xp);
  const checkedInMembers = clubMembers.filter((m) => checkedInTodayIds.has(m.id));
  const slackingMembers = clubMembers.filter((m) => !checkedInTodayIds.has(m.id));
  const sortedLeaderboard = [...clubMembers].sort((a, b) => (b.xp || 0) - (a.xp || 0));

  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recentWorkouts = workoutHistory.filter(
    (w) => new Date(w.completed_at).getTime() >= sevenDaysAgo
  );
  const muscleSets7d: Record<string, number> = {};
  recentWorkouts.forEach((w: any) => {
    (w.workout_exercises || []).forEach((we: any) => {
      const libMatch = EXERCISE_LIBRARY.find(
        (item) => item.name.toLowerCase() === (we.exercise_name || '').toLowerCase()
      );
      const muscle = we.muscle_group || libMatch?.muscle || 'Core';
      muscleSets7d[muscle] = (muscleSets7d[muscle] || 0) + 1;
    });
  });

  const completedSetsCount = exercises.reduce(
    (sum, ex) => sum + ex.sets.filter((s) => s.done).length,
    0
  );
  const totalSetsCount = exercises.reduce((sum, ex) => sum + ex.sets.length, 0);

  return (
    <div className="min-h-screen bg-[#070709] text-white pb-28 max-w-lg mx-auto border-x border-white/5 relative">
      <div className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-44 bg-gradient-to-b from-[#B8FF00]/[0.07] to-transparent z-0" />

      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#B8FF00] text-black font-black text-xs px-4 py-2.5 rounded-full shadow-[0_0_25px_rgba(184,255,0,0.45)] animate-modal-spring">
          {toast}
        </div>
      )}

      <header className="sticky top-0 z-30 bg-[#070709]/85 backdrop-blur-xl border-b border-white/10 px-4 py-3 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-black tracking-tight text-lg bg-gradient-to-r from-white to-zinc-300 bg-clip-text text-transparent">
              REP CLUB
            </span>
            <span
              className="text-[10px] font-black px-2 py-0.5 rounded-full border transition-all"
              style={{
                color: rankInfo.current.color,
                borderColor: `${rankInfo.current.color}55`,
                backgroundColor: `${rankInfo.current.color}18`,
              }}
            >
              {rankInfo.current.name}
            </span>
            {(workoutActive || exercises.length > 0) && (
              <button
                type="button"
                onClick={() => setActiveTab('workout')}
                className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 px-2 py-0.5 text-[9px] font-black text-emerald-300"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" /> SAVED LIVE
              </button>
            )}
          </div>
          <p className="text-[11px] text-zinc-400 flex items-center gap-1.5 mt-0.5">
            <Shield className="w-3 h-3 text-[#B8FF00]" /> {activeClub.name} ·{' '}
            <span className="font-mono text-zinc-200">{activeClub.invite_code}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              triggerHaptic(18);
              setIsLibraryOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900/90 border border-white/10 text-xs font-extrabold text-[#B8FF00] hover:border-[#B8FF00]/50 active:scale-95 transition"
          >
            <BookOpen className="w-3.5 h-3.5" /> Guides
          </button>
          <button
            onClick={() => {
              triggerHaptic(18);
              navigator.clipboard.writeText(activeClub.invite_code);
              showToast(`Invite code ${activeClub.invite_code} copied!`);
            }}
            className="p-2 rounded-xl bg-zinc-900/90 border border-white/10 text-zinc-300 hover:text-[#B8FF00] active:scale-95 transition"
            title="Copy Invite Code"
          >
            <Copy className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main key={activeTab} className="p-4 space-y-5 relative z-10 animate-tab-enter">
        {/* === TAB 1: HOME DASHBOARD === */}
        {activeTab === 'home' && (
          <>
            <TiltSpotlightCard>
              <RankHeroBanner
                xp={xp}
                streak={profile?.current_streak || 0}
                workoutsCount={profile?.total_workouts || 0}
                weeklyGoal={profile?.weekly_goal || 4}
                weeklyDone={recentWorkouts.length}
                checkedInToday={checkedInTodayIds.has(session.user.id)}
              />
            </TiltSpotlightCard>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => {
                  triggerHaptic(30);
                  startOrResumeWorkout();
                  setActiveTab('workout');
                }}
                className="col-span-2 bg-[#B8FF00] hover:bg-[#a6e600] text-black font-black py-3.5 rounded-2xl text-sm flex items-center justify-center gap-2 animate-glow-breathe active:scale-[0.98] transition"
              >
                <Dumbbell className="w-4 h-4" />{' '}
                {workoutActive || exercises.length > 0
                  ? `RESUME ${workoutTitle.toUpperCase()} (${exercises.length} EX)`
                  : 'START WORKOUT (+50 XP)'}
              </button>
              <button
                onClick={() => {
                  triggerHaptic(20);
                  setActiveTab('fuel');
                }}
                className="bg-[#111114] hover:border-[#B8FF00]/40 border border-white/10 p-3 rounded-2xl text-left active:scale-[0.97] transition"
              >
                <p className="text-[10px] font-black uppercase text-sky-400">Fuel &amp; Cardio</p>
                <p className="text-xs font-bold text-white truncate mt-0.5">Macros, Micros &amp; Runs</p>
              </button>
              <button
                onClick={() => {
                  triggerHaptic(20);
                  setActiveTab('ranks');
                }}
                className="bg-[#111114] hover:border-[#B8FF00]/40 border border-white/10 p-3 rounded-2xl text-left active:scale-[0.97] transition"
              >
                <p className="text-[10px] font-black uppercase text-[#B8FF00]">1v1 Crew Duels</p>
                <p className="text-xs font-bold text-white truncate mt-0.5">
                  {clubDuels.filter((d) => !d.winner_claimed_by).length} Active Battles
                </p>
              </button>
            </div>

            <CrewRaidBossCard
              clubWorkouts={clubWorkouts}
              members={clubMembers}
              currentUserId={session.user.id}
              onClaimRaidBonus={async () => {
                if (!profile) return;
                triggerHaptic([50, 40, 100]);
                await supabase
                  .from('profiles')
                  .update({ xp: (profile.xp || 0) + 200 })
                  .eq('id', session.user.id);
                setCelebration({
                  type: 'workout',
                  badgeText: '+200 RAID XP',
                  title: 'Raid Boss Defeated!',
                  subtitle: 'Your crew crushed the weekly volume target and claimed +200 XP!',
                  accentColor: '#FACC15',
                });
                await loadUserAndClubs(session.user.id);
              }}
            />

            <MuscleRecoveryCard workoutHistory={workoutHistory} />

            <MuscleHeatmapCard muscleSets={muscleSets7d} />

            <div className="bg-[#111114] p-5 rounded-3xl border border-white/10 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-black text-xs uppercase tracking-widest flex items-center gap-2 text-zinc-200">
                  <Bell className="w-4 h-4 text-[#B8FF00]" /> Club Radar
                </h3>
                <span className="text-xs font-bold text-zinc-400">
                  {checkedInMembers.length}/{clubMembers.length} active today
                </span>
              </div>

              <div>
                <p className="text-[11px] font-bold text-emerald-400 uppercase mb-2">
                  Checked In Today ({checkedInMembers.length})
                </p>
                {checkedInMembers.length === 0 ? (
                  <p className="text-xs text-zinc-500">Nobody has logged a workout yet today. Be first!</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {checkedInMembers.map((m) => (
                      <span
                        key={m.id}
                        className="inline-flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold px-3 py-1.5 rounded-full"
                      >
                        <Check className="w-3 h-3" /> {m.display_name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <p className="text-[11px] font-bold text-rose-400 uppercase mb-2">
                  Pending Check-In ({slackingMembers.length})
                </p>
                <div className="space-y-2">
                  {slackingMembers.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between bg-zinc-900/70 px-3.5 py-2.5 rounded-2xl border border-white/5"
                    >
                      <div>
                        <p className="text-sm font-bold">{m.display_name}</p>
                        <p className="text-[11px] text-zinc-400">
                          @{m.username} · {m.current_streak || 0}d streak
                        </p>
                      </div>
                      {m.id !== session.user.id && (
                        <button
                          onClick={() => handleNudgeFriend(m)}
                          disabled={nudgedToday.has(m.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-black active:scale-95 transition ${
                            nudgedToday.has(m.id)
                              ? 'bg-zinc-800 text-zinc-500'
                              : 'bg-[#B8FF00]/15 text-[#B8FF00] border border-[#B8FF00]/40 hover:bg-[#B8FF00] hover:text-black'
                          }`}
                        >
                          {nudgedToday.has(m.id) ? 'NUDGED ✓' : '⚡ NUDGE'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {nudges.length > 0 && (
              <div className="bg-[#111114] p-4 rounded-3xl border border-white/10 space-y-2">
                <h3 className="text-xs font-bold uppercase text-zinc-400">Recent Nudges</h3>
                {nudges.slice(0, 3).map((n) => (
                  <div key={n.id} className="text-xs bg-zinc-900/80 p-3 rounded-xl border border-white/5 text-zinc-200">
                    {n.message}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* === TAB 2: SOCIAL FEED === */}
        {activeTab === 'feed' && (
          <div className="space-y-4">
            <form onSubmit={handleCreatePost} className="bg-[#111114] p-4 rounded-3xl border border-white/10 space-y-3">
              <textarea
                rows={2}
                placeholder="Share a gym check-in, PR flex, or post-workout update..."
                value={newPostText}
                onChange={(e) => setNewPostText(e.target.value)}
                className="w-full bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3 text-sm outline-none focus:border-[#B8FF00] resize-none"
              />
              {postImageFile && (
                <div className="text-xs text-[#B8FF00] flex items-center justify-between bg-zinc-900 px-3 py-2 rounded-xl">
                  <span>Attached: {postImageFile.name}</span>
                  <button type="button" onClick={() => setPostImageFile(null)} className="text-zinc-400">Remove</button>
                </div>
              )}
              <div className="flex items-center justify-between">
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => setPostImageFile(e.target.files?.[0] || null)} />
                <button type="button" onClick={() => fileInputRef.current?.click()} className="flex items-center gap-1.5 text-xs font-bold text-zinc-300 bg-zinc-900 px-3 py-2 rounded-xl border border-white/10 active:scale-95 transition">
                  <Camera className="w-4 h-4 text-[#B8FF00]" /> Add Photo
                </button>
                <button type="submit" disabled={uploadingPost} className="bg-[#B8FF00] text-black font-black text-xs px-5 py-2.5 rounded-xl active:scale-95 transition">
                  {uploadingPost ? 'POSTING...' : 'POST UPDATE'}
                </button>
              </div>
            </form>

            {posts.map((post) => {
              const liked = post.post_likes?.some((l: any) => l.user_id === session.user.id);
              return (
                <div key={post.id} className="bg-[#111114] p-4 rounded-3xl border border-white/10 space-y-3 transition-all">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-[#B8FF00]/20 border border-[#B8FF00]/30 text-[#B8FF00] font-black flex items-center justify-center text-xs">
                        {(post.profiles?.display_name || 'A')[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-bold">{post.profiles?.display_name || 'Member'}</p>
                        <p className="text-[11px] text-zinc-400">@{post.profiles?.username} · {new Date(post.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                      </div>
                    </div>
                    {post.user_id === session.user.id && (
                      <button
                        onClick={async () => {
                          await supabase.from('posts').delete().eq('id', post.id);
                          loadClubData(activeClub.id, session.user.id);
                        }}
                        className="text-zinc-500 hover:text-red-400 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {post.post_type === 'workout' && (
                    <div className="inline-flex items-center gap-1.5 bg-[#B8FF00]/10 border border-[#B8FF00]/30 text-[#B8FF00] text-xs font-bold px-3 py-1 rounded-full">
                      <Dumbbell className="w-3.5 h-3.5" /> VERIFIED WORKOUT
                    </div>
                  )}

                  {post.content && <p className="text-sm text-zinc-100 leading-relaxed whitespace-pre-line">{post.content}</p>}

                  {post.image_url && (
                    <img src={post.image_url} alt="Workout" className="w-full max-h-80 object-cover rounded-2xl border border-white/10" />
                  )}

                  <div className="flex items-center gap-4 pt-1 border-t border-white/5">
                    <button onClick={() => handleToggleLike(post)} className={`flex items-center gap-1.5 text-xs font-bold active:scale-110 transition ${liked ? 'text-[#B8FF00]' : 'text-zinc-400'}`}>
                      <Heart className={`w-4 h-4 ${liked ? 'fill-[#B8FF00]' : ''}`} /> {post.post_likes?.length || 0} Kudos
                    </button>
                    <span className="flex items-center gap-1.5 text-xs font-bold text-zinc-400">
                      <MessageSquare className="w-4 h-4" /> {post.comments?.length || 0}
                    </span>
                  </div>

                  {post.comments?.length > 0 && (
                    <div className="space-y-1.5 bg-zinc-900/70 p-2.5 rounded-xl">
                      {post.comments.map((c: any) => {
                        const commenter = clubMembers.find((m) => m.id === c.user_id);
                        return (
                          <p key={c.id} className="text-xs">
                            <span className="font-bold text-zinc-200">
                              @{commenter?.username || 'member'}:{' '}
                            </span>
                            <span className="text-zinc-300">{c.content}</span>
                          </p>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Hype them up..."
                      value={commentInputs[post.id] || ''}
                      onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                      className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#B8FF00]"
                    />
                    <button onClick={() => handleAddComment(post.id)} className="bg-zinc-800 px-3 rounded-xl text-[#B8FF00] active:scale-95 transition">
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* === TAB 3: INTUITIVE WORKOUT TRACKER & ROUTINES === */}
        {activeTab === 'workout' && (
          <div className="space-y-4">
            <div className="bg-gradient-to-r from-[#16161C] to-[#101014] p-4 rounded-3xl border border-white/10 space-y-3 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={workoutTitle}
                  onChange={(e) => setWorkoutTitle(e.target.value)}
                  placeholder="Workout Name (e.g. Heavy Push A)"
                  className="bg-transparent text-lg font-black text-white placeholder-zinc-500 outline-none border-b border-transparent focus:border-[#B8FF00] w-full"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  {(workoutActive || exercises.length > 0) && (
                    <button
                      type="button"
                      onClick={discardActiveWorkout}
                      className="px-2.5 py-2 rounded-xl text-[11px] font-bold bg-zinc-900 border border-white/10 text-zinc-400 hover:text-rose-400 active:scale-95 transition"
                      title="Discard Active Draft"
                    >
                      CLEAR
                    </button>
                  )}
                  <button
                    onClick={() => {
                      triggerHaptic(25);
                      if (workoutActive) pauseWorkout();
                      else startOrResumeWorkout();
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 active:scale-95 transition ${
                      workoutActive
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-[#B8FF00] text-black'
                    }`}
                  >
                    {workoutActive ? (
                      <>
                        <Square className="w-3.5 h-3.5" /> PAUSE
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" /> START
                      </>
                    )}
                  </button>
                </div>
              </div>

              {(workoutActive || exercises.length > 0) && (
                <div className="flex items-center justify-between rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3 py-1.5 text-[10px] font-bold text-emerald-300">
                  <span>● Auto-Saved Vault Active — survives phone lock &amp; reloads</span>
                  <span>LIVE</span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                <div className="bg-zinc-950/80 rounded-2xl p-2.5 border border-white/5">
                  <p className="text-[10px] font-bold uppercase text-zinc-400">Duration</p>
                  <p className="font-mono text-sm font-black text-white tabular-nums">
                    {Math.floor(secondsElapsed / 60)}:{String(secondsElapsed % 60).padStart(2, '0')}
                  </p>
                </div>
                <div className="bg-zinc-950/80 rounded-2xl p-2.5 border border-white/5">
                  <p className="text-[10px] font-bold uppercase text-zinc-400">Volume</p>
                  <p className="font-mono text-sm font-black text-[#B8FF00] tabular-nums">
                    {animatedVolumeKg.toLocaleString()} kg
                  </p>
                </div>
                <div className="bg-zinc-950/80 rounded-2xl p-2.5 border border-white/5">
                  <p className="text-[10px] font-bold uppercase text-zinc-400">Sets Done</p>
                  <p className="font-mono text-sm font-black text-white tabular-nums">
                    {completedSetsCount}/{totalSetsCount}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowRoutinesDrawer(!showRoutinesDrawer)}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-white/10 py-2.5 rounded-xl text-xs font-extrabold text-zinc-200 active:scale-[0.98] transition"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-[#B8FF00]" />
                  Routines ({savedRoutines.length + BUILTIN_TEMPLATES.length})
                </button>
                <button
                  type="button"
                  onClick={handleSaveAsRoutine}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-[#B8FF00]/15 hover:bg-[#B8FF00]/25 border border-[#B8FF00]/40 py-2.5 rounded-xl text-xs font-extrabold text-[#B8FF00] active:scale-[0.98] transition"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  Save Routine
                </button>
              </div>

              {showRoutinesDrawer && (
                <div className="bg-zinc-950 border border-white/10 rounded-2xl p-3 space-y-2.5 animate-tab-enter">
                  <p className="text-[11px] font-black uppercase tracking-wider text-zinc-400">
                    Your Saved & Starter Routines
                  </p>
                  {[...savedRoutines, ...BUILTIN_TEMPLATES].map((r) => {
                    const isCustomSaved = savedRoutines.some((sr) => sr.id === r.id);
                    return (
                      <div
                        key={r.id}
                        className="flex items-center justify-between bg-zinc-900/90 p-2.5 rounded-xl border border-white/5"
                      >
                        <div className="pr-2">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-black text-white">{r.name}</p>
                            {isCustomSaved && (
                              <span className="rounded bg-[#B8FF00]/15 px-1.5 py-0.5 text-[9px] font-black text-[#B8FF00]">
                                SAVED
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-400 line-clamp-1">
                            {r.exercises.map((e) => e.name).join(' · ')}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleLoadRoutine(r)}
                            className="bg-[#B8FF00] text-black font-black text-[11px] px-2.5 py-1.5 rounded-lg active:scale-95 transition"
                          >
                            LOAD
                          </button>
                          {isCustomSaved && (
                            <button
                              type="button"
                              onClick={() => {
                                persistRoutines(savedRoutines.filter((item) => item.id !== r.id));
                                showToast('Routine deleted');
                              }}
                              className="p-1.5 text-zinc-500 hover:text-red-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <IntervalTimerCard onHaptic={triggerHaptic} />

            <div className="bg-[#111114] p-4 rounded-3xl border border-white/10 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {['Push', 'Pull', 'Legs', 'Upper', 'Lower', 'Full Body', 'Cardio'].map((split) => (
                  <button
                    key={split}
                    onClick={() => {
                      triggerHaptic(15);
                      setWorkoutType(split);
                      setWorkoutTitle(`${split} Day`);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold active:scale-95 transition ${
                      workoutType === split
                        ? 'bg-[#B8FF00] text-black'
                        : 'bg-zinc-900 text-zinc-400 border border-white/5'
                    }`}
                  >
                    {split}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setIsLibraryOpen(true)}
                className="w-full flex items-center justify-between bg-[#B8FF00]/10 hover:bg-[#B8FF00]/15 border border-[#B8FF00]/35 px-3.5 py-2.5 rounded-2xl text-left active:scale-[0.98] transition"
              >
                <div className="flex items-center gap-2.5">
                  <BookOpen className="w-4 h-4 text-[#B8FF00]" />
                  <div>
                    <p className="text-xs font-black text-[#B8FF00] uppercase">Full Exercise Library & Form Guides</p>
                    <p className="text-[11px] text-zinc-400">Filter by muscle, inspect form cues & swaps</p>
                  </div>
                </div>
                <span className="text-xs font-black text-[#B8FF00]">OPEN →</span>
              </button>

              <div className="relative">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Search or type a custom exercise..."
                  value={exerciseSearch}
                  onChange={(e) => setExerciseSearch(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-xs outline-none focus:border-[#B8FF00]"
                />
              </div>

              {exerciseSearch.trim().length > 0 &&
                !EXERCISE_LIBRARY.some(
                  (e) => e.name.toLowerCase() === exerciseSearch.trim().toLowerCase()
                ) && (
                  <button
                    type="button"
                    onClick={() => {
                      addExerciseToSession(exerciseSearch.trim());
                      showToast(`Added custom exercise "${exerciseSearch.trim()}"`);
                      setExerciseSearch('');
                    }}
                    className="w-full flex items-center justify-center gap-1.5 bg-zinc-900 hover:border-[#B8FF00] border border-dashed border-[#B8FF00]/50 text-[#B8FF00] text-xs font-extrabold py-2 rounded-xl"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> + Create Custom "{exerciseSearch.trim()}"
                  </button>
                )}

              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                {EXERCISE_LIBRARY.filter((ex) =>
                  ex.name.toLowerCase().includes(exerciseSearch.toLowerCase())
                ).map((ex) => (
                  <button
                    key={ex.id}
                    onClick={() => addExerciseToSession(ex.name)}
                    className="text-xs bg-zinc-900 hover:border-[#B8FF00] border border-white/5 px-3 py-1.5 rounded-xl flex items-center gap-1 active:scale-95 transition"
                  >
                    <Plus className="w-3 h-3 text-[#B8FF00]" /> {ex.name}
                  </button>
                ))}
              </div>
            </div>

            {exercises.map((ex, exIdx) => {
              const prevLift = lastLiftMap[ex.name.toLowerCase()];
              const libEntry = EXERCISE_LIBRARY.find(
                (item) => item.name.toLowerCase() === ex.name.toLowerCase()
              );
              const showGuide = inlineGuideEx === `${exIdx}-${ex.name}`;

              return (
                <div key={exIdx} className="bg-[#111114] p-4 rounded-3xl border border-white/10 space-y-3 shadow-lg animate-tab-enter">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-black text-[#B8FF00]">{ex.name}</p>
                        {libEntry && (
                          <button
                            type="button"
                            onClick={() =>
                              setInlineGuideEx(showGuide ? null : `${exIdx}-${ex.name}`)
                            }
                            className="rounded-md bg-zinc-800 px-1.5 py-0.5 text-[10px] font-bold text-zinc-300 hover:text-[#B8FF00] flex items-center gap-0.5"
                          >
                            <Info className="w-3 h-3" /> Cues
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-400">
                        {prevLift
                          ? `PREV: ${prevLift.weight} kg × ${prevLift.reps} reps`
                          : 'First time logging this lift'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setPlateCalcTarget({
                            weight: ex.sets[0]?.weight || 60,
                            name: ex.name,
                          })
                        }
                        className="text-[11px] font-bold bg-zinc-900 border border-white/10 text-zinc-300 hover:text-[#B8FF00] px-2 py-1 rounded-lg flex items-center gap-1 active:scale-95 transition"
                        title="Barbell Plate Calculator"
                      >
                        <Disc className="w-3 h-3" /> Plates
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerRestForExercise(ex.name)}
                        className="text-[11px] font-bold bg-zinc-900 border border-white/10 text-[#B8FF00] px-2.5 py-1 rounded-lg flex items-center gap-1 active:scale-95 transition"
                      >
                        <Timer className="w-3 h-3" /> Rest
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic(15);
                          const updated = [...exercises];
                          const lastSet = updated[exIdx].sets[updated[exIdx].sets.length - 1] || {
                            weight: 20,
                            reps: 10,
                          };
                          updated[exIdx].sets.push({
                            weight: lastSet.weight,
                            reps: lastSet.reps,
                            done: false,
                          });
                          setExercises(updated);
                        }}
                        className="text-[11px] font-bold bg-zinc-800 px-2.5 py-1 rounded-lg active:scale-95 transition"
                      >
                        + Set
                      </button>
                      <button
                        type="button"
                        onClick={() => setExercises(exercises.filter((_, i) => i !== exIdx))}
                        className="p-1 text-zinc-500 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {prevLift && (
                    <OverloadNudgeBadge
                      prevWeight={prevLift.weight}
                      prevReps={prevLift.reps}
                      onApplyOverload={(nextWeight) => {
                        triggerHaptic(25);
                        const updated = [...exercises];
                        updated[exIdx].sets = updated[exIdx].sets.map((st) => ({
                          ...st,
                          weight: nextWeight,
                        }));
                        setExercises(updated);
                        showToast(`Applied +2.5kg progressive overload (${nextWeight}kg)!`);
                      }}
                    />
                  )}

                  {showGuide && libEntry && (
                    <div className="rounded-2xl bg-zinc-950 border border-[#B8FF00]/30 p-3 text-xs space-y-1.5 animate-tab-enter">
                      <p className="font-black text-[#B8FF00] uppercase text-[10px]">
                        Form Checklist ({libEntry.muscle})
                      </p>
                      <ul className="list-disc pl-4 space-y-1 text-zinc-200">
                        {libEntry.cues.map((cue, idx) => (
                          <li key={idx}>{cue}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="grid grid-cols-12 gap-2 text-[10px] font-bold uppercase text-zinc-500 px-1">
                    <span className="col-span-3">Set</span>
                    <span className="col-span-3 text-center">Kg</span>
                    <span className="col-span-3 text-center">Reps</span>
                    <span className="col-span-3 text-right">Done</span>
                  </div>

                  {ex.sets.map((s, sIdx) => {
                    const currentE1rm = (Number(s.weight) || 0) * (1 + (Number(s.reps) || 0) / 30);
                    const isPr =
                      prevLift && prevLift.e1rm > 0 && currentE1rm > prevLift.e1rm && s.weight > 0;

                    return (
                      <div
                        key={sIdx}
                        className={`grid grid-cols-12 items-center gap-2 p-1.5 rounded-xl transition-all duration-200 ${
                          s.done
                            ? 'bg-[#B8FF00]/12 border border-[#B8FF00]/35'
                            : 'bg-zinc-900/60'
                        }`}
                      >
                        <div className="col-span-3 flex items-center gap-1 pl-1">
                          <span className="text-xs font-black text-zinc-400">#{sIdx + 1}</span>
                          {isPr && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-amber-400/20 px-1 py-0.5 text-[9px] font-black text-amber-300 animate-pulse">
                              <Crown className="h-2.5 w-2.5" /> PR
                            </span>
                          )}
                        </div>
                        <input
                          type="number"
                          value={s.weight}
                          onChange={(e) => {
                            const updated = [...exercises];
                            updated[exIdx].sets[sIdx].weight = Number(e.target.value);
                            setExercises(updated);
                          }}
                          className="col-span-3 bg-zinc-950 border border-zinc-800 rounded-lg py-1.5 text-center text-xs font-bold"
                        />
                        <input
                          type="number"
                          value={s.reps}
                          onChange={(e) => {
                            const updated = [...exercises];
                            updated[exIdx].sets[sIdx].reps = Number(e.target.value);
                            setExercises(updated);
                          }}
                          className="col-span-3 bg-zinc-950 border border-zinc-800 rounded-lg py-1.5 text-center text-xs font-bold"
                        />
                        <div className="col-span-3 flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              const updated = [...exercises];
                              const nextDone = !updated[exIdx].sets[sIdx].done;
                              updated[exIdx].sets[sIdx].done = nextDone;
                              setExercises(updated);

                              if (nextDone) {
                                triggerRestForExercise(ex.name);
                                const prKey = `${ex.name.toLowerCase()}-${sIdx}`;
                                if (isPr && !celebratedPrKeys.has(prKey)) {
                                  triggerHaptic([45, 35, 90]);
                                  setCelebratedPrKeys(new Set(celebratedPrKeys).add(prKey));
                                  setCelebration({
                                    type: 'pr',
                                    badgeText: 'ALL-TIME RECORD',
                                    title: `New ${ex.name} PR!`,
                                    subtitle: `You just crushed ${s.weight} kg × ${s.reps} reps — beating your previous best estimated 1RM.`,
                                    accentColor: '#FACC15',
                                  });
                                } else {
                                  triggerHaptic(30);
                                }
                              }
                            }}
                            className={`px-2.5 py-1.5 rounded-lg border active:scale-90 transition ${
                              s.done
                                ? 'bg-[#B8FF00] border-[#B8FF00] text-black shadow-[0_0_12px_rgba(184,255,0,0.4)]'
                                : 'bg-zinc-950 border-zinc-700 text-zinc-400 hover:border-[#B8FF00]'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}

            <div className="bg-[#111114] p-4 rounded-3xl border border-white/10 space-y-3">
              <input
                type="text"
                placeholder="Session notes (how did the pump feel?)..."
                value={workoutNotes}
                onChange={(e) => setWorkoutNotes(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:border-[#B8FF00]"
              />

              <button
                onClick={handleFinishWorkout}
                disabled={savingWorkout}
                className="w-full bg-[#B8FF00] hover:bg-[#a6e600] text-black font-black py-3.5 rounded-2xl text-sm animate-glow-breathe active:scale-[0.98] transition"
              >
                {savingWorkout ? 'SAVING SESSION...' : 'FINISH & POST TO CLUB (+50 XP)'}
              </button>
            </div>

            <div className="bg-[#111114] p-4 rounded-3xl border border-white/10 space-y-2.5">
              <h3 className="text-xs font-black uppercase tracking-wider text-zinc-400">
                Past Workouts (Tap to Inspect, Repeat, or Share)
              </h3>
              {workoutHistory.length === 0 ? (
                <p className="text-xs text-zinc-500">No workouts logged yet.</p>
              ) : (
                workoutHistory.map((w) => {
                  const isOpen = expandedHistoryId === w.id;
                  const grouped: Record<string, { weight: number; reps: number }[]> = {};
                  let sessionVol = 0;
                  (w.workout_exercises || []).forEach((we: any) => {
                    if (!grouped[we.exercise_name]) grouped[we.exercise_name] = [];
                    grouped[we.exercise_name].push({ weight: we.weight, reps: we.reps });
                    sessionVol += (Number(we.weight) || 0) * (Number(we.reps) || 0);
                  });

                  return (
                    <div key={w.id} className="bg-zinc-900/80 rounded-2xl border border-white/5 overflow-hidden">
                      <div
                        onClick={() => setExpandedHistoryId(isOpen ? null : w.id)}
                        className="flex justify-between items-center p-3 cursor-pointer"
                      >
                        <div>
                          <p className="text-sm font-bold text-white">{w.title || w.workout_type}</p>
                          <p className="text-[11px] text-zinc-400">
                            {new Date(w.completed_at).toLocaleDateString()} · {w.duration_minutes} mins ·{' '}
                            {Object.keys(grouped).length} exercises
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-[#B8FF00]">+50 XP</span>
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4 text-zinc-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-zinc-400" />
                          )}
                        </div>
                      </div>

                      {isOpen && (
                        <div className="border-t border-white/5 bg-zinc-950/80 p-3 space-y-2.5 text-xs animate-tab-enter">
                          {Object.keys(grouped).length === 0 ? (
                            <p className="text-zinc-500">No individual sets recorded for this session.</p>
                          ) : (
                            Object.entries(grouped).map(([exName, sets]) => (
                              <div key={exName} className="space-y-1">
                                <p className="font-bold text-[#B8FF00]">{exName}</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {sets.map((st, idx) => (
                                    <span
                                      key={idx}
                                      className="bg-zinc-900 border border-white/5 px-2 py-0.5 rounded text-[11px] text-zinc-300"
                                    >
                                      {st.weight}kg × {st.reps}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            ))
                          )}

                          {Object.keys(grouped).length > 0 && (
                            <div className="grid grid-cols-2 gap-2 mt-2">
                              <button
                                type="button"
                                onClick={() => {
                                  triggerHaptic(25);
                                  setWorkoutTitle(w.title || w.workout_type);
                                  setExercises(
                                    Object.entries(grouped).map(([exName, sets]) => ({
                                      name: exName,
                                      sets: sets.map((s) => ({
                                        weight: s.weight,
                                        reps: s.reps,
                                        done: false,
                                      })),
                                    }))
                                  );
                                  startOrResumeWorkout();
                                  showToast(`Loaded "${w.title || w.workout_type}" into active tracker!`);
                                }}
                                className="flex items-center justify-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-white font-black py-2 rounded-xl text-xs active:scale-95 transition"
                              >
                                <RotateCcw className="w-3.5 h-3.5" /> REPEAT
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  triggerHaptic(25);
                                  setFlexReceipt({
                                    athleteName: profile?.display_name || 'Athlete',
                                    username: profile?.username || 'member',
                                    xp: profile?.xp || 0,
                                    clubName: activeClub.name,
                                    inviteCode: activeClub.invite_code,
                                    workoutTitle: w.title || w.workout_type,
                                    dateStr: new Date(w.completed_at).toLocaleDateString(),
                                    durationMins: w.duration_minutes || 45,
                                    totalVolumeKg: Math.round(sessionVol),
                                    totalSets: (w.workout_exercises || []).length,
                                    exercises: Object.entries(grouped).map(([exName, sets]) => {
                                      const best = sets.reduce(
                                        (top, s) => ((s.weight || 0) >= (top.weight || 0) ? s : top),
                                        sets[0]
                                      );
                                      return {
                                        name: exName,
                                        setCount: sets.length,
                                        bestSet: `${best.weight}kg × ${best.reps}`,
                                      };
                                    }),
                                  });
                                }}
                                className="flex items-center justify-center gap-1.5 bg-[#B8FF00]/15 border border-[#B8FF00]/40 text-[#B8FF00] font-black py-2 rounded-xl text-xs active:scale-95 transition"
                              >
                                <Share2 className="w-3.5 h-3.5" /> FLEX CARD
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* === TAB 4: FUEL & HYBRID RUN TRACKER === */}
        {activeTab === 'fuel' && (
          <FuelAndRunTab
            onPostCardioToClub={handlePostCardioToClub}
            onToast={showToast}
            onHaptic={triggerHaptic}
          />
        )}

        {/* === TAB 5: LEADERBOARD, 1v1 DUELS & CHALLENGES === */}
        {activeTab === 'ranks' && (
          <div className="space-y-5">
            <CrewDuelsSection
              duels={clubDuels}
              members={clubMembers}
              currentUserId={session.user.id}
              clubWorkouts={clubWorkouts}
              onCreateDuel={handleCreateDuel}
              onClaimDuelWin={handleClaimDuelWin}
            />

            <div className="bg-[#111114] p-5 rounded-3xl border border-white/10 space-y-3">
              <h2 className="font-black text-base flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#B8FF00]" /> Club Divisions & XP
              </h2>
              {sortedLeaderboard.map((m, idx) => {
                const mRank = getRankForXp(m.xp || 0).current;
                return (
                  <div
                    key={m.id}
                    className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                      idx === 0
                        ? 'bg-[#B8FF00]/10 border-[#B8FF00]/40 shadow-[0_0_20px_rgba(184,255,0,0.1)]'
                        : 'bg-zinc-900/80 border-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-7 h-7 rounded-xl font-black text-xs flex items-center justify-center ${
                          idx === 0 ? 'bg-[#B8FF00] text-black' : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-bold">{m.display_name}</p>
                          <span
                            className="rounded px-1.5 py-0.5 text-[9px] font-black"
                            style={{
                              color: mRank.color,
                              backgroundColor: `${mRank.color}18`,
                            }}
                          >
                            {mRank.name}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400">
                          {m.total_workouts || 0} workouts · {m.current_streak || 0}d streak
                        </p>
                      </div>
                    </div>
                    <span className="font-black text-sm text-[#B8FF00]">{m.xp || 0} XP</span>
                  </div>
                );
              })}
            </div>

            <div className="bg-[#111114] p-5 rounded-3xl border border-white/10 space-y-3">
              <h3 className="font-black text-base flex items-center gap-2">
                <Award className="w-5 h-5 text-[#B8FF00]" /> Active Challenges
              </h3>
              <form onSubmit={handleCreateChallenge} className="flex gap-2">
                <input
                  type="text"
                  placeholder="New challenge (e.g. 20 Workouts in 30 Days)"
                  value={newChallengeTitle}
                  onChange={(e) => setNewChallengeTitle(e.target.value)}
                  className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#B8FF00]"
                />
                <button type="submit" className="bg-[#B8FF00] text-black font-black px-3.5 rounded-xl text-xs active:scale-95 transition">ADD</button>
              </form>

              {challenges.map((c) => (
                <div key={c.id} className="bg-zinc-900/80 p-3.5 rounded-2xl border border-white/5">
                  <div className="flex justify-between items-center">
                    <p className="text-sm font-bold">{c.title}</p>
                    <span className="text-[11px] font-bold text-[#B8FF00]">{c.target_workouts} target</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">Ends {new Date(c.end_date).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* === TAB 6: PROFILE & SETTINGS === */}
        {activeTab === 'profile' && (
          <div className="space-y-4">
            <InstallAppBanner onToast={showToast} />

            <button
              type="button"
              onClick={() => setWrappedOpen(true)}
              className="w-full rounded-2xl bg-gradient-to-r from-[#B8FF00]/20 via-sky-500/15 to-amber-400/20 border border-[#B8FF00]/40 py-3 text-xs font-black text-[#B8FF00] flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
            >
              <Sparkles className="w-4 h-4" /> OPEN MONTHLY REP CLUB WRAPPED
            </button>

            <div className="bg-[#111114] p-5 rounded-3xl border border-white/10 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black">{profile?.display_name}</h2>
                  <p className="text-xs text-zinc-400">
                    @{profile?.username} ·{' '}
                    <span className="font-bold" style={{ color: rankInfo.current.color }}>
                      {rankInfo.current.name} DIVISION
                    </span>
                  </p>
                </div>
                <button
                  onClick={() => supabase.auth.signOut()}
                  className="flex items-center gap-1.5 text-xs font-bold text-red-400 bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-xl active:scale-95 transition"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign Out
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-zinc-900/80 p-3.5 rounded-2xl border border-white/5">
                  <p className="text-xs text-zinc-400">Current Streak</p>
                  <p className="text-xl font-black text-orange-400">{profile?.current_streak || 0} Days</p>
                </div>
                <div className="bg-zinc-900/80 p-3.5 rounded-2xl border border-white/5">
                  <p className="text-xs text-zinc-400">Longest Streak</p>
                  <p className="text-xl font-black">{profile?.longest_streak || 0} Days</p>
                </div>
              </div>

              <div className="bg-zinc-900/80 p-4 rounded-2xl border border-white/5 space-y-2">
                <p className="text-xs font-bold text-[#B8FF00] uppercase">Invite Friends to {activeClub.name}</p>
                <p className="text-xs text-zinc-400">Share this code with your gym friends so they can join your private club:</p>
                <div className="flex items-center justify-between bg-zinc-950 px-4 py-2.5 rounded-xl border border-zinc-800">
                  <span className="font-mono font-black tracking-widest text-base">{activeClub.invite_code}</span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(activeClub.invite_code);
                      showToast('Invite code copied!');
                    }}
                    className="text-xs font-bold text-[#B8FF00] active:scale-95 transition"
                  >
                    COPY
                  </button>
                </div>
              </div>
            </div>

            <StrengthAnalyticsSection workoutHistory={workoutHistory} />

            <MuscleRecoveryCard workoutHistory={workoutHistory} />

            <MuscleHeatmapCard muscleSets={muscleSets7d} />
          </div>
        )}
      </main>

      {/* MONTHLY REP CLUB WRAPPED STORY DECK */}
      <RepClubWrappedModal
        isOpen={wrappedOpen}
        onClose={() => setWrappedOpen(false)}
        athleteName={profile?.display_name || 'Athlete'}
        clubName={activeClub.name}
        xp={xp}
        streak={profile?.current_streak || 0}
        workoutHistory={workoutHistory}
      />

      {/* INTERACTIVE BARBELL PLATE CALCULATOR & WARM-UP RAMP MODAL */}
      <PlateCalculatorModal
        targetWeight={plateCalcTarget?.weight ?? null}
        exerciseName={plateCalcTarget?.name}
        onClose={() => setPlateCalcTarget(null)}
      />

      {/* SHAREABLE WORKOUT RECEIPT PNG FLEX MODAL */}
      <WorkoutFlexReceiptModal
        data={flexReceipt}
        onClose={() => setFlexReceipt(null)}
        onToast={showToast}
      />

      {/* KINETIC PR & RANK-UP CELEBRATION MODAL */}
      <CelebrationOverlay data={celebration} onClose={() => setCelebration(null)} />

      {/* FLOATING SMART REST TIMER PILL */}
      <SmartRestTimerPill
        triggerSeconds={restTrigger.sec}
        triggerKey={restTrigger.key}
        exerciseLabel={restTrigger.label}
      />

      {/* FULL-SCREEN EXERCISE LIBRARY & FORM GUIDE MODAL */}
      <ExerciseLibraryModal
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
        onSelectExercise={(ex: ExerciseItem) => {
          addExerciseToSession(ex.name);
          setActiveTab('workout');
          showToast(`Added ${ex.name} to workout!`);
        }}
      />

      {/* BOTTOM NAVIGATION BAR (6 TABS) */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg bg-[#070709]/90 backdrop-blur-xl border-t border-white/10 px-1.5 py-2 flex justify-around z-40">
        {[
          { id: 'home', label: 'Home', icon: Flame },
          { id: 'feed', label: 'Feed', icon: Users },
          { id: 'workout', label: 'Lift', icon: Dumbbell },
          { id: 'fuel', label: 'Fuel', icon: Utensils },
          { id: 'ranks', label: 'Ranks', icon: Trophy },
          { id: 'profile', label: 'Profile', icon: User },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                triggerHaptic(12);
                setActiveTab(item.id as any);
              }}
              className={`relative flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-2xl active:scale-90 transition-all duration-200 ${
                active
                  ? 'text-[#B8FF00] bg-[#B8FF00]/12 scale-105'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="nav-active-pill"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  className="absolute -top-2 h-0.5 w-5 rounded-full bg-[#B8FF00] shadow-[0_0_8px_#B8FF00]"
                />
              )}
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-extrabold">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}