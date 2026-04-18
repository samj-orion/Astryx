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

interface Member {
  no: number;
  name: string;
  present: boolean;
}

interface Team {
  registration_id: string;
  team_name: string;
  members: Member[];
  all_present: boolean;
}

const Attendance = () => {
  const navigate = useNavigate();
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
    const rawMember = localStorage.getItem('club_member');
    if (!rawMember) {
      navigate('/member-login');
      return;
    }
    const parsedMember = JSON.parse(rawMember);
    setMember(parsedMember);
    checkPermission(parsedMember.member_id);
  }, [navigate]);

  const checkPermission = async (memberId: string) => {
    try {
      // In a real migration, we'd use an API. For now, we simulate based on the HTML logic.
      const res = await fetch('/admin_api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'get_member_status', id: memberId })
      });
      const d = await res.json();
      const hasAtt = d.success && (d.can_take_attendance === 1 || d.can_take_attendance === '1' || d.can_take_attendance === true);
      
      if (!hasAtt) {
        setHasAccess(false);
        setIsLoading(false);
        return;
      }
      
      setHasAccess(true);
      fetchData(memberId);
    } catch (e) {
      // For development/demo purposes if PHP backend isn't running, we might want to show access denied or a mock state.
      // But according to the instructions, we should connect to the actual API.
      console.error('Permission check failed', e);
      setHasAccess(false); // Default to false if check fails
      setIsLoading(false);
    }
  };

  const fetchData = async (memberId: string) => {
    setIsLoading(true);
    try {
      // Fetch Summary
      const summaryRes = await fetch('/attendance_api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'summary', member_id: memberId })
      });
      const summaryData = await summaryRes.json();
      if (summaryData.success) {
        setStats({
          totalTeams: summaryData.total_teams,
          totalMembers: summaryData.total_members,
          presentCount: summaryData.present_count,
          fullTeamsPresent: summaryData.teams_fully_present
        });
      }

      // Fetch Teams
      const teamsRes = await fetch('/attendance_api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'get_teams', member_id: memberId })
      });
      const teamsData = await teamsRes.json();
      if (teamsData.success) {
        setTeams(teamsData.teams);
        setFilteredTeams(teamsData.teams);
      }
    } catch (e) {
      console.error('Failed to fetch attendance data', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let result = teams.filter(t => 
      t.team_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      t.registration_id.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (activeFilter === 'present') {
      result = result.filter(t => {
        const presentCount = t.members.filter(m => m.present).length;
        return presentCount === t.members.length && t.members.length > 0;
      });
    } else if (activeFilter === 'absent') {
      result = result.filter(t => {
        const presentCount = t.members.filter(m => m.present).length;
        return presentCount < t.members.length;
      });
    }

    setFilteredTeams(result);
  }, [searchQuery, activeFilter, teams]);

  const toggleMemberStatus = async (regId: string, memberNo: number, memberName: string, currentStatus: boolean) => {
    const newStatus = !currentStatus;
    
    // Optimistic Update
    setTeams(prev => prev.map(t => {
      if (t.registration_id === regId) {
        return {
          ...t,
          members: t.members.map(m => m.no === memberNo ? { ...m, present: newStatus } : m)
        };
      }
      return t;
    }));

    try {
      await fetch('/attendance_api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          action: 'mark', 
          member_id: member.member_id, 
          registration_id: regId, 
          member_no: memberNo, 
          member_name: memberName, 
          present: newStatus 
        })
      });
      // Refresh summary to get updated counts
      const summaryRes = await fetch('/attendance_api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'summary', member_id: member.member_id })
      });
      const summaryData = await summaryRes.json();
      if (summaryData.success) {
        setStats({
          totalTeams: summaryData.total_teams,
          totalMembers: summaryData.total_members,
          presentCount: summaryData.present_count,
          fullTeamsPresent: summaryData.teams_fully_present
        });
      }
    } catch (e) {
      console.error('Failed to update member status', e);
    }
  };

  const markAllPresent = async (team: Team) => {
    // Optimistic Update
    setTeams(prev => prev.map(t => {
      if (t.registration_id === team.registration_id) {
        return {
          ...t,
          members: t.members.map(m => ({ ...m, present: true }))
        };
      }
      return t;
    }));

    try {
      await fetch('/attendance_api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          action: 'mark_all', 
          member_id: member.member_id, 
          registration_id: team.registration_id, 
          members: team.members, 
          present: 1 
        })
      });
      fetchData(member.member_id); // Full refresh to be safe
    } catch (e) {
      console.error('Failed to mark all present', e);
    }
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

                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isFull) markAllPresent(team);
                        }}
                        disabled={isFull}
                        className={`px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all border ${isFull ? 'bg-primary/10 border-primary text-primary cursor-default' : 'bg-secondary border-border hover:border-primary text-muted-foreground hover:text-foreground'}`}
                      >
                        {isFull ? '✔ Fully Present' : 'Mark All'}
                      </button>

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
                                  onClick={() => toggleMemberStatus(team.registration_id, m.no, m.name, m.present)}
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
