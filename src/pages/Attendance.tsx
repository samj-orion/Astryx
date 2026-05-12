import React, { useState, useEffect } from 'react';
import {
  ClipboardCheck,
  ArrowLeft,
  Search,
  Download,
  Users,
  CheckCircle,
  XCircle,
  ChevronDown,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { secureStorage } from '@/utils/storage';

interface Member {
  no: number;
  name: string;
  present: boolean;
}

interface Team {
  id: string;
  registration_id: string;
  team_name: string;
  members: Member[];
  all_present: boolean;
}

import { useSecuritySession } from '@/hooks/useSecuritySession';

const Attendance = () => {
  const navigate = useNavigate();
  useSecuritySession(false, 'club_member', '/member-login', 'club_members');
  const [member, setMember] = useState<any>(null);
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [filteredTeams, setFilteredTeams] = useState<Team[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'present' | 'absent'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({
    totalTeams: 0,
    totalMembers: 0,
    presentCount: 0,
    fullTeamsPresent: 0
  });
  const [openTeamId, setOpenTeamId] = useState<string | null>(null);

  useEffect(() => {
    const parsedMember = secureStorage.getItem('club_member');
    if (!parsedMember) {
      navigate('/member-login');
      return;
    }
    setMember(parsedMember);
    checkPermission((parsedMember as any).member_id);
  }, [navigate]);

  const checkPermission = async (memberId: string) => {
    try {
      const { data, error } = await supabase
        .from('club_members')
        .select('can_take_attendance')
        .eq('member_id', memberId)
        .single();

      if (error || !data || !data.can_take_attendance) {
        setHasAccess(false);
        setIsLoading(false);
        return;
      }

      setHasAccess(true);
      fetchData(memberId);
    } catch (e) {
      setHasAccess(false);
      setIsLoading(false);
    }
  };

  const fetchData = async (memberId: string, silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      // 🛡️ SECURITY: Mask sensitive data (fetch only what's needed for attendance)
      const { data: teamsData, error: teamsError } = await supabase
        .from('hackathon_registrations')
        .select('id, registration_id, team_name, l_name, l_present, m2_name, m2_present, m3_name, m3_present, m4_name, m4_present, status, score, rank_number');

      if (teamsError) throw teamsError;

      const formattedTeams: Team[] = (teamsData || []).map(t => {
        const teamMembers: Member[] = [
          { no: 1, name: t.l_name, present: !!t.l_present }
        ];
        if (t.m2_name) teamMembers.push({ no: 2, name: t.m2_name, present: !!t.m2_present });
        if (t.m3_name) teamMembers.push({ no: 3, name: t.m3_name, present: !!t.m3_present });
        if (t.m4_name) teamMembers.push({ no: 4, name: t.m4_name, present: !!t.m4_present });

        const allPresent = teamMembers.length > 0 && teamMembers.every(m => m.present);
        return {
          id: t.id,
          registration_id: t.registration_id || '',
          team_name: t.team_name,
          members: teamMembers,
          all_present: allPresent
        };
      });

      setTeams(formattedTeams);
      setFilteredTeams(formattedTeams);

      const totalMembersCount = formattedTeams.reduce((acc, team) => acc + team.members.length, 0);
      const presentMembersCount = formattedTeams.reduce((acc, team) => {
        const pCount = team.members.filter(m => m.present).length;
        return acc + pCount;
      }, 0);

      const fullTeamsPresentCount = formattedTeams.filter(t =>
        t.members.length > 0 && t.members.every(m => m.present)
      ).length;

      setStats({
        totalTeams: formattedTeams.length,
        totalMembers: totalMembersCount,
        presentCount: presentMembersCount,
        fullTeamsPresent: fullTeamsPresentCount
      });

    } catch (e) {
      // Silent error for data fetch
    } finally {
      if (!silent) setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!hasAccess || !member) return;

    // ⚡ REAL-TIME: Listen for attendance changes across the club
    const channel = supabase
      .channel('attendance-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hackathon_registrations' },
        () => {
          fetchData(member.member_id, true); // Silent refresh
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [hasAccess, member]);

  useEffect(() => {
    let result = teams.filter(t =>
      t.team_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.registration_id.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (activeFilter === 'present') {
      result = result.filter(t => t.all_present);
    } else if (activeFilter === 'absent') {
      result = result.filter(t => !t.all_present);
    }

    setFilteredTeams(result);
  }, [searchQuery, activeFilter, teams]);

  const toggleMemberStatus = async (dbId: string, memberNo: number, currentStatus: boolean) => {
    const colName = memberNo === 1 ? 'l_present' : `m${memberNo}_present`;
    try {
      // 1. Update the individual member
      const { error } = await supabase
        .from('hackathon_registrations')
        .update({ [colName]: !currentStatus })
        .eq('id', dbId);

      if (error) throw error;

      // 2. Check if entire team is now present to update main status
      const team = teams.find(t => t.id === dbId);
      if (team) {
        const updatedMembers = team.members.map(m =>
          m.no === memberNo ? { ...m, present: !currentStatus } : m
        );
        const allNowPresent = updatedMembers.every(m => m.present);

        await supabase
          .from('hackathon_registrations')
          .update({ status: allNowPresent ? 'present' : 'pending' })
          .eq('id', dbId);
      }

      fetchData(member.member_id, true);
    } catch (e: any) {
      console.error('System Integrity Violation:', e.message);
    }
  };

  const updateStatus = async (dbId: string, status: 'present' | 'absent' | 'pending') => {
    try {
      const updates: Record<string, any> = { status };
      if (status === 'present') {
        updates.l_present = true;
        updates.m2_present = true;
        updates.m3_present = true;
        updates.m4_present = true;
      } else if (status === 'pending') {
        updates.l_present = false;
        updates.m2_present = false;
        updates.m3_present = false;
        updates.m4_present = false;
      }

      const { error } = await supabase
        .from('hackathon_attendance' as any)
        .upsert({
          event_id: 'ignite-2026', // Placeholder or dynamic
          ...updates
        } as any);
      
      if (error) throw error;
      fetchData(member.member_id, true);
    } catch (e: any) {
      console.error('System Integrity Violation:', e.message);
    }
  };

  const markAllPresent = async (team: Team) => {
    updateStatus(team.registration_id, 'present');
  };

  const updateScore = async (regId: string, score: number) => {
    // 🛡️ SECURITY: Restricted Action. Blocked for non-admin context.
    alert("❌ Security Alert: Unauthorized action. Scoring is restricted to Administrators.");
    return;
  };

  const exportCSV = () => {
    let csv = 'Registration ID,Team Name,Member No,Member Name,Status\n';
    teams.forEach(t => {
      t.members.forEach(m => {
        csv += `"${t.registration_id}","${t.team_name}",${m.no},"${m.name}","${m.present ? 'Present' : 'Absent'}"\n`;
      });
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'astryx_hackathon_attendance.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (hasAccess === false) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6 selection:bg-primary/30">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full text-center space-y-6 bg-white/[0.02] border border-white/10 p-12 rounded-[3rem] backdrop-blur-2xl"
        >
          <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mx-auto text-destructive border border-destructive/20">
            <AlertCircle size={40} />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-black tracking-tighter uppercase">Access Restricted</h1>
            <p className="text-white/40 text-[11px] font-bold uppercase tracking-widest">
              You lack the clearance for this operational sector.
            </p>
          </div>
          <Link
            to="/member-dashboard"
            className="inline-flex items-center gap-2 px-8 py-4 bg-white/5 border border-white/10 text-white font-black text-[10px] uppercase tracking-widest rounded-xl hover:bg-white hover:text-background transition-all"
          >
            <ArrowLeft size={16} /> Return
          </Link>
        </motion.div>
      </div>
    );
  }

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
          <Link to="/member-dashboard" className="flex items-center gap-3 md:gap-4 px-3 md:px-6 py-2 rounded-xl border border-white/5 text-[10px] md:text-[11px] font-black uppercase tracking-widest text-white/40 hover:text-primary hover:bg-primary/5 transition-all">
            <ArrowLeft size={16} className="md:w-4 md:h-4" /> <span className="hidden xs:inline">Exit</span><span className="xs:hidden">EXIT</span>
          </Link>
        </div>
      </nav>

      <main className="relative z-10 max-w-[1600px] mx-auto px-6 md:px-10 pt-28 md:pt-36 pb-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 md:gap-12 mb-16 md:mb-20">
          <div className="space-y-4 md:space-y-6">
            <div className="inline-flex items-center gap-3 px-4 md:px-5 py-2 rounded-full border border-primary/30 bg-primary/5 font-black text-[8px] md:text-[9px] uppercase tracking-[0.3em] text-primary">
              <ClipboardCheck size={12} className="md:w-[14px] md:h-[14px] fill-primary" /> Personnel Synchronization
            </div>
            <h1 className="text-4xl md:text-7xl font-black tracking-tighter text-white leading-tight md:leading-none">
              Tactical <span className="gradient-text-premium">Presence</span> Grid
            </h1>
            <p className="text-lg md:text-xl text-white/30 font-light max-w-xl leading-relaxed">Authorized monitor for real-time deployment status across all operational units.</p>
          </div>
          <button
            onClick={exportCSV}
            className="group relative h-14 md:h-16 px-6 md:px-10 bg-white/5 border border-white/10 text-white font-black rounded-2xl overflow-hidden hover:bg-white hover:text-background hover:scale-[1.02] transition-all flex items-center justify-center gap-3 md:gap-4 uppercase tracking-[0.2em] text-[9px] md:text-[10px]"
          >
            <Download size={16} className="md:w-[18px] md:h-[18px]" /> Download Manifest
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8 mb-16 md:mb-20">
          {[
            { label: 'Registered Units', value: stats.totalTeams, icon: <Users size={24} />, color: 'primary' },
            { label: 'Active Operatives', value: stats.totalMembers, icon: <Users size={24} />, color: 'white/40' },
            { label: 'Synchronized', value: stats.presentCount, icon: <CheckCircle size={24} />, color: 'primary' },
            { label: 'Full Readiness', value: stats.fullTeamsPresent, icon: <ClipboardCheck size={24} />, color: 'accent' },
          ].map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="glass-card p-6 md:p-10 rounded-2xl md:rounded-[3rem] border-white/5 bg-white/[0.02] flex flex-col gap-4 md:gap-6 group hover:border-primary/20 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[8px] md:text-[10px] font-black uppercase tracking-[0.3em] md:tracking-[0.4em] text-white/20">{stat.label}</span>
                <div className={`text-${stat.color === 'primary' ? 'primary' : stat.color === 'accent' ? 'accent' : 'white/10'}`}>
                  {React.cloneElement(stat.icon as React.ReactElement, { size: 20 })}
                </div>
              </div>
              <div className="text-3xl md:text-4xl font-black tracking-tighter text-white">{isLoading ? '---' : stat.value}</div>
            </motion.div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex flex-col lg:flex-row gap-6 md:gap-8 mb-12">
          <div className="relative flex-1 group">
            <Search className="absolute left-6 md:left-8 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-primary transition-colors" size={18} />
            <input
              type="text"
              placeholder="SEARCH BY UNIT ID OR DESIGNATION..."
              className="w-full bg-white/5 border border-white/10 rounded-xl md:rounded-[2rem] pl-16 md:pl-20 pr-6 md:pr-8 py-5 md:py-6 outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all text-[10px] md:text-[11px] font-black uppercase tracking-widest text-white placeholder:text-white/10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex gap-2 p-1.5 bg-white/5 border border-white/10 rounded-xl md:rounded-[2rem] backdrop-blur-xl overflow-x-auto no-scrollbar">
            {(['all', 'present', 'absent'] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`px-6 md:px-10 py-3 md:py-4 rounded-lg md:rounded-[1.5rem] text-[9px] md:text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${activeFilter === filter ? 'bg-primary text-background shadow-lg' : 'text-white/30 hover:text-white hover:bg-white/5'}`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {/* Teams List */}
        <div className="space-y-6">
          {isLoading ? (
            <div className="py-40 flex flex-col items-center justify-center gap-8">
              <div className="relative">
                <div className="w-20 h-20 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                <Loader2 className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-primary animate-pulse" size={32} />
              </div>
              <p className="font-black text-[11px] uppercase tracking-[0.5em] text-primary/50">Synchronizing Unit Archives</p>
            </div>
          ) : filteredTeams.length === 0 ? (
            <div className="py-40 text-center border-2 border-dashed border-white/10 rounded-[4rem] group hover:border-primary/20 transition-all">
              <div className="text-white/10 mb-6 flex justify-center"><Search size={64} /></div>
              <p className="font-black text-[11px] uppercase tracking-[0.5em] text-white/20">Zero Units Match Criteria</p>
            </div>
          ) : (
            filteredTeams.map((team, idx) => {
              const presentCount = team.members.filter(m => m.present).length;
              const total = team.members.length;
              const isFull = presentCount === total && total > 0;
              const isOpen = openTeamId === team.registration_id;

              return (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  key={team.registration_id}
                  className={`glass-card transition-all duration-500 rounded-[3rem] overflow-hidden ${isFull ? 'border-primary/40 bg-primary/[0.02]' : 'border-white/5 bg-white/[0.01]'}`}
                >
                  <div
                    className="p-10 flex flex-wrap items-center justify-between gap-10 cursor-pointer hover:bg-white/[0.03] transition-colors group"
                    onClick={() => setOpenTeamId(isOpen ? null : team.registration_id)}
                  >
                    <div className="flex-1 min-w-[300px] flex items-center gap-8">
                      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center border transition-all ${isFull ? 'bg-primary text-background border-primary/50' : 'bg-white/5 border-white/10 text-white/20 group-hover:border-primary/30'}`}>
                        <Users size={28} />
                      </div>
                      <div>
                        <h3 className="text-2xl font-black tracking-tighter text-white uppercase">{team.team_name}</h3>
                        <p className="font-mono text-[10px] text-primary font-black uppercase tracking-widest mt-2">{team.registration_id}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-12">
                      <div className="hidden lg:block">
                        <div className="flex items-center gap-4 mb-3">
                           <span className="text-lg font-black text-white">{presentCount} <span className="text-white/20">/ {total}</span></span>
                           <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30">Operatives</span>
                        </div>
                        <div className="w-48 h-1.5 bg-white/5 rounded-full overflow-hidden border border-white/5">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${(presentCount / total) * 100}%` }}
                            className={`h-full ${isFull ? 'bg-primary shadow-[0_0_15px_rgba(195,100,50,0.5)]' : 'bg-white/20'}`}
                          />
                        </div>
                      </div>

                      <div className="flex gap-4">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!isFull) markAllPresent(team);
                            else updateStatus(team.id, 'pending');
                          }}
                          className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border ${isFull ? 'bg-primary text-background border-primary/50 shadow-lg' : 'bg-white/5 border-white/10 text-white/20 hover:border-primary hover:text-primary hover:bg-primary/5'}`}
                        >
                          {isFull ? 'SYNCED' : 'INITIALIZE SYNC'}
                        </button>
                        {isFull && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              updateStatus(team.id, 'pending');
                            }}
                            className="w-12 h-12 flex items-center justify-center rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive hover:bg-destructive hover:text-white transition-all"
                          >
                            <XCircle size={18} />
                          </button>
                        )}
                      </div>

                      <ChevronDown
                        className={`text-white/20 transition-transform duration-500 ${isOpen ? 'rotate-180' : ''}`}
                        size={24}
                      />
                    </div>
                  </div>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="border-t border-white/5 bg-background/20"
                      >
                        <div className="p-10 grid md:grid-cols-2 gap-6">
                          {team.members.map((m) => (
                            <div key={m.no} className="flex items-center justify-between p-6 rounded-[2rem] border border-white/5 bg-white/[0.01] hover:bg-white/[0.03] transition-all group/member">
                              <div className="flex items-center gap-6">
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-sm border ${m.present ? 'bg-primary/20 border-primary/40 text-primary' : 'bg-white/5 border-white/10 text-white/20'}`}>
                                  {m.no === 1 ? 'L' : m.no}
                                </div>
                                <div>
                                  <div className="text-base font-black text-white uppercase tracking-tight">{m.name}</div>
                                  <div className="text-[10px] text-white/20 font-black uppercase tracking-widest mt-1">{m.no === 1 ? 'Commanding Lead' : `Tactical Unit ${m.no}`}</div>
                                </div>
                              </div>

                              <div className="flex items-center gap-6">
                                <span className={`text-[10px] font-black uppercase tracking-widest ${m.present ? 'text-primary' : 'text-white/10'}`}>
                                  {m.present ? 'STABLE' : 'OFFLINE'}
                                </span>
                                <button
                                  onClick={() => toggleMemberStatus(team.id, m.no, m.present)}
                                  className={`relative w-14 h-7 rounded-full transition-all duration-500 ${m.present ? 'bg-primary' : 'bg-white/5 border border-white/10'}`}
                                >
                                  <motion.div
                                    animate={{ x: m.present ? 30 : 4 }}
                                    className={`absolute top-1 w-5 h-5 rounded-full transition-all ${m.present ? 'bg-background shadow-xl' : 'bg-white/10'}`}
                                  />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
};

export default Attendance;
