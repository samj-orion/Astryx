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

  useEffect(() => {
    const parsed = secureStorage.getItem('hackathon_team') as any;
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      // 🛡️ SECURITY: Always pull ID from encrypted vault, never trust local state for updates
      const vaultData = secureStorage.getItem('hackathon_team') as any;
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
    <div className="min-h-screen bg-background text-foreground font-body selection:bg-primary/30 relative overflow-x-hidden">
      {/* ── BACKGROUND VISUALS ── */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 grid-bg-premium opacity-20"></div>
        <div className="absolute top-[-300px] left-[-300px] w-[800px] h-[800px] bg-primary/5 rounded-full blur-[150px] animate-pulse-glow"></div>
        <div className="absolute bottom-[-300px] right-[-300px] w-[800px] h-[800px] bg-accent/5 rounded-full blur-[150px] animate-float"></div>
      </div>

      <nav className="fixed top-0 left-0 right-0 z-[100] border-b border-white/5 bg-background/60 backdrop-blur-2xl">
        <div className="max-w-[1600px] mx-auto px-6 md:px-10 h-20 md:h-24 flex items-center justify-between">
          <Link to="/" className="text-2xl md:text-3xl font-mono font-black tracking-tighter text-white">
            ASTRYX<span className="text-primary">.</span>
          </Link>
          <div className="flex items-center gap-4 md:gap-8">
            <div className="hidden md:flex items-center gap-4 px-6 py-2 rounded-2xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-[0.3em] text-white/60">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
              {team.team_name}
            </div>
            <button 
              onClick={logout}
              className="px-4 md:px-6 py-2 rounded-xl border border-white/5 text-[10px] md:text-[11px] font-black uppercase tracking-widest text-white/30 hover:text-destructive hover:bg-destructive/10 transition-all"
            >
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      <main className="relative z-10 max-w-[1600px] mx-auto px-6 md:px-10 pt-28 md:pt-36 pb-24">
        
        {/* Status Alert Banner */}
        <AnimatePresence>
          {(team.notification || team.status === 'pending' || team.status === 'confirmed' || team.status === 'verified' || team.status === 'present') && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mb-12 md:mb-16 p-6 md:p-8 rounded-3xl md:rounded-[2.5rem] border backdrop-blur-3xl flex items-start gap-4 md:gap-6 relative overflow-hidden ${
                team.status === 'pending'
                  ? 'bg-yellow-500/5 border-yellow-500/20 text-yellow-500/80'
                  : team.status === 'present' 
                  ? 'bg-green-500/5 border-green-500/20 text-green-500/80' 
                  : 'bg-primary/5 border-primary/20 text-primary'
              }`}
            >
              <div className="absolute top-0 left-0 w-1 h-full bg-current opacity-50"></div>
              <Bell className="shrink-0 mt-1 w-5 h-5 md:w-6 md:h-6" size={24} />
              <div className="flex-1">
                <strong className="text-[9px] md:text-xs font-black uppercase tracking-[0.3em] block mb-2 md:mb-3 opacity-100">
                  {team.status === 'pending' ? 'Verification In Progress' :
                   team.status === 'present' ? 'Deployment: Active' : 
                   team.status === 'confirmed' || team.status === 'verified' ? 'Status: Nexus Verified' : 
                   'System Transmission'}
                </strong>
                <p className="text-base md:text-lg font-medium leading-relaxed max-w-4xl">
                  {team.status === 'pending' ? "We are currently verifying your payment reference. Features will unlock upon authorization." :
                   team.status === 'present' ? "Your team's attendance has been synchronized. Systems ready." :
                   team.notification || "Congratulations! Your team slot has been officially verified."}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Header Grid */}
        <div className="grid lg:grid-cols-3 gap-8 mb-16">
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-2 glass-panel p-8 md:p-16 rounded-3xl md:rounded-[4rem] relative overflow-hidden flex flex-col justify-center group"
          >
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent"></div>
            <div className="absolute -top-24 -right-24 p-8 opacity-[0.03] group-hover:opacity-[0.07] transition-opacity duration-1000">
              <Trophy size={400} className="text-primary rotate-12" />
            </div>
            <div className="relative z-10 space-y-4 md:space-y-6">
              <div className="inline-flex items-center gap-3 px-4 md:px-5 py-2 rounded-full border border-primary/30 bg-primary/5 font-black text-[8px] md:text-[9px] uppercase tracking-[0.3em] text-primary">
                <ShieldCheck size={12} className="md:w-[14px] md:h-[14px] fill-primary" /> {team.status} Unit
              </div>
              <h1 className="text-3xl md:text-7xl font-black tracking-tighter text-white leading-tight md:leading-none">
                {team.team_name}
              </h1>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8 text-[9px] md:text-[11px] font-black uppercase tracking-[0.2em] md:tracking-[0.3em] text-white/30">
                <span className="flex items-center gap-3"><Code2 size={16} className="text-primary md:w-[18px] md:h-[18px]" /> UUID: {team.registration_id}</span>
                <span className="flex items-center gap-3"><CheckCircle2 size={16} className="text-primary md:w-[18px] md:h-[18px]" /> Verified Operative</span>
              </div>
            </div>
          </motion.div>

          <div className="grid grid-cols-2 lg:grid-cols-1 lg:grid-rows-2 gap-4 md:gap-8">
            <motion.div 
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="glass-card p-6 md:p-10 rounded-2xl md:rounded-[3rem] flex flex-col justify-center items-center text-center group hover:border-primary/40 transition-all bg-white/[0.02]"
            >
              <div className="text-[8px] md:text-[10px] font-black uppercase tracking-[0.3em] md:tracking-[0.4em] text-white/20 mb-2 md:mb-4">Command Score</div>
              <div className="text-3xl md:text-6xl font-black tracking-tighter text-primary group-hover:scale-110 transition-transform duration-500">
                {team.score || '000'}
              </div>
            </motion.div>
            <motion.div 
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="glass-card p-6 md:p-10 rounded-2xl md:rounded-[3rem] flex flex-col justify-center items-center text-center group hover:border-accent/40 transition-all bg-white/[0.02]"
            >
              <div className="text-[8px] md:text-[10px] font-black uppercase tracking-[0.3em] md:tracking-[0.4em] text-white/20 mb-2 md:mb-4">Global Rank</div>
              <div className="text-3xl md:text-6xl font-black tracking-tighter text-accent group-hover:scale-110 transition-transform duration-500">
                {team.rank_number ? `#${team.rank_number}` : '---'}
              </div>
            </motion.div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-16">
          {/* Submission Form */}
          <div className="lg:col-span-2">
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-panel rounded-3xl md:rounded-[4rem] p-8 md:p-20 relative overflow-hidden group"
            >
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent"></div>
              <h2 className="text-2xl md:text-3xl font-black tracking-tighter text-white mb-8 md:mb-10 flex items-center gap-4 md:gap-6">
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-primary/10 flex items-center justify-center">
                  <FileText size={20} className="text-primary md:w-6 md:h-6" />
                </div>
                Project Intelligence
              </h2>
              <p className="text-base md:text-lg text-white/30 mb-8 md:mb-12 leading-relaxed max-w-2xl font-medium">
                Update your technical problem statement and deployment uplink.
              </p>

              <form onSubmit={handleSave} className="space-y-12">
                <div className="space-y-4">
                  <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-2">Problem Statement & Methodology</label>
                  <textarea 
                    placeholder="Describe the technical problem and your architectural solution…"
                    required
                    rows={8}
                    className="w-full bg-white/[0.03] border border-white/10 rounded-[2rem] px-8 py-6 outline-none focus:border-primary/50 focus:bg-white/[0.06] transition-all text-base leading-relaxed text-white placeholder:text-white/10 custom-scrollbar"
                    value={problemStatement}
                    onChange={e => setProblemStatement(e.target.value)}
                  />
                </div>

                <div className="space-y-4">
                  <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-2">Deployment Uplink (GitHub / Project URL)</label>
                  <div className="relative group/input">
                    <div className="absolute left-8 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/20 group-focus-within/input:text-primary transition-colors">
                      <ExternalLink size={20} />
                    </div>
                    <input 
                      type="url" 
                      placeholder="https://github.com/nexus-protocol/intelligence"
                      className="w-full bg-white/[0.03] border border-white/10 rounded-[1.5rem] pl-24 pr-8 py-6 outline-none focus:border-primary/50 focus:bg-white/[0.06] transition-all text-sm font-mono text-white placeholder:text-white/10"
                      value={projectLink}
                      onChange={e => setProjectLink(e.target.value)}
                    />
                  </div>
                </div>

                <div className="pt-6">
                  <button 
                    type="submit" 
                    disabled={isSaving}
                    className="group relative h-20 px-12 bg-white text-background font-black rounded-3xl shadow-[0_20px_50px_rgba(255,255,255,0.1)] hover:bg-primary hover:text-white hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-4 disabled:opacity-20 overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-primary translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
                    <div className="relative z-10 flex items-center gap-4 uppercase tracking-[0.2em] text-[11px]">
                      {isSaving ? <Loader2 className="animate-spin" size={24} /> : <Save size={24} />}
                      {isSaving ? 'Synchronizing...' : 'Sync Intelligence'}
                    </div>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>

          {/* Side Info */}
          <div className="space-y-12">
            <section className="glass-panel p-12 rounded-[3.5rem] relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent"></div>
              <h3 className="text-[11px] font-black uppercase tracking-[0.5em] text-primary mb-12 flex items-center gap-4">
                <div className="w-8 h-[1px] bg-primary/30"></div>
                Unit Manifest
              </h3>
              <div className="space-y-4">
                <div className={`p-6 rounded-[1.5rem] border transition-all relative overflow-hidden group ${team.l_present ? 'bg-primary/5 border-primary/20' : 'bg-white/[0.02] border-white/5'}`}>
                   {team.l_present && <div className="absolute top-0 left-0 w-1 h-full bg-primary"></div>}
                   <div className="flex items-center justify-between relative z-10">
                    <div className="flex flex-col">
                      <span className="text-[9px] font-black text-white/20 uppercase tracking-[0.3em] mb-1">Squad Leader</span>
                      <span className="font-black text-white text-lg tracking-tight uppercase">{team.l_name}</span>
                    </div>
                    <div className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${team.l_present ? 'bg-primary/10 border-primary/20 text-primary' : 'bg-white/5 border-white/10 text-white/20'}`}>
                      {team.l_present ? 'ACTIVE' : 'OFFLINE'}
                    </div>
                  </div>
                </div>
                
                {[
                  { name: team.m2_name, present: team.m2_present },
                  { name: team.m3_name, present: team.m3_present },
                  { name: team.m4_name, present: team.m4_present }
                ].filter(m => m.name).map((m, i) => (
                  <div key={i} className={`p-6 rounded-[1.5rem] border transition-all relative overflow-hidden group ${m.present ? 'bg-primary/5 border-primary/20' : 'bg-white/[0.02] border-white/5'}`}>
                    {m.present && <div className="absolute top-0 left-0 w-1 h-full bg-primary"></div>}
                    <div className="flex items-center justify-between relative z-10">
                      <div className="flex flex-col">
                        <span className="text-[9px] font-black text-white/20 uppercase tracking-[0.3em] mb-1">Operative {i + 2}</span>
                        <span className="font-black text-white text-lg tracking-tight uppercase">{m.name}</span>
                      </div>
                      <div className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${m.present ? 'bg-primary/10 border-primary/20 text-primary' : 'bg-white/5 border-white/10 text-white/20'}`}>
                        {m.present ? 'ACTIVE' : 'OFFLINE'}
                      </div>
                    </div>
                  </div>
                ))}

                <div className="pt-8 grid grid-cols-2 gap-6">
                  <div className="p-8 rounded-[2rem] bg-white/[0.02] border border-white/5 text-center group hover:border-primary/20 transition-all">
                    <div className="text-[9px] font-black text-white/20 uppercase tracking-[0.4em] mb-3">Unit Size</div>
                    <div className="font-black text-3xl text-white tracking-tighter">{team.team_size}</div>
                  </div>
                  <div className="p-8 rounded-[2rem] bg-white/[0.02] border border-white/5 text-center group hover:border-primary/20 transition-all">
                    <div className="text-[9px] font-black text-white/20 uppercase tracking-[0.4em] mb-3">Operational</div>
                    <div className={`font-black text-[10px] uppercase tracking-widest ${team.status === 'present' ? 'text-green-500' : 'text-primary'}`}>{team.status}</div>
                  </div>
                </div>
              </div>
            </section>

            <div className="p-10 rounded-[3.5rem] border-2 border-dashed border-white/10 bg-primary/5 flex flex-col items-center text-center gap-6 group hover:border-primary/40 transition-all relative overflow-hidden">
              <div className="absolute inset-0 bg-primary/5 translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
              <ShieldCheck size={64} className="text-primary group-hover:scale-110 transition-transform relative z-10" />
              <div className="relative z-10">
                <h4 className="font-black text-white uppercase tracking-widest">Nexus Authorized</h4>
                <p className="text-[10px] text-white/20 uppercase font-bold tracking-[0.3em] mt-3">Verified Tournament Participation</p>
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
            className="fixed bottom-12 right-12 z-[200] px-10 py-6 bg-white text-background font-black rounded-3xl shadow-[0_50px_100px_rgba(0,0,0,0.5)] flex items-center gap-6 border border-white/20 uppercase tracking-[0.2em] text-[11px]"
          >
            <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center text-white">
              <CheckCircle2 size={18} />
            </div>
            Intelligence Synchronized
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default HackathonDashboard;
