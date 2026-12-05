import React, { useState, useEffect, useRef } from 'react';
import { supabase } from './lib/supabase';
import {
  Flame, Trophy, Dumbbell, Users, User, Bell, Plus, Check,
  Heart, MessageSquare, Send, Trash2, Camera, Zap, Shield,
  Award, Play, Square, LogOut, Copy, Search, BookOpen, Timer
} from 'lucide-react';
import { ExerciseLibraryModal, SmartRestTimerPill } from './components/ExerciseTools';
import { EXERCISE_LIBRARY, type ExerciseItem } from './data/exercises';
// --- TYPES ---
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

export default function App() {
  // Auth & Core State
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [authError, setAuthError] = useState('');

  // App Navigation & Club State
  const [activeTab, setActiveTab] = useState<'home' | 'feed' | 'workout' | 'ranks' | 'profile'>('home');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [, setClubs] = useState<Club[]>([]);
  const [activeClub, setActiveClub] = useState<Club | null>(null);
  const [clubMembers, setClubMembers] = useState<Profile[]>([]);
  const [checkedInTodayIds, setCheckedInTodayIds] = useState<Set<string>>(new Set());

  // Club Onboarding Modal
  const [clubNameInput, setClubNameInput] = useState('');
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [clubError, setClubError] = useState('');

  // Feed State
  const [posts, setPosts] = useState<any[]>([]);
  const [newPostText, setNewPostText] = useState('');
  const [postImageFile, setPostImageFile] = useState<File | null>(null);
  const [uploadingPost, setUploadingPost] = useState(false);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Workout Tracker State
  const [workoutActive, setWorkoutActive] = useState(false);
  const [workoutType, setWorkoutType] = useState('Push');
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [exercises, setExercises] = useState<
    Array<{ name: string; sets: { weight: number; reps: number; done?: boolean }[] }>
  >([]);
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [workoutNotes, setWorkoutNotes] = useState('');
  const [savingWorkout, setSavingWorkout] = useState(false);
  const [workoutHistory, setWorkoutHistory] = useState<any[]>([]);

  // Challenges & Nudges
  const [challenges, setChallenges] = useState<any[]>([]);
  const [newChallengeTitle, setNewChallengeTitle] = useState('');
  const [newChallengeTarget] = useState(20);
  const [nudges, setNudges] = useState<any[]>([]);
  const [nudgedToday, setNudgedToday] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);

  // Exercise Library & Smart Rest Timer State
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [restTrigger, setRestTrigger] = useState<{ sec: number | null; key: number; label?: string }>({
    sec: null,
    key: 0,
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  // Helper to start Smart Rest Timer based on exercise type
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

  // 1. Initialize Auth Session
  useEffect(() => {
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

  // Workout Timer
  useEffect(() => {
    if (!workoutActive) return;
    const interval = setInterval(() => setSecondsElapsed((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [workoutActive]);

  // 2. Load Profile & Private Clubs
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

  // 3. Load Group-Isolated Data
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

    const { data: feedData } = await supabase
      .from('posts')
      .select('*, profiles(username, display_name, avatar_url), post_likes(user_id), comments(id, content, created_at, profiles(username))')
      .eq('group_id', clubId)
      .order('created_at', { ascending: false })
      .limit(30);
    setPosts(feedData || []);

    const { data: hist } = await supabase
      .from('workouts')
      .select('*')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false })
      .limit(15);
    setWorkoutHistory(hist || []);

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

  // 4. Realtime Subscriptions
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
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'friend_nudges', filter: `receiver_id=eq.${session.user.id}` }, (payload) => {
        showToast(`⚡ Friend Nudge: ${payload.new.message}`);
        loadClubData(activeClub.id, session.user.id);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeClub, session]);

  // --- HANDLERS ---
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

  const handleFinishWorkout = async () => {
    if (!activeClub || !session) return;
    setSavingWorkout(true);
    const mins = Math.max(1, Math.round(secondsElapsed / 60));

    const { data: workout, error } = await supabase
      .from('workouts')
      .insert({
        user_id: session.user.id,
        group_id: activeClub.id,
        workout_type: workoutType,
        duration_minutes: mins,
        notes: workoutNotes,
        completed_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (!error && workout && exercises.length > 0) {
      const rows = exercises.flatMap((ex) =>
        ex.sets.map((s, idx) => ({
          workout_id: workout.id,
          exercise_name: ex.name,
          set_number: idx + 1,
          reps: s.reps,
          weight: s.weight,
        }))
      );
      await supabase.from('workout_exercises').insert(rows);
    }

    setSavingWorkout(false);
    setWorkoutActive(false);
    setSecondsElapsed(0);
    setExercises([]);
    setWorkoutNotes('');
    showToast('Workout saved! +50 XP awarded.');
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
      if (!uploadErr) {
        const { data } = supabase.storage.from('workout-media').getPublicUrl(filePath);
        imageUrl = data.publicUrl;
      }
    }

    await supabase.from('posts').insert({
      group_id: activeClub.id,
      user_id: session.user.id,
      post_type: imageUrl ? 'photo' : 'update',
      content: newPostText.trim(),
      image_url: imageUrl,
    });

    setNewPostText('');
    setPostImageFile(null);
    setUploadingPost(false);
    await loadClubData(activeClub.id, session.user.id);
  };

  const handleToggleLike = async (post: any) => {
    if (!session) return;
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

  // --- LOADING SCREEN ---
  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090B] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#B8FF00] text-black font-black flex items-center justify-center mx-auto mb-3 animate-pulse">
            RC
          </div>
          <p className="text-zinc-400 text-sm font-medium tracking-wide">LOADING REP CLUB...</p>
        </div>
      </div>
    );
  }

  // --- AUTH SCREEN ---
  if (!session) {
    return (
      <div className="min-h-screen bg-[#09090B] text-white flex flex-col justify-center px-6 max-w-md mx-auto">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#B8FF00]/10 border border-[#B8FF00]/30 text-[#B8FF00] text-xs font-bold mb-4">
            <Zap className="w-3.5 h-3.5" /> PRIVATE FITNESS ACCOUNTABILITY
          </div>
          <h1 className="text-4xl font-black tracking-tight">REP CLUB</h1>
          <p className="text-zinc-400 mt-2 text-sm">No skipping silently. Log workouts, flex PRs, and hold your crew accountable.</p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4 bg-[#121215] p-6 rounded-3xl border border-zinc-800">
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
              <input type="text" placeholder="Display Name (e.g. Alex Rivera)" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:border-[#B8FF00] outline-none" />
              <input type="text" placeholder="Username (e.g. alexlifts)" value={username} onChange={(e) => setUsername(e.target.value)} required className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:border-[#B8FF00] outline-none" />
            </>
          )}

          <input type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:border-[#B8FF00] outline-none" />
          <input type="password" placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} required className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:border-[#B8FF00] outline-none" />

          {authError && <p className="text-red-400 text-xs font-medium">{authError}</p>}

          <button type="submit" className="w-full bg-[#B8FF00] hover:bg-[#a6e600] text-black font-black py-3.5 rounded-xl text-sm tracking-wide transition">
            {authMode === 'login' ? 'ENTER CLUB →' : 'JOIN REP CLUB →'}
          </button>
        </form>
      </div>
    );
  }

  // --- CREATE OR JOIN PRIVATE GROUP SCREEN ---
  if (!activeClub) {
    return (
      <div className="min-h-screen bg-[#09090B] text-white flex flex-col justify-center px-6 max-w-md mx-auto">
        <h2 className="text-2xl font-black mb-1">Join Your Crew</h2>
        <p className="text-zinc-400 text-sm mb-6">REP CLUB is strictly private. Enter a friend's invite code or start a new club.</p>

        <form onSubmit={handleJoinClub} className="bg-[#121215] p-5 rounded-3xl border border-zinc-800 mb-4 space-y-3">
          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Have an Invite Code?</label>
          <div className="flex gap-2">
            <input type="text" placeholder="e.g. A9B2X1" value={inviteCodeInput} onChange={(e) => setInviteCodeInput(e.target.value)} className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm uppercase font-mono focus:border-[#B8FF00] outline-none" />
            <button type="submit" className="bg-[#B8FF00] text-black font-black px-5 rounded-xl text-sm">JOIN</button>
          </div>
        </form>

        <form onSubmit={handleCreateClub} className="bg-[#121215] p-5 rounded-3xl border border-zinc-800 space-y-3">
          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Or Start a Private Club</label>
          <input type="text" placeholder="Club Name (e.g. 6AM Iron Squad)" value={clubNameInput} onChange={(e) => setClubNameInput(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:border-[#B8FF00] outline-none" />
          <button type="submit" className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-3 rounded-xl text-sm">CREATE PRIVATE CLUB</button>
        </form>

        {clubError && <p className="text-red-400 text-xs mt-3 text-center">{clubError}</p>}
      </div>
    );
  }

  // Derived Stats
  const level = Math.floor((profile?.xp || 0) / 250) + 1;
  const checkedInMembers = clubMembers.filter((m) => checkedInTodayIds.has(m.id));
  const slackingMembers = clubMembers.filter((m) => !checkedInTodayIds.has(m.id));
  const sortedLeaderboard = [...clubMembers].sort((a, b) => (b.xp || 0) - (a.xp || 0));

  return (
    <div className="min-h-screen bg-[#09090B] text-white pb-28 max-w-lg mx-auto border-x border-zinc-900">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#B8FF00] text-black font-bold text-xs px-4 py-2.5 rounded-full shadow-lg">
          {toast}
        </div>
      )}

      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 bg-[#09090B]/90 backdrop-blur-md border-b border-zinc-900 px-4 py-3 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-black tracking-tight text-lg">REP CLUB</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#B8FF00]/15 text-[#B8FF00] border border-[#B8FF00]/30">
              LVL {level}
            </span>
          </div>
          <p className="text-xs text-zinc-400 flex items-center gap-1.5">
            <Shield className="w-3 h-3 text-[#B8FF00]" /> {activeClub.name} · Code: <span className="font-mono text-zinc-200">{activeClub.invite_code}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsLibraryOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-[#B8FF00] hover:border-[#B8FF00]/50"
            title="Exercise Guides"
          >
            <BookOpen className="w-3.5 h-3.5" /> Guides
          </button>
          <button
            onClick={() => {
              navigator.clipboard.writeText(activeClub.invite_code);
              showToast(`Invite code ${activeClub.invite_code} copied!`);
            }}
            className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-[#B8FF00]"
            title="Copy Invite Code"
          >
            <Copy className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* MAIN CONTENT BY TAB */}
      <main className="p-4 space-y-5">
        {/* === TAB 1: HOME DASHBOARD === */}
        {activeTab === 'home' && (
          <>
            {/* Hero Stats Card */}
            <div className="bg-gradient-to-br from-[#16161A] to-[#0E0E11] p-5 rounded-3xl border border-zinc-800">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-xs text-zinc-400 font-semibold uppercase">Today's Status</p>
                  <h2 className="text-xl font-black mt-0.5">
                    {checkedInTodayIds.has(session.user.id) ? 'Session Locked In ✅' : 'Not Checked In Yet ⚠️'}
                  </h2>
                </div>
                <div className="flex items-center gap-1.5 bg-orange-500/15 border border-orange-500/30 px-3 py-1.5 rounded-2xl text-orange-400 font-black text-sm">
                  <Flame className="w-4 h-4 fill-orange-400" /> {profile?.current_streak || 0}d
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="bg-zinc-900/80 p-3 rounded-2xl border border-zinc-800/80">
                  <p className="text-[11px] text-zinc-400">Total XP</p>
                  <p className="text-lg font-black text-[#B8FF00]">{profile?.xp || 0}</p>
                </div>
                <div className="bg-zinc-900/80 p-3 rounded-2xl border border-zinc-800/80">
                  <p className="text-[11px] text-zinc-400">Workouts</p>
                  <p className="text-lg font-black">{profile?.total_workouts || 0}</p>
                </div>
                <div className="bg-zinc-900/80 p-3 rounded-2xl border border-zinc-800/80">
                  <p className="text-[11px] text-zinc-400">Weekly Goal</p>
                  <p className="text-lg font-black">{profile?.weekly_goal || 4}/wk</p>
                </div>
              </div>

              <button
                onClick={() => {
                  setWorkoutActive(true);
                  setActiveTab('workout');
                }}
                className="w-full bg-[#B8FF00] hover:bg-[#a6e600] text-black font-black py-3.5 rounded-2xl text-sm flex items-center justify-center gap-2 transition"
              >
                <Dumbbell className="w-4 h-4" /> START WORKOUT (+50 XP)
              </button>
            </div>

            {/* Accountability Radar */}
            <div className="bg-[#121215] p-5 rounded-3xl border border-zinc-800 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-black text-sm uppercase tracking-wider flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#B8FF00]" /> Accountability Radar
                </h3>
                <span className="text-xs text-zinc-400">
                  {checkedInMembers.length}/{clubMembers.length} active today
                </span>
              </div>

              {/* Checked In */}
              <div>
                <p className="text-[11px] font-bold text-emerald-400 uppercase mb-2">Checked In Today ({checkedInMembers.length})</p>
                {checkedInMembers.length === 0 ? (
                  <p className="text-xs text-zinc-500">Nobody has logged a workout yet today. Be first!</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {checkedInMembers.map((m) => (
                      <span key={m.id} className="inline-flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold px-3 py-1.5 rounded-full">
                        <Check className="w-3 h-3" /> {m.display_name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Haven't Checked In -> Nudge Button */}
              <div>
                <p className="text-[11px] font-bold text-rose-400 uppercase mb-2">Pending Check-In ({slackingMembers.length})</p>
                <div className="space-y-2">
                  {slackingMembers.map((m) => (
                    <div key={m.id} className="flex items-center justify-between bg-zinc-900/90 px-3.5 py-2.5 rounded-2xl border border-zinc-800">
                      <div>
                        <p className="text-sm font-bold">{m.display_name}</p>
                        <p className="text-[11px] text-zinc-400">@{m.username} · {m.current_streak || 0}d streak</p>
                      </div>
                      {m.id !== session.user.id && (
                        <button
                          onClick={() => handleNudgeFriend(m)}
                          disabled={nudgedToday.has(m.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-black transition ${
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

            {/* Incoming Nudges */}
            {nudges.length > 0 && (
              <div className="bg-[#121215] p-4 rounded-3xl border border-zinc-800 space-y-2">
                <h3 className="text-xs font-bold uppercase text-zinc-400">Recent Nudges</h3>
                {nudges.slice(0, 3).map((n) => (
                  <div key={n.id} className="text-xs bg-zinc-900 p-3 rounded-xl border border-zinc-800 text-zinc-200">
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
            <form onSubmit={handleCreatePost} className="bg-[#121215] p-4 rounded-3xl border border-zinc-800 space-y-3">
              <textarea
                rows={2}
                placeholder="Share a gym check-in, PR flex, or post-workout update..."
                value={newPostText}
                onChange={(e) => setNewPostText(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-3 text-sm outline-none focus:border-[#B8FF00] resize-none"
              />
              {postImageFile && (
                <div className="text-xs text-[#B8FF00] flex items-center justify-between bg-zinc-900 px-3 py-2 rounded-xl">
                  <span>Attached: {postImageFile.name}</span>
                  <button type="button" onClick={() => setPostImageFile(null)} className="text-zinc-400">Remove</button>
                </div>
              )}
              <div className="flex items-center justify-between">
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => setPostImageFile(e.target.files?.[0] || null)} />
                <button type="button" onClick={() => fileInputRef.current?.click()} className="flex items-center gap-1.5 text-xs font-bold text-zinc-300 bg-zinc-900 px-3 py-2 rounded-xl border border-zinc-800">
                  <Camera className="w-4 h-4 text-[#B8FF00]" /> Add Photo
                </button>
                <button type="submit" disabled={uploadingPost} className="bg-[#B8FF00] text-black font-black text-xs px-5 py-2.5 rounded-xl">
                  {uploadingPost ? 'POSTING...' : 'POST UPDATE'}
                </button>
              </div>
            </form>

            {posts.map((post) => {
              const liked = post.post_likes?.some((l: any) => l.user_id === session.user.id);
              return (
                <div key={post.id} className="bg-[#121215] p-4 rounded-3xl border border-zinc-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-[#B8FF00]/20 text-[#B8FF00] font-black flex items-center justify-center text-xs">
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

                  {post.content && <p className="text-sm text-zinc-100 leading-relaxed">{post.content}</p>}

                  {post.image_url && (
                    <img src={post.image_url} alt="Workout" className="w-full max-h-80 object-cover rounded-2xl border border-zinc-800" />
                  )}

                  <div className="flex items-center gap-4 pt-1 border-t border-zinc-800/80">
                    <button onClick={() => handleToggleLike(post)} className={`flex items-center gap-1.5 text-xs font-bold ${liked ? 'text-[#B8FF00]' : 'text-zinc-400'}`}>
                      <Heart className={`w-4 h-4 ${liked ? 'fill-[#B8FF00]' : ''}`} /> {post.post_likes?.length || 0} Kudos
                    </button>
                    <span className="flex items-center gap-1.5 text-xs font-bold text-zinc-400">
                      <MessageSquare className="w-4 h-4" /> {post.comments?.length || 0}
                    </span>
                  </div>

                  {post.comments?.length > 0 && (
                    <div className="space-y-1.5 bg-zinc-900/70 p-2.5 rounded-xl">
                      {post.comments.map((c: any) => (
                        <p key={c.id} className="text-xs">
                          <span className="font-bold text-zinc-200">@{c.profiles?.username}: </span>
                          <span className="text-zinc-300">{c.content}</span>
                        </p>
                      ))}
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
                    <button onClick={() => handleAddComment(post.id)} className="bg-zinc-800 px-3 rounded-xl text-[#B8FF00]">
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* === TAB 3: WORKOUT TRACKER === */}
        {activeTab === 'workout' && (
          <div className="space-y-4">
            <div className="bg-[#121215] p-5 rounded-3xl border border-zinc-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-black text-lg">Workout Logger</h2>
                  <p className="text-xs text-zinc-400">
                    Session Time: {Math.floor(secondsElapsed / 60)}m {secondsElapsed % 60}s
                  </p>
                </div>
                <button
                  onClick={() => setWorkoutActive(!workoutActive)}
                  className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 ${
                    workoutActive ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-[#B8FF00] text-black'
                  }`}
                >
                  {workoutActive ? <><Square className="w-3.5 h-3.5" /> PAUSE</> : <><Play className="w-3.5 h-3.5" /> START TIMER</>}
                </button>
              </div>

              {/* Split Selector */}
              <div className="flex flex-wrap gap-1.5">
                {['Push', 'Pull', 'Legs', 'Upper', 'Lower', 'Full Body', 'Cardio', 'Custom'].map((split) => (
                  <button
                    key={split}
                    onClick={() => setWorkoutType(split)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      workoutType === split ? 'bg-[#B8FF00] text-black' : 'bg-zinc-900 text-zinc-400 border border-zinc-800'
                    }`}
                  >
                    {split}
                  </button>
                ))}
              </div>

              {/* Full-Screen Library & Form Guide Button + Quick Search */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setIsLibraryOpen(true)}
                  className="w-full flex items-center justify-between bg-[#B8FF00]/10 hover:bg-[#B8FF00]/15 border border-[#B8FF00]/40 px-4 py-3 rounded-2xl text-left transition"
                >
                  <div className="flex items-center gap-2.5">
                    <BookOpen className="w-4 h-4 text-[#B8FF00]" />
                    <div>
                      <p className="text-xs font-black text-[#B8FF00] uppercase">Browse Full Exercise Library & Form Guides</p>
                      <p className="text-[11px] text-zinc-400">Filter by muscle, read execution cues & swaps, or tap + ADD</p>
                    </div>
                  </div>
                  <span className="text-xs font-black text-[#B8FF00]">OPEN →</span>
                </button>

                <div className="relative">
                  <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    placeholder="Quick-add exercise (Bench, RDL, Incline Curl...)"
                    value={exerciseSearch}
                    onChange={(e) => setExerciseSearch(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-xs outline-none focus:border-[#B8FF00]"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {EXERCISE_LIBRARY.filter((ex) => ex.name.toLowerCase().includes(exerciseSearch.toLowerCase())).map((ex) => (
                    <button
                      key={ex.id}
                      onClick={() =>
                        setExercises([...exercises, { name: ex.name, sets: [{ weight: 20, reps: 10, done: false }] }])
                      }
                      className="text-xs bg-zinc-900 hover:border-[#B8FF00] border border-zinc-800 px-3 py-1.5 rounded-xl flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3 text-[#B8FF00]" /> {ex.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Logged Exercises & Sets (with Auto Rest Timer check-off) */}
              {exercises.map((ex, exIdx) => (
                <div key={exIdx} className="bg-zinc-900 p-3.5 rounded-2xl border border-zinc-800 space-y-2.5">
                  <div className="flex justify-between items-center">
                    <p className="text-sm font-bold text-[#B8FF00]">{ex.name}</p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => triggerRestForExercise(ex.name)}
                        className="text-[11px] font-bold bg-zinc-800 text-[#B8FF00] px-2 py-1 rounded-lg flex items-center gap-1"
                        title="Start Smart Rest Timer"
                      >
                        <Timer className="w-3 h-3" /> Rest
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...exercises];
                          const lastSet = updated[exIdx].sets[updated[exIdx].sets.length - 1] || { weight: 20, reps: 10 };
                          updated[exIdx].sets.push({ weight: lastSet.weight, reps: lastSet.reps, done: false });
                          setExercises(updated);
                        }}
                        className="text-[11px] font-bold bg-zinc-800 px-2.5 py-1 rounded-lg"
                      >
                        + Set
                      </button>
                    </div>
                  </div>
                  {ex.sets.map((s, sIdx) => (
                    <div key={sIdx} className="flex items-center gap-2 text-xs">
                      <span className="text-zinc-500 w-10">Set {sIdx + 1}</span>
                      <input
                        type="number"
                        value={s.weight}
                        onChange={(e) => {
                          const updated = [...exercises];
                          updated[exIdx].sets[sIdx].weight = Number(e.target.value);
                          setExercises(updated);
                        }}
                        className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-center"
                      />
                      <span className="text-zinc-500">kg ×</span>
                      <input
                        type="number"
                        value={s.reps}
                        onChange={(e) => {
                          const updated = [...exercises];
                          updated[exIdx].sets[sIdx].reps = Number(e.target.value);
                          setExercises(updated);
                        }}
                        className="w-14 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-center"
                      />
                      <span className="text-zinc-500 flex-1">reps</span>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...exercises];
                          const nextDone = !updated[exIdx].sets[sIdx].done;
                          updated[exIdx].sets[sIdx].done = nextDone;
                          setExercises(updated);
                          if (nextDone) {
                            triggerRestForExercise(ex.name);
                          }
                        }}
                        className={`p-1.5 rounded-lg border transition ${
                          s.done
                            ? 'bg-[#B8FF00] border-[#B8FF00] text-black'
                            : 'bg-zinc-950 border-zinc-700 text-zinc-400 hover:border-[#B8FF00]'
                        }`}
                        title="Complete Set & Start Rest Timer"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </button>
                    </div>
                  ))}
                </div>
              ))}

              <input
                type="text"
                placeholder="Session notes (optional)..."
                value={workoutNotes}
                onChange={(e) => setWorkoutNotes(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs outline-none"
              />

              <button
                onClick={handleFinishWorkout}
                disabled={savingWorkout}
                className="w-full bg-[#B8FF00] hover:bg-[#a6e600] text-black font-black py-3.5 rounded-2xl text-sm"
              >
                {savingWorkout ? 'SAVING SESSION...' : 'FINISH & POST TO CLUB (+50 XP)'}
              </button>
            </div>

            {/* Workout History */}
            <div className="bg-[#121215] p-4 rounded-3xl border border-zinc-800 space-y-2.5">
              <h3 className="text-xs font-bold uppercase text-zinc-400">Your Recent Sessions</h3>
              {workoutHistory.length === 0 ? (
                <p className="text-xs text-zinc-500">No workouts logged yet.</p>
              ) : (
                workoutHistory.map((w) => (
                  <div key={w.id} className="flex justify-between items-center bg-zinc-900 p-3 rounded-2xl border border-zinc-800">
                    <div>
                      <p className="text-sm font-bold">{w.workout_type} Workout</p>
                      <p className="text-[11px] text-zinc-400">{new Date(w.completed_at).toLocaleDateString()} · {w.duration_minutes} mins</p>
                    </div>
                    <span className="text-xs font-black text-[#B8FF00]">+50 XP</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* === TAB 4: LEADERBOARD & CHALLENGES === */}
        {activeTab === 'ranks' && (
          <div className="space-y-5">
            <div className="bg-[#121215] p-5 rounded-3xl border border-zinc-800 space-y-3">
              <h2 className="font-black text-base flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#B8FF00]" /> Club XP Leaderboard
              </h2>
              {sortedLeaderboard.map((m, idx) => (
                <div key={m.id} className={`flex items-center justify-between p-3 rounded-2xl border ${idx === 0 ? 'bg-[#B8FF00]/10 border-[#B8FF00]/40' : 'bg-zinc-900 border-zinc-800'}`}>
                  <div className="flex items-center gap-3">
                    <span className={`w-7 h-7 rounded-xl font-black text-xs flex items-center justify-center ${idx === 0 ? 'bg-[#B8FF00] text-black' : 'bg-zinc-800 text-zinc-300'}`}>
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="text-sm font-bold">{m.display_name}</p>
                      <p className="text-[11px] text-zinc-400">{m.total_workouts || 0} workouts · {m.current_streak || 0}d streak</p>
                    </div>
                  </div>
                  <span className="font-black text-sm text-[#B8FF00]">{m.xp || 0} XP</span>
                </div>
              ))}
            </div>

            <div className="bg-[#121215] p-5 rounded-3xl border border-zinc-800 space-y-3">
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
                <button type="submit" className="bg-[#B8FF00] text-black font-black px-3.5 rounded-xl text-xs">ADD</button>
              </form>

              {challenges.map((c) => (
                <div key={c.id} className="bg-zinc-900 p-3.5 rounded-2xl border border-zinc-800">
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

        {/* === TAB 5: PROFILE & SETTINGS === */}
        {activeTab === 'profile' && (
          <div className="space-y-4">
            <div className="bg-[#121215] p-5 rounded-3xl border border-zinc-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black">{profile?.display_name}</h2>
                  <p className="text-xs text-zinc-400">@{profile?.username} · Level {level}</p>
                </div>
                <button
                  onClick={() => supabase.auth.signOut()}
                  className="flex items-center gap-1.5 text-xs font-bold text-red-400 bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-xl"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign Out
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-zinc-900 p-3.5 rounded-2xl border border-zinc-800">
                  <p className="text-xs text-zinc-400">Current Streak</p>
                  <p className="text-xl font-black text-orange-400">{profile?.current_streak || 0} Days</p>
                </div>
                <div className="bg-zinc-900 p-3.5 rounded-2xl border border-zinc-800">
                  <p className="text-xs text-zinc-400">Longest Streak</p>
                  <p className="text-xl font-black">{profile?.longest_streak || 0} Days</p>
                </div>
              </div>

              <div className="bg-zinc-900 p-4 rounded-2xl border border-zinc-800 space-y-2">
                <p className="text-xs font-bold text-[#B8FF00] uppercase">Invite Friends to {activeClub.name}</p>
                <p className="text-xs text-zinc-400">Share this code with your gym friends so they can join your private club:</p>
                <div className="flex items-center justify-between bg-zinc-950 px-4 py-2.5 rounded-xl border border-zinc-800">
                  <span className="font-mono font-black tracking-widest text-base">{activeClub.invite_code}</span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(activeClub.invite_code);
                      showToast('Invite code copied!');
                    }}
                    className="text-xs font-bold text-[#B8FF00]"
                  >
                    COPY
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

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
          setExercises((prev) => [
            ...prev,
            { name: ex.name, sets: [{ weight: 20, reps: 10, done: false }] },
          ]);
          setActiveTab('workout');
          showToast(`Added ${ex.name} to workout!`);
        }}
      />

      {/* BOTTOM NAVIGATION BAR */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg bg-[#09090B]/95 backdrop-blur-md border-t border-zinc-900 px-2 py-2 flex justify-around z-40">
        {[
          { id: 'home', label: 'Home', icon: Flame },
          { id: 'feed', label: 'Feed', icon: Users },
          { id: 'workout', label: 'Workout', icon: Dumbbell },
          { id: 'ranks', label: 'Ranks', icon: Trophy },
          { id: 'profile', label: 'Profile', icon: User },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-2xl transition ${
                active ? 'text-[#B8FF00]' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-bold">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}