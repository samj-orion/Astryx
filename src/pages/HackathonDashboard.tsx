import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Trophy, 
  LogOut, 
  ChevronRight, 
  Save, 
  ExternalLink, 
  ShieldCheck, 
  Code2, 
  FileText,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Bell,
  Users
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { secureStorage } from '@/utils/storage';

import { useSecuritySession } from '@/hooks/useSecuritySession';

const HackathonDashboard = () => {
  const navigate = useNavigate();
  useSecuritySession(false, 'hackathon_team', '/hackathon-login', 'hackathon_registrations');
  const [team, setTeam] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showToast, setShowToast] = useState(false);
  
  const [problemStatement, setProblemStatement] = useState('');
  const [projectLink, setProjectLink] = useState('');

  useEffect(() => {
    const parsed = secureStorage.getItem('hackathon_team');
    if (!parsed) {
      navigate('/hackathon-login');
      return;
    }
    setTeam(parsed);
    fetchFreshData(parsed.registration_id);

    // ⚡ REAL-TIME: Listen for updates (Score, Rank, Notifications)
    const channel = supabase
      .channel(`team-${parsed.registration_id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'hackathon_registrations',
          filter: `registration_id=eq.${parsed.registration_id}`
        },
        (payload) => {
          fetchFreshData(parsed.registration_id);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [navigate]);

  const fetchFreshData = async (id: string) => {
    try {
      const { data, error } = await supabase
        .from('hackathon_registrations')
        .select('*')
        .eq('registration_id', id)
        .single();

      if (error) throw error;
      if (data) {
        setTeam(data);
        const sanitizedTeam = {
          registration_id: data.registration_id,
          team_name: data.team_name,
          team_size: data.team_size,
          id: data.id,
          status: data.status,
          l_name: data.l_name
        };
        secureStorage.setItem('hackathon_team', sanitizedTeam);
        setProblemStatement(data.problem_statement || '');
        setProjectLink(data.project_link || '');
      }
    } catch (e) {
      console.error('Data fetch error', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      // 🛡️ SECURITY: Always pull ID from encrypted vault, never trust local state for updates
      const vaultData = secureStorage.getItem('hackathon_team');
      if (!vaultData || !vaultData.registration_id) throw new Error("Security verification failed");

      const { error } = await supabase
        .from('hackathon_registrations')
        .update({
          problem_statement: problemStatement,
          project_link: projectLink
        })
        .eq('registration_id', vaultData.registration_id);

      if (error) throw error;
      
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
      fetchFreshData(team.registration_id);
    } catch (err: any) {
      alert('Error saving: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const logout = () => {
    secureStorage.removeItem('hackathon_team');
    navigate('/hackathon-login');
  };

  if (!team) return null;

  return (
    <div className="min-h-screen bg-background text-foreground font-display pb-20">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="text-xl font-mono font-bold tracking-widest text-primary">ASTRYX</Link>
          <button 
            onClick={logout}
            className="flex items-center gap-2 px-4 py-1.5 rounded-lg border border-border text-xs font-bold text-muted-foreground hover:text-destructive hover:border-destructive transition-all font-mono"
          >
            LOGOUT <LogOut size={14} />
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 pt-28">
        
        {/* Status Alert Banner */}
        <AnimatePresence>
          {(team.notification || team.status === 'pending' || team.status === 'confirmed' || team.status === 'verified' || team.status === 'present') && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mb-10 p-5 rounded-2xl border flex items-start gap-4 ${
                team.status === 'pending'
                  ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-500'
                  : team.status === 'present' 
                  ? 'bg-green-500/10 border-green-500/20 text-green-500' 
                  : 'bg-primary/10 border-primary/20 text-primary'
              }`}
            >
              <Bell className="shrink-0 mt-1" size={20} />
              <div className="flex-1">
                <strong className="text-sm font-bold uppercase tracking-wider block mb-1">
                  {team.status === 'pending' ? 'Verification Pending' :
                   team.status === 'present' ? 'Attendance: Present' : 
                   team.status === 'confirmed' || team.status === 'verified' ? 'Status: Confirmed Team' : 
                   'Admin Notification'}
                </strong>
                <p className="text-sm opacity-90">
                  {team.status === 'pending' ? "We are currently verifying your payment reference. You will receive access to all tournament features once confirmed." :
                   team.status === 'present' ? "Your team's attendance has been marked successfully. You're ready to hack!" :
                   team.notification || "Congratulations! Your team slot has been officially verified and confirmed for the tournament."}
                </p>
              </div>
              {team.status === 'pending' && (
                <div className="hidden md:block px-4 py-2 bg-yellow-500/10 border border-yellow-500/20 rounded-xl text-[10px] font-mono font-bold uppercase">
                  Awaiting Admin
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Header Grid */}
        <div className="grid lg:grid-cols-3 gap-6 mb-10">
          <div className="lg:col-span-2 p-8 md:p-12 rounded-[2.5rem] bg-card border border-primary/20 shadow-2xl relative overflow-hidden flex flex-col justify-center">
            <div className="absolute top-0 right-0 p-8 opacity-5">
              <Trophy size={140} className="text-primary rotate-12" />
            </div>
            <div className="relative z-10 space-y-4">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary font-mono text-[10px] font-bold tracking-[0.2em] uppercase">
                {team.status} Team
              </div>
              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
                {team.team_name}
              </h1>
              <div className="flex items-center gap-4 text-sm font-mono text-muted-foreground">
                <span className="flex items-center gap-2"><Code2 size={16} /> ID: {team.registration_id}</span>
                <span className="flex items-center gap-2"><CheckCircle2 size={16} /> Verified Slot</span>
              </div>
            </div>
          </div>

          <div className="grid grid-rows-2 gap-4">
            <div className="p-8 rounded-[2rem] bg-card border border-border flex flex-col justify-center items-center text-center group hover:border-primary/40 transition-all">
              <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground mb-2">Current Score</div>
              <div className="text-5xl font-mono font-bold text-primary group-hover:scale-110 transition-transform">
                {team.score || '—'}
              </div>
            </div>
            <div className="p-8 rounded-[2rem] bg-card border border-border flex flex-col justify-center items-center text-center group hover:border-accent/40 transition-all">
              <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground mb-2">Global Rank</div>
              <div className="text-5xl font-mono font-bold text-accent group-hover:scale-110 transition-transform">
                {team.rank_number ? `#${team.rank_number}` : '—'}
              </div>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-10">
          {/* Submission Form */}
          <div className="lg:col-span-2">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card border border-border rounded-[2.5rem] p-8 md:p-12 shadow-xl"
            >
              <h2 className="text-xl font-mono font-bold uppercase tracking-tight text-primary mb-8 flex items-center gap-3">
                <FileText size={20} /> // Project Submission
              </h2>
              <p className="text-sm text-muted-foreground mb-10 leading-relaxed max-w-2xl">
                Update your problem statement and final project link (GitHub/Drive/Video). You can update these details as many times as you need until the final submission deadline.
              </p>

              <form onSubmit={handleSave} className="space-y-8">
                <div className="space-y-3">
                  <label className="text-xs font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">Problem Statement</label>
                  <textarea 
                    placeholder="Describe the problem you are solving and your technical approach…"
                    required
                    rows={6}
                    className="w-full bg-secondary border border-border rounded-2xl px-6 py-4 outline-none focus:border-primary transition-all text-sm leading-relaxed"
                    value={problemStatement}
                    onChange={e => setProblemStatement(e.target.value)}
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">Project Link (GitHub / Drive)</label>
                  <div className="relative group">
                    <ExternalLink className="absolute left-6 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={18} />
                    <input 
                      type="url" 
                      placeholder="https://github.com/your-team/repo"
                      className="w-full bg-secondary border border-border rounded-2xl pl-16 pr-6 py-4 outline-none focus:border-primary transition-all text-sm font-mono"
                      value={projectLink}
                      onChange={e => setProjectLink(e.target.value)}
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={isSaving}
                  className="px-10 py-4 bg-primary text-primary-foreground font-bold rounded-2xl shadow-xl hover:-translate-y-1 active:translate-y-0 transition-all flex items-center gap-3 disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                  {isSaving ? 'SAVING...' : 'SAVE SUBMISSION'}
                </button>
              </form>
            </motion.div>
          </div>

          {/* Side Info */}
          <div className="space-y-8">
            <div className="bg-card border border-border p-8 rounded-[2rem] shadow-lg">
              <h3 className="text-sm font-mono font-bold uppercase tracking-widest text-primary mb-6 flex items-center gap-2">
                <Users size={16} /> Team Attendance
              </h3>
              <div className="space-y-3">
                <div className={`p-4 rounded-xl border flex items-center justify-between transition-all ${team.l_present ? 'bg-primary/5 border-primary/20' : 'bg-secondary border-border'}`}>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-mono text-muted-foreground uppercase">Leader</span>
                    <span className="font-bold text-sm">{team.l_name}</span>
                  </div>
                  <span className={`text-[10px] font-mono font-bold uppercase ${team.l_present ? 'text-primary' : 'text-muted-foreground'}`}>
                    {team.l_present ? '✔ Present' : 'Absent'}
                  </span>
                </div>
                
                {[
                  { name: team.m2_name, present: team.m2_present },
                  { name: team.m3_name, present: team.m3_present },
                  { name: team.m4_name, present: team.m4_present }
                ].filter(m => m.name).map((m, i) => (
                  <div key={i} className={`p-4 rounded-xl border flex items-center justify-between transition-all ${m.present ? 'bg-primary/5 border-primary/20' : 'bg-secondary border-border'}`}>
                    <div className="flex flex-col">
                      <span className="text-[10px] font-mono text-muted-foreground uppercase">Member {i + 2}</span>
                      <span className="font-bold text-sm">{m.name}</span>
                    </div>
                    <span className={`text-[10px] font-mono font-bold uppercase ${m.present ? 'text-primary' : 'text-muted-foreground'}`}>
                      {m.present ? '✔ Present' : 'Absent'}
                    </span>
                  </div>
                ))}

                <div className="pt-4 grid grid-cols-2 gap-3">
                  <div className="p-4 rounded-xl bg-secondary border border-border text-center">
                    <div className="text-[10px] font-mono text-muted-foreground uppercase mb-1">Team Size</div>
                    <div className="font-bold">{team.team_size}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-secondary border border-border text-center">
                    <div className="text-[10px] font-mono text-muted-foreground uppercase mb-1">Team Status</div>
                    <div className={`font-bold text-[10px] uppercase tracking-tighter ${team.status === 'present' ? 'text-green-500' : 'text-primary'}`}>{team.status}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-8 rounded-[2rem] border-2 border-dashed border-border bg-primary/5 flex flex-col items-center text-center gap-4 group hover:border-primary/40 transition-all">
              <ShieldCheck size={40} className="text-primary group-hover:scale-110 transition-transform" />
              <div>
                <h4 className="font-bold text-sm">Official Entry</h4>
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest mt-1">Verified Hackathon Participant</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Success Toast */}
      <AnimatePresence>
        {showToast && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="fixed bottom-10 right-10 z-[100] px-6 py-4 bg-primary text-primary-foreground font-bold rounded-2xl shadow-2xl flex items-center gap-3 border border-white/20"
          >
            <CheckCircle2 size={20} />
            Submission Saved Successfully!
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default HackathonDashboard;
