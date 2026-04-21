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
    checkPermission(parsedMember.member_id);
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
      // Silent error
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
        .update({ [colName]: !currentStatus } as any)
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
      const updates: any = { status };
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
        .from('hackathon_registrations')
        .update(updates)
        .eq('id', dbId);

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
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full text-center space-y-6 bg-card border border-border p-10 rounded-3xl"
        >
          <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mx-auto text-destructive">
            <AlertCircle size={40} />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight">Access Restricted</h1>
            <p className="text-muted-foreground text-sm">
              You don't have attendance management permission. Contact your admin to grant access.
            </p>
          </div>
          <Link
            to="/member-dashboard"
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground font-bold rounded-xl hover:shadow-lg transition-all"
          >
            <ArrowLeft size={18} /> Back to Dashboard
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-display pb-20">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="text-xl font-mono font-bold tracking-widest text-primary">
            ASTRYX
          </Link>
          <Link to="/member-dashboard" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors">
            <ArrowLeft size={16} /> Dashboard
          </Link>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 pt-28">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="space-y-2">
            <h1 className="text-4xl font-extrabold tracking-tight">// Hackathon Attendance</h1>
            <p className="text-muted-foreground">Mark attendance for all registered teams · Astryx Hackathon 2026</p>
          </div>
          <button
            onClick={exportCSV}
            className="flex items-center gap-2 px-5 py-2.5 bg-card border border-border rounded-xl text-sm font-bold hover:border-primary/50 transition-all"
          >
            <Download size={18} /> Export CSV
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          {[
            { label: 'Total Teams', value: stats.totalTeams, icon: <Users size={20} /> },
            { label: 'Total Members', value: stats.totalMembers, icon: <Users size={20} /> },
            { label: 'Present', value: stats.presentCount, icon: <CheckCircle size={20} className="text-primary" /> },
            { label: 'Full Teams', value: stats.fullTeamsPresent, icon: <ClipboardCheck size={20} className="text-primary" /> },
          ].map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-6 rounded-2xl bg-card border border-border flex flex-col gap-2"
            >
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider">{stat.label}</span>
                {stat.icon}
              </div>
              <div className="text-3xl font-mono font-bold text-primary">{isLoading ? '—' : stat.value}</div>
            </motion.div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <input
              type="text"
              placeholder="Search by team name or ID..."
              className="w-full bg-card border border-border rounded-xl pl-12 pr-4 py-3 outline-none focus:border-primary transition-all"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex gap-2 p-1.5 bg-card border border-border rounded-xl">
            {(['all', 'present', 'absent'] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`px-6 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${activeFilter === filter ? 'bg-primary text-black' : 'text-muted-foreground hover:text-foreground'}`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {/* Teams List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="py-32 flex flex-col items-center justify-center gap-4 text-muted-foreground">
              <Loader2 className="animate-spin" size={40} />
              <p className="font-mono text-sm">Synchronizing team records...</p>
            </div>
          ) : filteredTeams.length === 0 ? (
            <div className="py-32 text-center text-muted-foreground border-2 border-dashed border-border rounded-3xl">
              <p className="font-mono text-sm uppercase">No teams match your criteria</p>
            </div>
          ) : (
            filteredTeams.map((team) => {
              const presentCount = team.members.filter(m => m.present).length;
              const total = team.members.length;
              const isFull = presentCount === total && total > 0;
              const isOpen = openTeamId === team.registration_id;

              return (
                <div
                  key={team.registration_id}
                  className={`bg-card border transition-all duration-300 rounded-2xl overflow-hidden ${isFull ? 'border-primary/30 shadow-[0_0_20px_rgba(175,85,50,0.05)]' : 'border-border'}`}
                >
                  <div
                    className="p-6 flex flex-wrap items-center gap-6 cursor-pointer hover:bg-white/5 transition-colors"
                    onClick={() => setOpenTeamId(isOpen ? null : team.registration_id)}
                  >
                    <div className="flex-1 min-w-[200px]">
                      <h3 className="text-lg font-bold">{team.team_name}</h3>
                      <p className="font-mono text-[10px] text-primary uppercase">{team.registration_id}</p>
                    </div>

                    <div className="flex items-center gap-8">
                      <div className="hidden sm:block text-right">
                        <div className="text-sm font-bold">{presentCount} / {total}</div>
                        <div className="text-[10px] text-muted-foreground uppercase font-mono">Participants</div>
                      </div>

                      <div className="w-24 h-1.5 bg-secondary rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${(presentCount / total) * 100}%` }}
                          className={`h-full ${isFull ? 'bg-primary' : 'bg-muted-foreground'}`}
                        />
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!isFull) markAllPresent(team);
                            else updateStatus(team.id, 'pending');
                          }}
                          className={`px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all border ${isFull ? 'bg-primary/10 border-primary text-primary' : 'bg-secondary border-border hover:border-primary text-muted-foreground hover:text-foreground'}`}
                        >
                          {isFull ? '✔ Present' : 'Mark Present'}
                        </button>
                        {isFull && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              updateStatus(team.id, 'pending');
                            }}
                            className="px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all border bg-destructive/10 border-destructive/20 text-destructive hover:bg-destructive/20"
                          >
                            Reset
                          </button>
                        )}
                      </div>

                      <ChevronDown
                        className={`text-muted-foreground transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                        size={20}
                      />
                    </div>
                  </div>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="border-t border-border bg-black/20"
                      >
                        <div className="p-6 space-y-2">
                          {team.members.map((m) => (
                            <div key={m.no} className="flex items-center justify-between p-3 rounded-xl hover:bg-white/5 transition-colors group">
                              <div className="flex items-center gap-4">
                                <span className="w-8 text-[10px] font-mono text-muted-foreground">#{m.no === 1 ? 'L' : m.no}</span>
                                <div>
                                  <div className="text-sm font-semibold">{m.name}</div>
                                  <div className="text-[10px] text-muted-foreground">{m.no === 1 ? 'Team Leader' : `Member ${m.no}`}</div>
                                </div>
                              </div>

                              <div className="flex items-center gap-4">
                                <span className={`text-[10px] font-mono font-bold uppercase ${m.present ? 'text-primary' : 'text-muted-foreground'}`}>
                                  {m.present ? 'Present' : 'Absent'}
                                </span>
                                <button
                                  onClick={() => toggleMemberStatus(team.id, m.no, m.present)}
                                  className={`relative w-10 h-5 rounded-full transition-colors ${m.present ? 'bg-primary' : 'bg-secondary border border-border'}`}
                                >
                                  <motion.div
                                    animate={{ x: m.present ? 22 : 2 }}
                                    className={`absolute top-1 w-3 h-3 rounded-full ${m.present ? 'bg-black' : 'bg-muted-foreground'}`}
                                  />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
};

export default Attendance;
