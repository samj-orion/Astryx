
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  User, 
  LogOut, 
  Bell, 
  Zap, 
  Star, 
  Shield, 
  Book, 
  ChevronRight, 
  Calendar, 
  MapPin,
  ExternalLink,
  Loader2,
  FileText,
  Rocket,
  MessageSquare,
  Send,
  Users,
  Search,
  Check,
  CheckCheck,
  Smile,
  Paperclip,
  MoreVertical,
  Info,
  ChevronLeft,
  Filter
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { trafficController } from '@/utils/trafficController';
import { secureStorage, messageCrypto } from '@/utils/storage';

import { useSecuritySession } from '@/hooks/useSecuritySession';

interface Member {
  member_id: string;
  name: string;
  role: string;
  avatar_url?: string;
}

interface Notification {
  id: string;
  title: string;
  content: string;
  target_id: string | null;
  created_at: string;
}

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

const MemberDashboard = () => {
  const navigate = useNavigate();
  useSecuritySession(false, 'club_member', '/member-login', 'club_members');
  const [member, setMember] = useState<Member | null>(null);
  const [activeTab, setActiveTab] = useState('library');
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [permissions, setPermissions] = useState<Record<string, boolean>>({});
  
  // Messaging States
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [activeChat, setActiveChat] = useState('admin');
  const [allMembers, setAllMembers] = useState<Member[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [msgFilter, setMsgFilter] = useState('all'); // all, unread
  const [isTyping, setIsTyping] = useState<string | null>(null);
  const [showProfile, setShowProfile] = useState(true);
  const [isMobileView, setIsMobileView] = useState(false);
  const [scrollPositions, setScrollPositions] = useState<{[key: string]: number}>({});
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    if (chatContainerRef.current) {
      setScrollPositions(prev => ({ ...prev, [activeChat]: chatContainerRef.current?.scrollTop || 0 }));
    }
  };

  const scrollToBottom = (force = false) => {
    if (!chatContainerRef.current) return;
    const { scrollHeight, scrollTop, clientHeight } = chatContainerRef.current;
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 150;
    if (force || isAtBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: force ? "auto" : "smooth" });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (chatContainerRef.current && scrollPositions[activeChat] !== undefined) {
      chatContainerRef.current.scrollTop = scrollPositions[activeChat];
    } else {
      scrollToBottom(true);
    }
  }, [activeChat, scrollPositions]);

  // Responsive Check
  useEffect(() => {
    const checkMobile = () => setIsMobileView(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);



  useEffect(() => {
    scrollToBottom();
  }, [messages, activeChat]);

  const fetchMessages = useCallback(async (id: string) => {
    // 🛡️ LOAD BALANCER: Check cache first
    const cached = trafficController.getCachedData<Message[]>(`messages_${id}`);
    if (cached) setMessages(cached);

    // 🛡️ LOAD BALANCER: Queue the request if traffic is high
    await trafficController.executeSecureAction(`fetch_msgs_${id}`, async () => {
      // 🛡️ SECURITY: Strictly filter messages where the current user is either the sender or receiver
      const { data } = await supabase
        .from('messages')
        .select('*')
        .or(`sender_id.eq.${id},receiver_id.eq.${id}`)
        .order('created_at', { ascending: true });
      
      if (data) {
        setMessages(data as any || []);
        trafficController.setCachedData(`messages_${id}`, data);
      }
    });
  }, []);

  const fetchMemberData = useCallback(async (id: string) => {
    try {
      const { data: memberData, error: memberError } = await supabase
        .from('club_members')
        .select('can_write_post, can_take_attendance, can_manage_events')
        .eq('member_id', id)
        .single();

      if (!memberError && memberData) {
        setPermissions(memberData);
      }

      const { data: notifData, error: notifError } = await supabase
        .from('notifications')
        .select('*')
        .or(`target_id.eq.${id},target_id.is.null`)
        .order('created_at', { ascending: false });

      if (!notifError) {
        setNotifs(notifData as any || []);
      }

      // Fetch All Members (for chat directory)
      const { data: membersData } = await supabase
        .from('club_members')
        .select('member_id, name, role')
        .neq('member_id', id); // Exclude self
      setAllMembers(membersData as any || []);

      // Initial Messages Fetch
      fetchMessages(id);

      // ⚡ REAL-TIME MESSAGES
      const channel = supabase
        .channel(`messages-${id}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'messages' },
          () => {
            fetchMessages(id);
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } catch (e) {
      // Silent error for data fetch
    } finally {
      setIsLoading(false);
    }
  }, [fetchMessages]);

  useEffect(() => {
    const m = secureStorage.getItem('club_member') as Member | null;
    if (!m) {
      navigate('/member-login');
      return;
    }
    setMember(m);
    fetchMemberData(m.member_id);
  }, [navigate, fetchMemberData]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !member) return;
    
    setIsSending(true);
    try {
      const { error } = await supabase.from('messages').insert({
        sender_id: member.member_id,
        receiver_id: activeChat,
        content: messageCrypto.encrypt(newMessage.trim()),
        is_read: false
      });

      if (error) throw error;
      setNewMessage('');
      fetchMessages(member.member_id);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      alert('Failed to send message: ' + message);
    } finally {
      setIsSending(false);
    }
  };

  // Helper: Group messages by date
  const groupMessages = (msgs: Message[]) => {
    const groups: { [key: string]: Message[] } = {};
    msgs.forEach(msg => {
      const date = new Date(msg.created_at).toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      const today = new Date().toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      const yesterday = new Date(Date.now() - 86400000).toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      
      let label = date;
      if (date === today) label = 'Today';
      else if (date === yesterday) label = 'Yesterday';

      if (!groups[label]) groups[label] = [];
      groups[label].push(msg);
    });
    return groups;
  };

  const handleLogout = () => {
    secureStorage.removeItem('club_member');
    navigate('/member-login');
  };

  if (!member) return null;

  return (
    <div className="min-h-screen bg-background text-foreground font-body selection:bg-primary/30 relative overflow-x-hidden">
      {/* ── BACKGROUND VISUALS ── */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 grid-bg-premium opacity-20"></div>
        <div className="absolute top-[-300px] left-[-300px] w-[800px] h-[800px] bg-primary/5 rounded-full blur-[150px] animate-pulse-glow"></div>
        <div className="absolute bottom-[-300px] right-[-300px] w-[800px] h-[800px] bg-accent/5 rounded-full blur-[150px] animate-float"></div>
      </div>

      {/* ── NAVBAR ── */}
      <nav className="fixed top-0 left-0 right-0 z-[100] border-b border-white/5 bg-background/60 backdrop-blur-2xl">
        <div className="max-w-[1600px] mx-auto px-6 md:px-10 h-20 md:h-24 flex items-center justify-between">
          <Link to="/" className="text-2xl md:text-3xl font-mono font-black tracking-tighter text-white">
            ASTRYX<span className="text-primary">.</span>
          </Link>
          <div className="flex items-center gap-4 md:gap-8">
            <div className="hidden md:flex items-center gap-4 px-6 py-2 rounded-2xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-[0.3em] text-white/60">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
              {member.name}
            </div>
            <button 
              onClick={handleLogout}
              className="px-4 md:px-6 py-2 rounded-xl border border-white/5 text-[10px] md:text-[11px] font-black uppercase tracking-widest text-white/30 hover:text-destructive hover:bg-destructive/10 transition-all"
            >
              Terminate
            </button>
          </div>
        </div>
      </nav>

      <main className="relative z-10 max-w-[1600px] mx-auto px-6 md:px-10 pt-28 md:pt-36 pb-24">
        
        {/* Welcome Section */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-8 md:p-20 rounded-3xl md:rounded-[4rem] relative overflow-hidden mb-12 md:mb-16 group"
        >
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent"></div>
          <div className="absolute -top-24 -right-24 p-8 opacity-[0.03] group-hover:opacity-[0.07] transition-opacity duration-1000">
            <Rocket size={400} className="text-primary rotate-12" />
          </div>
          <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-8 md:gap-12">
            <div className="space-y-4 md:space-y-6">
              <div className="inline-flex items-center gap-3 px-4 md:px-5 py-2 rounded-full border border-primary/30 bg-primary/5 font-black text-[8px] md:text-[9px] uppercase tracking-[0.3em] text-primary">
                <Zap size={12} className="md:w-[14px] md:h-[14px] fill-primary" /> Nexus Authorized
              </div>
              <h1 className="text-3xl md:text-7xl font-black tracking-tighter text-white leading-tight md:leading-none">
                Synchronized, <span className="gradient-text-premium">{member.name.split(' ')[0]}</span>
              </h1>
              <p className="text-lg md:text-xl text-white/30 font-light max-w-xl">Welcome to your command center. All systems are operational.</p>
            </div>
            <div className="px-6 md:px-8 py-3 md:py-4 rounded-xl md:rounded-[2rem] bg-white/5 border border-white/10 text-white font-mono text-xs md:text-sm font-black tracking-[0.2em] md:tracking-[0.3em] backdrop-blur-xl inline-block w-fit">
              {member.member_id}
            </div>
          </div>
        </motion.div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-8 mb-12 md:mb-16">
          {[
            { label: "Clearance", value: member.role || "OPERATIVE", icon: <Shield size={24} />, color: 'primary' },
            { label: "Deployment Rights", value: permissions.can_write_post ? "AUTHORIZED" : "RESTRICTED", icon: <FileText size={24} />, active: permissions.can_write_post, color: permissions.can_write_post ? 'primary' : 'white/20' },
            { label: "Unit Status", value: "ACTIVE", icon: <Star size={24} />, active: true, color: 'accent' }
          ].map((stat, i) => (
            <div key={i} className="glass-card p-6 md:p-10 rounded-2xl md:rounded-[3rem] border-white/5 bg-white/[0.02] flex flex-col gap-4 md:gap-6 group hover:border-primary/20 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-[8px] md:text-[10px] font-black uppercase tracking-[0.3em] md:tracking-[0.4em] text-white/20">{stat.label}</span>
                <div className={`text-${stat.color === 'primary' ? 'primary' : stat.color === 'accent' ? 'accent' : 'white/10'}`}>
                  {React.cloneElement(stat.icon as React.ReactElement, { size: 20 })}
                </div>
              </div>
              <div className={`text-2xl md:text-3xl font-black tracking-tighter ${stat.active ? 'text-white' : 'text-white/20'}`}>{stat.value}</div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-[1fr_400px] gap-16">
          {/* Main Content Areas */}
          <div className="space-y-24">
            
            {/* Action Center */}
            <section>
              <h2 className="text-[11px] font-black uppercase tracking-[0.5em] text-primary mb-10 flex items-center gap-4">
                <div className="w-8 h-[1px] bg-primary/30"></div>
                Command Protocols
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-8">
                {permissions.can_write_post && (
                  <Link to="/write-blog" className="glass-card p-6 md:p-10 rounded-2xl md:rounded-[3rem] border-white/5 bg-white/[0.02] hover:bg-primary/[0.03] hover:border-primary/30 transition-all group overflow-hidden relative text-left">
                    <div className="absolute top-0 left-0 w-1 h-full bg-primary opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    <h3 className="text-lg md:text-xl font-black flex items-center gap-3 md:gap-4 mb-2 md:mb-3 text-white group-hover:text-primary transition-colors uppercase tracking-tight">
                      Log Intel <ChevronRight size={18} className="group-hover:translate-x-2 transition-transform" />
                    </h3>
                    <p className="text-[10px] md:text-xs font-medium text-white/30 uppercase tracking-widest leading-relaxed">Broadcast technical discoveries.</p>
                  </Link>
                )}
                {permissions.can_take_attendance && (
                  <Link to="/attendance" className="glass-card p-6 md:p-10 rounded-2xl md:rounded-[3rem] border-white/5 bg-white/[0.02] hover:bg-primary/[0.03] hover:border-primary/30 transition-all group overflow-hidden relative text-left">
                    <div className="absolute top-0 left-0 w-1 h-full bg-primary opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    <h3 className="text-lg md:text-xl font-black flex items-center gap-3 md:gap-4 mb-2 md:mb-3 text-white group-hover:text-primary transition-colors uppercase tracking-tight">
                      Operative Scan <ChevronRight size={18} className="group-hover:translate-x-2 transition-transform" />
                    </h3>
                    <p className="text-[10px] md:text-xs font-medium text-white/30 uppercase tracking-widest leading-relaxed">Synchronize unit presence.</p>
                  </Link>
                )}
                {permissions.can_manage_events && (
                  <Link to="/manage-events" className="glass-card p-6 md:p-10 rounded-2xl md:rounded-[3rem] border-white/5 bg-white/[0.02] hover:bg-primary/[0.03] hover:border-primary/30 transition-all group overflow-hidden relative text-left">
                    <div className="absolute top-0 left-0 w-1 h-full bg-primary opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    <h3 className="text-lg md:text-xl font-black flex items-center gap-3 md:gap-4 mb-2 md:mb-3 text-white group-hover:text-primary transition-colors uppercase tracking-tight">
                      Operation Grid <ChevronRight size={18} className="group-hover:translate-x-2 transition-transform" />
                    </h3>
                    <p className="text-[10px] md:text-xs font-medium text-white/30 uppercase tracking-widest leading-relaxed">Initialize tactical events.</p>
                  </Link>
                )}
                <Link to="/join" className="glass-card p-6 md:p-10 rounded-2xl md:rounded-[3rem] border-white/5 bg-white/[0.02] hover:bg-primary/[0.03] hover:border-primary/30 transition-all group overflow-hidden relative text-left">
                  <div className="absolute top-0 left-0 w-1 h-full bg-primary opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  <h3 className="text-lg md:text-xl font-black flex items-center gap-3 md:gap-4 mb-2 md:mb-3 text-white group-hover:text-primary transition-colors uppercase tracking-tight">
                    Recruitment <ChevronRight size={18} className="group-hover:translate-x-2 transition-transform" />
                  </h3>
                  <p className="text-[10px] md:text-xs font-medium text-white/30 uppercase tracking-widest leading-relaxed">Evaluate new applications.</p>
                </Link>
              </div>
            </section>

            {/* Content Library Section */}
            <section>
              <div className="flex items-center gap-6 md:gap-12 mb-8 md:mb-12 border-b border-white/5 overflow-x-auto no-scrollbar">
                {['library', 'news', 'events', 'messages'].map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`pb-4 md:pb-6 text-[9px] md:text-[10px] font-black uppercase tracking-[0.3em] md:tracking-[0.4em] transition-all relative whitespace-nowrap ${activeTab === tab ? 'text-primary' : 'text-white/20 hover:text-white'}`}
                  >
                    {tab}
                    {activeTab === tab && (
                      <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-t-full shadow-[0_-5px_15px_rgba(195,100,50,0.5)]" />
                    )}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="min-h-[400px]"
                >
                  {activeTab === 'library' && (
                    <div className="grid sm:grid-cols-2 gap-8">
                      {[
                        { title: "React Design Patterns", author: "Addy Osmani", tag: "Frontend", emoji: "⚛️" },
                        { title: "Designing Data-Intensive Apps", author: "Martin Kleppmann", tag: "Backend", emoji: "🗄️" },
                        { title: "Clean Architecture", author: "Uncle Bob", tag: "System Design", emoji: "📐" }
                      ].map((book, i) => (
                        <div key={i} className="glass-card p-8 rounded-[2.5rem] border-white/5 bg-white/[0.02] flex gap-8 group cursor-pointer hover:border-primary/30 transition-all">
                          <div className="w-20 h-20 bg-white/5 rounded-[1.5rem] flex items-center justify-center text-3xl shrink-0 group-hover:scale-110 group-hover:bg-primary/10 transition-all duration-500">
                            {book.emoji}
                          </div>
                          <div className="flex flex-col justify-center">
                            <span className="text-[9px] font-black text-primary uppercase tracking-widest">{book.tag}</span>
                            <h4 className="font-black text-lg text-white mt-2 leading-tight">{book.title}</h4>
                            <p className="text-[10px] text-white/20 font-bold uppercase tracking-widest mt-2">by {book.author}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === 'messages' && (
                    <div className="glass-panel rounded-[4rem] overflow-hidden shadow-[0_50px_100px_rgba(0,0,0,0.5)] h-[75vh] flex relative">
                      
                      {/* PANEL 1: Directory */}
                      <div className={`${isMobileView && activeChat ? 'hidden' : 'flex'} w-full md:w-96 border-r border-white/5 bg-white/[0.01] h-full flex flex-col shrink-0`}>
                        <div className="p-10 border-b border-white/5 space-y-8">
                          <div className="flex items-center justify-between">
                            <h3 className="text-2xl font-black tracking-tighter text-white">Comms</h3>
                            <div className="flex items-center gap-3">
                              <button className="w-10 h-10 flex items-center justify-center hover:bg-white/5 rounded-xl transition-colors text-white/30"><Filter size={18} /></button>
                              <button className="w-10 h-10 flex items-center justify-center bg-primary/10 text-primary rounded-xl transition-colors"><MessageSquare size={18} /></button>
                            </div>
                          </div>
                          <div className="relative group">
                            <Search size={16} className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-primary transition-colors" />
                            <input 
                              type="text"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              placeholder="SEARCH ARCHIVES..."
                              className="w-full bg-white/5 border border-white/10 rounded-2xl pl-14 pr-6 py-5 text-[10px] font-black uppercase tracking-widest outline-none focus:border-primary/50 transition-all text-white"
                            />
                          </div>
                        </div>

                        <div className="flex-1 overflow-y-auto custom-scrollbar">
                          <div className="px-10 py-6 flex gap-3">
                            {['all', 'unread'].map(f => (
                              <button 
                                key={f}
                                onClick={() => setMsgFilter(f)}
                                className={`px-6 py-2.5 rounded-full text-[9px] font-black uppercase tracking-widest transition-all ${msgFilter === f ? 'bg-primary text-background' : 'bg-white/5 text-white/20 hover:bg-white/10'}`}
                              >
                                {f}
                              </button>
                            ))}
                          </div>

                          <div className="flex flex-col">
                            <button 
                              onClick={() => setActiveChat('admin')}
                              className={`px-10 py-6 text-left transition-all flex items-center gap-6 relative ${activeChat === 'admin' ? 'bg-primary/5' : 'hover:bg-white/5'}`}
                            >
                              {activeChat === 'admin' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />}
                              <div className="relative shrink-0">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center border border-white/10 group-hover:border-primary/40">
                                  <Shield size={28} className="text-primary" />
                                </div>
                                <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-primary border-4 border-background rounded-full shadow-[0_0_15px_rgba(195,100,50,0.5)]" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-baseline mb-1">
                                  <span className="text-sm font-black text-white truncate uppercase tracking-widest">Support Team</span>
                                  <span className="text-[9px] font-black text-primary uppercase">LIVE</span>
                                </div>
                                <div className="text-[11px] text-white/20 truncate font-medium uppercase tracking-tight">ENCRYPTED CHANNEL</div>
                              </div>
                            </button>

                            {allMembers.filter(m => m.name.toLowerCase().includes(searchQuery.toLowerCase())).map(m => (
                              <button 
                                key={m.member_id}
                                onClick={() => setActiveChat(m.member_id)}
                                className={`px-10 py-6 text-left transition-all flex items-center gap-6 relative ${activeChat === m.member_id ? 'bg-primary/5' : 'hover:bg-white/5'}`}
                              >
                                {activeChat === m.member_id && <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />}
                                <div className="relative shrink-0">
                                  <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center text-xl font-black border border-white/10 uppercase text-white/40">
                                    {m.name.charAt(0)}
                                  </div>
                                  <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-white/10 border-4 border-background rounded-full" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex justify-between items-baseline mb-1">
                                    <span className="text-sm font-black text-white truncate uppercase tracking-widest">{m.name}</span>
                                    <span className="text-[9px] font-black text-white/20 uppercase tracking-widest">{m.role}</span>
                                  </div>
                                  <div className="text-[11px] text-white/20 truncate font-medium uppercase tracking-tight">INITIATE UPLINK</div>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* PANEL 2: Chat Theater */}
                      <div className={`${isMobileView && !activeChat ? 'hidden' : 'flex'} flex-1 flex flex-col bg-background/20 h-full relative`}>
                        {/* Header */}
                        <div className="px-10 py-8 border-b border-white/5 flex items-center justify-between bg-background/40 backdrop-blur-3xl sticky top-0 z-30">
                          <div className="flex items-center gap-6">
                            {isMobileView && (
                              <button onClick={() => setActiveChat(null)} className="p-3 -ml-4 hover:bg-white/5 rounded-2xl transition-all"><ChevronLeft size={24} className="text-primary" /></button>
                            )}
                            <div className="relative">
                              <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center text-xl font-black border border-white/10 uppercase text-white/40">
                                {activeChat === 'admin' ? 'A' : allMembers.find(m => m.member_id === activeChat)?.name?.charAt(0) || 'D'}
                              </div>
                              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-primary border-2 border-background rounded-full shadow-[0_0_15px_rgba(195,100,50,0.5)]" />
                            </div>
                            <div>
                              <h4 className="text-lg font-black tracking-widest text-white uppercase">
                                {activeChat === 'admin' ? 'Astryx Support' : allMembers.find(m => m.member_id === activeChat)?.name || 'Direct Chat'}
                              </h4>
                              <div className="text-[9px] text-primary font-black uppercase tracking-[0.3em] mt-1 flex items-center gap-2">
                                <span className="w-1.5 h-1.5 bg-primary rounded-full animate-ping"></span>
                                PROTOCOL ACTIVE
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                             {!isMobileView && <button className="p-3 hover:bg-white/5 rounded-2xl transition-colors text-white/20 hover:text-white"><Search size={20} /></button>}
                             <button onClick={() => setShowProfile(!showProfile)} className={`p-3 hover:bg-white/5 rounded-2xl transition-colors ${showProfile ? 'text-primary bg-primary/10' : 'text-white/20'}`}><Info size={20} /></button>
                             <button className="p-3 hover:bg-white/5 rounded-2xl transition-colors text-white/20"><MoreVertical size={20} /></button>
                          </div>
                        </div>

                        {/* Messages Area */}
                        <div 
                          ref={chatContainerRef}
                          onScroll={handleScroll}
                          className="flex-1 overflow-y-auto overscroll-contain touch-pan-y min-h-0 p-10 custom-scrollbar bg-[radial-gradient(circle_at_top_right,rgba(195,100,50,0.03),transparent)]"
                        >
                          {messages.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center space-y-8 opacity-20">
                               <div className="w-32 h-32 rounded-[2.5rem] border-2 border-dashed border-white/20 flex items-center justify-center">
                                 <MessageSquare size={48} />
                               </div>
                               <div>
                                 <p className="text-sm font-black uppercase tracking-[0.5em]">Secured Channel</p>
                                 <p className="text-[10px] font-bold uppercase tracking-widest mt-2">End-to-End Encryption Enabled</p>
                               </div>
                            </div>
                          ) : (
                            <div className="space-y-12">
                              {Object.entries(groupMessages(messages.filter(m => 
                                (m.sender_id === member.member_id && m.receiver_id === activeChat) ||
                                (m.sender_id === activeChat && m.receiver_id === member.member_id)
                              ))).map(([dateLabel, msgs]) => (
                                <div key={dateLabel} className="space-y-8">
                                  <div className="flex items-center justify-center">
                                    <span className="px-6 py-2 rounded-full bg-white/5 text-[9px] font-black text-white/30 uppercase tracking-[0.4em] border border-white/5">
                                      {dateLabel}
                                    </span>
                                  </div>
                                  {msgs.map((m, i) => {
                                    const isOwn = m.sender_id === member.member_id;
                                    return (
                                      <motion.div 
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        key={m.id} 
                                        className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                                      >
                                        <div className={`group relative max-w-[80%] px-8 py-5 rounded-[2rem] text-sm leading-relaxed transition-all shadow-2xl ${isOwn ? 'bg-primary text-background font-black rounded-tr-none shadow-primary/20' : 'bg-white/5 border border-white/10 text-white rounded-tl-none'}`}>
                                          {messageCrypto.decrypt(m.content)}
                                          <div className={`flex items-center gap-3 mt-3 opacity-50 text-[9px] font-black uppercase tracking-widest ${isOwn ? 'justify-end' : 'justify-start'}`}>
                                            {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            {isOwn && (
                                              m.is_read ? <CheckCheck size={12} className="text-background" /> : <Check size={12} />
                                            )}
                                          </div>
                                        </div>
                                      </motion.div>
                                    );
                                  })}
                                </div>
                              ))}
                            </div>
                          )}
                          <div ref={messagesEndRef} />
                        </div>

                        {/* Input Area */}
                        <div className="p-8 bg-background/60 backdrop-blur-3xl border-t border-white/5">
                          <form onSubmit={sendMessage} className="flex items-end gap-6 max-w-7xl mx-auto">
                            <div className="flex items-center gap-3 mb-2">
                              <button type="button" className="w-12 h-12 flex items-center justify-center hover:bg-white/5 rounded-2xl transition-colors text-white/20 hover:text-primary"><Smile size={24} /></button>
                              <button type="button" className="w-12 h-12 flex items-center justify-center hover:bg-white/5 rounded-2xl transition-colors text-white/20 hover:text-primary"><Paperclip size={24} /></button>
                            </div>
                            <div className="flex-1 relative group">
                              <textarea 
                                value={newMessage}
                                onChange={e => setNewMessage(e.target.value)}
                                onKeyDown={e => {
                                  if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    sendMessage(e as unknown as React.FormEvent);
                                  }
                                }}
                                placeholder="TYPE ENCRYPTED MESSAGE..."
                                rows={1}
                                className="w-full bg-white/5 border border-white/10 rounded-3xl px-8 py-5 text-[13px] font-medium outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all resize-none custom-scrollbar max-h-40 text-white"
                              />
                            </div>
                            <button 
                              disabled={isSending || !newMessage.trim()}
                              className="w-16 h-16 flex items-center justify-center bg-white text-background rounded-3xl shadow-2xl hover:bg-primary hover:scale-105 active:scale-95 transition-all disabled:opacity-20 mb-1"
                            >
                              {isSending ? <Loader2 size={24} className="animate-spin" /> : <Send size={24} />}
                            </button>
                          </form>
                        </div>
                      </div>

                      {/* PANEL 3: Intelligence */}
                      <AnimatePresence>
                        {showProfile && !isMobileView && (
                          <motion.div 
                            initial={{ width: 0, opacity: 0 }}
                            animate={{ width: 400, opacity: 1 }}
                            exit={{ width: 0, opacity: 0 }}
                            className="border-l border-white/5 bg-white/[0.01] h-full flex flex-col shrink-0 overflow-hidden"
                          >
                            <div className="p-12 flex flex-col items-center text-center space-y-8">
                              <div className="w-40 h-40 rounded-[3rem] bg-white/5 flex items-center justify-center text-5xl font-black border-4 border-background shadow-2xl relative text-white/40">
                                {activeChat === 'admin' ? <Shield size={64} className="text-primary" /> : allMembers.find(m => m.member_id === activeChat)?.name?.charAt(0)}
                                <div className="absolute bottom-4 right-4 w-8 h-8 bg-primary border-4 border-background rounded-full shadow-[0_0_20px_rgba(195,100,50,0.5)]" />
                              </div>
                              <div>
                                <h3 className="text-2xl font-black tracking-widest text-white uppercase">
                                  {activeChat === 'admin' ? 'Astryx Support' : allMembers.find(m => m.member_id === activeChat)?.name}
                                </h3>
                                <p className="text-[10px] text-primary mt-3 uppercase font-black tracking-[0.4em]">
                                  {activeChat === 'admin' ? 'VERIFIED OFFICIAL' : allMembers.find(m => m.member_id === activeChat)?.role}
                                </p>
                              </div>

                              <div className="w-full space-y-4 pt-10">
                                <div className="p-6 rounded-3xl bg-white/5 border border-white/5 text-left group">
                                  <p className="text-[9px] font-black text-white/20 uppercase tracking-[0.4em] mb-3">Clearance Status</p>
                                  <div className="flex items-center gap-3 text-primary">
                                    <Shield size={18} />
                                    <span className="text-xs font-black uppercase tracking-widest">End-to-End Encrypted</span>
                                  </div>
                                </div>
                                <div className="p-6 rounded-3xl bg-white/5 border border-white/5 text-left group">
                                  <p className="text-[9px] font-black text-white/20 uppercase tracking-[0.4em] mb-3">Operative Identifier</p>
                                  <p className="text-xs font-mono text-white/40 truncate uppercase tracking-widest">{activeChat}</p>
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex-1 px-12 overflow-y-auto custom-scrollbar">
                               <p className="text-[9px] font-black text-white/20 uppercase tracking-[0.4em] mb-6">Tactical Media</p>
                               <div className="grid grid-cols-3 gap-3 pb-12">
                                 {[1,2,3,4,5,6].map(i => (
                                   <div key={i} className="aspect-square rounded-2xl bg-white/5 border border-white/5 flex items-center justify-center text-white/10 hover:border-primary/30 hover:bg-primary/5 transition-all cursor-pointer">
                                      <Paperclip size={20} />
                                   </div>
                                 ))}
                               </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                    </div>
                  )}


                  {activeTab === 'events' && (
                    <div className="space-y-6">
                      {[
                        { title: "System Design Workshop", date: "Apr 22, 2026", loc: "Lab 4", tag: "Technical" },
                        { title: "Team Bonding Session", date: "Apr 25, 2026", loc: "Garden Area", tag: "Social" }
                      ].map((event, i) => (
                        <div key={i} className="glass-card p-8 rounded-[2.5rem] border-white/5 bg-white/[0.02] flex items-center justify-between gap-12 group hover:border-primary/30 transition-all cursor-pointer overflow-hidden relative">
                          <div className="absolute top-0 left-0 w-1 h-full bg-primary opacity-0 group-hover:opacity-100 transition-opacity"></div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-black text-xl text-white mb-4 uppercase tracking-widest">{event.title}</h4>
                            <div className="flex gap-8 text-[10px] font-black uppercase tracking-[0.3em] text-white/20">
                              <span className="flex items-center gap-3"><Calendar size={16} className="text-primary" /> {event.date}</span>
                              <span className="flex items-center gap-3"><MapPin size={16} className="text-primary" /> {event.loc}</span>
                            </div>
                          </div>
                          <span className="px-5 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-[9px] font-black uppercase tracking-[0.3em] shrink-0">
                            {event.tag}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </section>
          </div>

          {/* Sidebar Area */}
          <div className="space-y-24">
            {/* Notifications */}
            <section>
              <h2 className="text-[11px] font-black uppercase tracking-[0.5em] text-primary mb-10 flex items-center gap-4">
                <div className="w-8 h-[1px] bg-primary/30"></div>
                Intelligence Feed
              </h2>
              <div className="space-y-6">
                {isLoading ? (
                  <div className="py-20 flex justify-center"><Loader2 className="animate-spin text-primary" size={32} /></div>
                ) : notifs.length === 0 ? (
                  <div className="p-10 rounded-[2.5rem] border-2 border-dashed border-white/5 text-center text-[10px] font-black text-white/20 uppercase tracking-[0.4em]">
                    No Active Intel
                  </div>
                ) : (
                  notifs.map((n, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, x: 30 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="glass-card p-6 rounded-3xl border-white/5 bg-white/[0.02] border-l-4 border-l-primary relative group overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-primary/5 translate-x-full group-hover:translate-x-0 transition-transform duration-500"></div>
                      <div className="relative z-10">
                        <div className="text-[9px] font-black text-primary uppercase tracking-[0.3em] mb-2">{new Date(n.created_at).toLocaleDateString()}</div>
                        <p className="text-sm font-medium text-white/60 leading-relaxed uppercase tracking-tight">{n.content}</p>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </section>

            {/* Profile Summary */}
            <section className="glass-panel p-10 rounded-[3rem] shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent"></div>
              <h3 className="text-sm font-black uppercase tracking-[0.4em] text-white mb-10">Tactical Profile</h3>
              <div className="space-y-6">
                <div className="flex justify-between py-4 border-b border-white/5">
                  <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20">Designation</span>
                  <span className="text-[11px] font-black uppercase tracking-widest text-white">{member.name}</span>
                </div>
                <div className="flex justify-between py-4 border-b border-white/5">
                  <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20">Hash ID</span>
                  <span className="text-[11px] font-mono text-primary font-black uppercase tracking-widest">{member.member_id}</span>
                </div>
                <div className="flex justify-between py-4 border-b border-white/5">
                  <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20">Batch</span>
                  <span className="text-[11px] font-black uppercase tracking-widest text-white">2026 SYNDICATE</span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};

export default MemberDashboard;
