import React, { useState, useEffect, useRef } from 'react';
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
import { secureStorage, messageCrypto } from '@/utils/storage';

import { useSecuritySession } from '@/hooks/useSecuritySession';

const MemberDashboard = () => {
  const navigate = useNavigate();
  useSecuritySession(false, 'club_member', '/member-login', 'club_members');
  const [member, setMember] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('library');
  const [notifs, setNotifs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [permissions, setPermissions] = useState<any>({});
  const [availableEvents, setAvailableEvents] = useState<any[]>([]);
  
  // Messaging States
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [activeChat, setActiveChat] = useState('admin');
  const [allMembers, setAllMembers] = useState<any[]>([]);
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
  }, [activeChat]);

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

  useEffect(() => {
    const m = secureStorage.getItem('club_member');
    if (!m) {
      navigate('/member-login');
      return;
    }
    setMember(m);
    fetchMemberData(m.member_id);
  }, [navigate]);

  const fetchMemberData = async (id: string) => {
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
        setNotifs(notifData || []);
      }

      // Fetch All Members (for chat directory)
      const { data: membersData } = await supabase
        .from('club_members')
        .select('member_id, name, role')
        .neq('member_id', id); // Exclude self
      setAllMembers(membersData || []);

      // Fetch Available Events
      const { data: eventsData } = await supabase
        .from('hackathon_events')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      setAvailableEvents(eventsData || []);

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
      // Silent error
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMessages = async (id: string) => {
    const { data } = await supabase
      .from('messages' as any)
      .select('*')
      .or(`sender_id.eq.${id},receiver_id.eq.${id},receiver_id.eq.admin`)
      .order('created_at', { ascending: true });
    setMessages(data || []);
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !member) return;
    
    setIsSending(true);
    try {
      const { error } = await supabase.from('messages' as any).insert({
        sender_id: member.member_id,
        receiver_id: activeChat,
        content: messageCrypto.encrypt(newMessage.trim()),
        is_read: false
      });

      if (error) throw error;
      setNewMessage('');
      fetchMessages(member.member_id);
    } catch (err: any) {
      alert('Failed to send message: ' + err.message);
    } finally {
      setIsSending(false);
    }
  };

  // Helper: Group messages by date
  const groupMessages = (msgs: any[]) => {
    const groups: { [key: string]: any[] } = {};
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
    <div className="min-h-screen bg-background text-foreground font-display selection:bg-primary/30 pb-20">
      {/* ── NAVBAR ── */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="text-xl font-mono font-bold tracking-widest text-primary">ASTRYX</Link>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/5 border border-primary/20 text-primary font-mono text-xs font-bold">
              <User size={14} />
              {member.name}
            </div>
            <button 
              onClick={handleLogout}
              className="px-4 py-1.5 rounded-lg border border-border text-xs font-bold text-muted-foreground hover:text-destructive hover:border-destructive transition-all"
            >
              LOGOUT
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 pt-28">
        
        {/* Welcome Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-8 md:p-12 rounded-3xl bg-card border border-primary/20 shadow-[0_0_50px_rgba(175,85,50,0.05)] relative overflow-hidden mb-10"
        >
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <Rocket size={120} className="text-primary rotate-12" />
          </div>
          <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2">
              <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
                Welcome back, <span className="text-primary">{member.name}</span>!
              </h1>
              <p className="text-muted-foreground">Here's your Astryx club member portal.</p>
            </div>
            <div className="px-5 py-2 rounded-full bg-accent/10 border border-accent/30 text-accent font-mono text-xs font-bold tracking-widest">
              {member.member_id}
            </div>
          </div>
        </motion.div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-10">
          {[
            { label: "Your Role", value: member.role || "Member", icon: <Shield size={20} /> },
            { label: "Blog Access", value: permissions.can_write_post ? "Granted" : "Restricted", icon: <FileText size={20} />, active: permissions.can_write_post },
            { label: "Club Status", value: "Active", icon: <Star size={20} />, active: true }
          ].map((stat, i) => (
            <div key={i} className="p-6 rounded-2xl bg-card border border-border flex flex-col gap-3">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider">{stat.label}</span>
                {stat.icon}
              </div>
              <div className={`text-xl font-bold ${stat.active ? 'text-primary' : 'text-foreground'}`}>{stat.value}</div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-10">
          {/* Main Content Areas */}
          <div className="lg:col-span-2 space-y-10">
            
            {/* Action Center */}
            <section>
              <h2 className="text-sm font-mono font-bold uppercase tracking-widest text-primary mb-6 flex items-center gap-2">
                <Zap size={16} /> Action Center
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {permissions.can_write_post && (
                  <Link to="/write-blog" className="p-6 rounded-2xl bg-card border border-border hover:border-primary/40 transition-all group">
                    <h3 className="font-bold flex items-center gap-2 mb-2 group-hover:text-primary">
                      Write Blog Post <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                    </h3>
                    <p className="text-xs text-muted-foreground">Share your technical insights with the community.</p>
                  </Link>
                )}
                {permissions.can_take_attendance && (
                  <Link to="/attendance" className="p-6 rounded-2xl bg-card border border-border hover:border-primary/40 transition-all group">
                    <h3 className="font-bold flex items-center gap-2 mb-2 group-hover:text-primary">
                      Manage Attendance <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                    </h3>
                    <p className="text-xs text-muted-foreground">Mark attendance for hackathon teams and sessions.</p>
                  </Link>
                )}
                {permissions.can_manage_events && (
                  <Link to="/manage-events" className="p-6 rounded-2xl bg-card border border-border hover:border-primary/40 transition-all group">
                    <h3 className="font-bold flex items-center gap-2 mb-2 group-hover:text-primary">
                      Manage Events <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                    </h3>
                    <p className="text-xs text-muted-foreground">Create and update club workshops and events.</p>
                  </Link>
                )}
                <Link to="/join" className="p-6 rounded-2xl bg-card border border-border hover:border-primary/40 transition-all group">
                  <h3 className="font-bold flex items-center gap-2 mb-2 group-hover:text-primary">
                    Recruitment <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                  </h3>
                  <p className="text-xs text-muted-foreground">View new application forms (if granted).</p>
                </Link>
              </div>
            </section>

            {/* Content Library Section */}
            <section>
              <div className="flex items-center justify-between mb-8 border-b border-border">
                <div className="flex gap-8">
                  {['library', 'news', 'events', 'messages'].map(tab => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`pb-4 text-xs font-mono font-bold uppercase tracking-widest transition-all relative ${activeTab === tab ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      {tab}
                      {activeTab === tab && (
                        <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="min-h-[300px]"
                >
                  {activeTab === 'library' && (
                    <div className="grid sm:grid-cols-2 gap-4">
                      {[
                        { title: "React Design Patterns", author: "Addy Osmani", tag: "Frontend", emoji: "⚛️" },
                        { title: "Designing Data-Intensive Apps", author: "Martin Kleppmann", tag: "Backend", emoji: "🗄️" },
                        { title: "Clean Architecture", author: "Uncle Bob", tag: "System Design", emoji: "📐" }
                      ].map((book, i) => (
                        <div key={i} className="p-5 rounded-2xl bg-card border border-border flex gap-4 group cursor-pointer hover:border-primary/30 transition-all">
                          <div className="w-14 h-14 bg-secondary rounded-lg flex items-center justify-center text-2xl shrink-0 group-hover:scale-110 transition-transform">
                            {book.emoji}
                          </div>
                          <div>
                            <span className="text-[10px] font-mono text-primary uppercase font-bold">{book.tag}</span>
                            <h4 className="font-bold text-sm mt-1">{book.title}</h4>
                            <p className="text-[10px] text-muted-foreground mt-1">by {book.author}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === 'messages' && (
                    <div className="flex bg-card/50 backdrop-blur-xl border border-border rounded-[2.5rem] overflow-hidden shadow-2xl relative z-10 h-[75vh]">
                      
                      {/* PANEL 1: Directory (Sidebar) */}
                      <div className={`${isMobileView && activeChat ? 'hidden' : 'flex'} w-full md:w-80 border-r border-border bg-background/20 h-full flex flex-col shrink-0`}>
                        <div className="p-6 border-b border-border space-y-4">
                          <div className="flex items-center justify-between">
                            <h3 className="text-xl font-bold tracking-tight">Chats</h3>
                            <div className="flex items-center gap-2">
                              <button className="p-2 hover:bg-secondary rounded-lg transition-colors"><Filter size={16} /></button>
                              <button className="p-2 hover:bg-secondary rounded-lg transition-colors"><MessageSquare size={16} /></button>
                            </div>
                          </div>
                          <div className="relative group">
                            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
                            <input 
                              type="text"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              placeholder="Search..."
                              className="w-full bg-secondary/50 border border-border rounded-xl pl-9 pr-4 py-2.5 text-xs outline-none focus:border-primary/50 transition-all"
                            />
                          </div>
                        </div>

                        <div className="flex-1 overflow-y-auto custom-scrollbar overscroll-contain">
                          <div className="px-6 py-4 flex gap-2">
                            {['all', 'unread'].map(f => (
                              <button 
                                key={f}
                                onClick={() => setMsgFilter(f)}
                                className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all ${msgFilter === f ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' : 'bg-secondary/50 text-muted-foreground hover:bg-secondary'}`}
                              >
                                {f}
                              </button>
                            ))}
                          </div>

                          <div className="flex flex-col">
                            <button 
                              onClick={() => setActiveChat('admin')}
                              className={`px-6 py-4 text-left transition-all flex items-center gap-4 relative ${activeChat === 'admin' ? 'bg-primary/5' : 'hover:bg-secondary/30'}`}
                            >
                              {activeChat === 'admin' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary shadow-[0_0_15px_rgba(var(--primary-rgb),0.5)]" />}
                              <div className="relative shrink-0">
                                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary/20 to-accent/20 flex items-center justify-center border border-primary/20">
                                  <Shield size={20} className="text-primary" />
                                </div>
                                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-4 border-card rounded-full" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-baseline mb-1">
                                  <span className="text-sm font-bold truncate">Support Team</span>
                                  <span className="text-[9px] text-muted-foreground">Live</span>
                                </div>
                                <div className="text-[11px] text-muted-foreground truncate opacity-60 italic">Astryx Official encrypted channel</div>
                              </div>
                            </button>

                            {allMembers.filter(m => m.name.toLowerCase().includes(searchQuery.toLowerCase())).map(m => (
                              <button 
                                key={m.member_id}
                                onClick={() => setActiveChat(m.member_id)}
                                className={`px-6 py-4 text-left transition-all flex items-center gap-4 relative ${activeChat === m.member_id ? 'bg-primary/5' : 'hover:bg-secondary/30'}`}
                              >
                                {activeChat === m.member_id && <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary shadow-[0_0_15px_rgba(var(--primary-rgb),0.5)]" />}
                                <div className="relative shrink-0">
                                  <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center text-lg font-bold border border-border group-hover:border-primary/40 transition-colors uppercase">
                                    {m.name.charAt(0)}
                                  </div>
                                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-secondary border-4 border-card rounded-full" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex justify-between items-baseline mb-1">
                                    <span className="text-sm font-bold truncate">{m.name}</span>
                                    <span className="text-[9px] text-muted-foreground uppercase">{m.role}</span>
                                  </div>
                                  <div className="text-[11px] text-muted-foreground truncate opacity-60">Click to start conversation</div>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* PANEL 2: Chat Theater */}
                      <div className={`${isMobileView && !activeChat ? 'hidden' : 'flex'} flex-1 flex flex-col bg-background/5 h-full relative`}>
                        {/* Header */}
                        <div className="px-8 py-5 border-b border-border flex items-center justify-between bg-background/40 backdrop-blur-xl sticky top-0 z-30">
                          <div className="flex items-center gap-4">
                            {isMobileView && (
                              <button onClick={() => setActiveChat(null)} className="p-2 -ml-2 hover:bg-secondary rounded-xl transition-all active:scale-90"><ChevronLeft size={24} className="text-primary" /></button>
                            )}
                            <div className="relative">
                              <div className="w-11 h-11 rounded-2xl bg-secondary/80 flex items-center justify-center text-lg font-bold border border-border shadow-sm uppercase">
                                {activeChat === 'admin' ? 'A' : allMembers.find(m => m.member_id === activeChat)?.name?.charAt(0) || 'D'}
                              </div>
                              <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-green-500 border-2 border-background rounded-full shadow-[0_0_10px_rgba(34,197,94,0.4)]" />
                            </div>
                            <div>
                              <h4 className="text-[15px] font-bold tracking-tight">
                                {activeChat === 'admin' ? 'Astryx Support' : allMembers.find(m => m.member_id === activeChat)?.name || 'Direct Chat'}
                              </h4>
                              <div className="text-[10px] text-green-500 font-bold uppercase tracking-wider">Active Now</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                             {!isMobileView && <button className="p-2.5 hover:bg-secondary rounded-xl transition-colors text-muted-foreground"><Search size={18} /></button>}
                             <button onClick={() => setShowProfile(!showProfile)} className={`p-2.5 hover:bg-secondary rounded-xl transition-colors ${showProfile ? 'text-primary bg-primary/5' : 'text-muted-foreground'}`}><Info size={18} /></button>
                             <button className="p-2.5 hover:bg-secondary rounded-xl transition-colors text-muted-foreground"><MoreVertical size={18} /></button>
                          </div>
                        </div>

                        {/* Messages Area */}
                        <div 
                          ref={chatContainerRef}
                          onScroll={handleScroll}
                          className="flex-1 overflow-y-auto overscroll-contain touch-pan-y min-h-0 p-8 custom-scrollbar bg-[radial-gradient(circle_at_top_right,rgba(var(--primary-rgb),0.02),transparent)]"
                        >
                          {messages.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-30">
                               <div className="w-24 h-24 rounded-3xl border-2 border-dashed border-foreground/20 flex items-center justify-center">
                                 <MessageSquare size={40} />
                               </div>
                               <div>
                                 <p className="text-sm font-bold uppercase tracking-widest">Secured Channel</p>
                                 <p className="text-[10px] opacity-60">End-to-End Encryption Enabled</p>
                               </div>
                            </div>
                          ) : (
                            <div className="space-y-8">
                              {Object.entries(groupMessages(messages.filter(m => 
                                (m.sender_id === member.member_id && m.receiver_id === activeChat) ||
                                (m.sender_id === activeChat && m.receiver_id === member.member_id) ||
                                (activeChat === 'admin' && m.receiver_id === 'admin' && m.sender_id === member.member_id) ||
                                (activeChat === 'admin' && m.sender_id === 'admin' && m.receiver_id === member.member_id)
                              ))).map(([dateLabel, msgs]) => (
                                <div key={dateLabel} className="space-y-4">
                                  <div className="flex items-center justify-center">
                                    <span className="px-4 py-1 rounded-full bg-secondary/50 text-[10px] font-bold text-muted-foreground uppercase tracking-widest border border-border/50">
                                      {dateLabel}
                                    </span>
                                  </div>
                                  {msgs.map((m, i) => {
                                    const isOwn = m.sender_id === member.member_id;
                                    return (
                                      <motion.div 
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        key={m.id} 
                                        className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                                      >
                                        <div className={`group relative max-w-[75%] px-5 py-3 rounded-2xl text-[13px] leading-relaxed transition-all hover:shadow-lg ${isOwn ? 'bg-primary text-primary-foreground rounded-tr-none shadow-primary/10' : 'bg-secondary border border-border text-foreground rounded-tl-none'}`}>
                                          {messageCrypto.decrypt(m.content)}
                                          <div className={`flex items-center gap-2 mt-1.5 opacity-60 text-[8px] font-bold uppercase tracking-tighter ${isOwn ? 'justify-end' : 'justify-start'}`}>
                                            {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            {isOwn && (
                                              m.is_read ? <CheckCheck size={10} className="text-primary-foreground" /> : <Check size={10} />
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
                        <div className="p-6 bg-background/40 backdrop-blur-md border-t border-border">
                          <form onSubmit={sendMessage} className="flex items-end gap-3 max-w-6xl mx-auto">
                            <div className="flex items-center gap-2 mb-1.5">
                              <button type="button" className="p-2.5 hover:bg-secondary rounded-xl transition-colors text-muted-foreground hover:text-primary"><Smile size={20} /></button>
                              <button type="button" className="p-2.5 hover:bg-secondary rounded-xl transition-colors text-muted-foreground hover:text-primary"><Paperclip size={20} /></button>
                            </div>
                            <div className="flex-1 relative group">
                              <textarea 
                                value={newMessage}
                                onChange={e => setNewMessage(e.target.value)}
                                onKeyDown={e => {
                                  if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    sendMessage(e as any);
                                  }
                                }}
                                placeholder="Type a message..."
                                rows={1}
                                className="w-full bg-secondary/60 border border-border rounded-2xl px-6 py-3.5 text-sm outline-none focus:border-primary/50 focus:bg-background transition-all resize-none custom-scrollbar max-h-32"
                              />
                            </div>
                            <button 
                              disabled={isSending || !newMessage.trim()}
                              className="p-4 bg-primary text-primary-foreground rounded-2xl shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-30 mb-0.5"
                            >
                              {isSending ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
                            </button>
                          </form>
                        </div>
                      </div>

                      {/* PANEL 3: Intelligence (Profile Info) */}
                      <AnimatePresence>
                        {showProfile && !isMobileView && (
                          <motion.div 
                            initial={{ width: 0, opacity: 0 }}
                            animate={{ width: 320, opacity: 1 }}
                            exit={{ width: 0, opacity: 0 }}
                            className="border-l border-border bg-background/30 h-full flex flex-col shrink-0 overflow-hidden"
                          >
                            <div className="p-8 flex flex-col items-center text-center space-y-6">
                              <div className="w-32 h-32 rounded-[2.5rem] bg-secondary flex items-center justify-center text-4xl font-bold border-4 border-background shadow-2xl relative">
                                {activeChat === 'admin' ? <Shield size={48} className="text-primary" /> : allMembers.find(m => m.member_id === activeChat)?.name?.charAt(0)}
                                <div className="absolute bottom-2 right-2 w-6 h-6 bg-green-500 border-4 border-background rounded-full" />
                              </div>
                              <div>
                                <h3 className="text-xl font-bold tracking-tight">
                                  {activeChat === 'admin' ? 'Astryx Support' : allMembers.find(m => m.member_id === activeChat)?.name}
                                </h3>
                                <p className="text-xs text-muted-foreground mt-1 uppercase font-bold tracking-widest">
                                  {activeChat === 'admin' ? 'Verified Official' : allMembers.find(m => m.member_id === activeChat)?.role}
                                </p>
                              </div>

                              <div className="w-full space-y-3 pt-6">
                                <div className="p-4 rounded-2xl bg-secondary/50 border border-border/50 text-left">
                                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">Security Status</p>
                                  <div className="flex items-center gap-2 text-green-500">
                                    <Shield size={14} />
                                    <span className="text-xs font-bold">End-to-End Encrypted</span>
                                  </div>
                                </div>
                                <div className="p-4 rounded-2xl bg-secondary/50 border border-border/50 text-left">
                                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">Member ID</p>
                                  <p className="text-xs font-mono opacity-60 truncate">{activeChat}</p>
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex-1 px-8 overflow-y-auto custom-scrollbar">
                               <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-4">Shared Media</p>
                               <div className="grid grid-cols-3 gap-2 pb-8">
                                 {[1,2,3,4,5,6].map(i => (
                                   <div key={i} className="aspect-square rounded-xl bg-secondary/40 border border-border/50 flex items-center justify-center opacity-40">
                                      <Paperclip size={16} />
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
                    <div className="space-y-4">
                      {availableEvents.length === 0 ? (
                        <div className="py-20 text-center border-2 border-dashed border-border rounded-3xl opacity-50">
                          <p className="text-xs font-mono uppercase">No active events found</p>
                        </div>
                      ) : (
                        availableEvents.map((event) => (
                          <div key={event.id} className="p-6 rounded-2xl bg-card border border-border flex flex-col md:flex-row md:items-center justify-between gap-6 group hover:border-primary/30 transition-all overflow-hidden relative">
                            {event.banner_url && (
                              <div className="absolute top-0 right-0 w-32 h-full opacity-5 pointer-events-none">
                                <img src={event.banner_url} alt="" className="w-full h-full object-cover grayscale" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <h4 className="font-bold text-lg mb-2 group-hover:text-primary transition-colors">{event.title}</h4>
                              <div className="flex flex-wrap gap-4 text-[10px] font-mono text-muted-foreground uppercase">
                                <span className="flex items-center gap-1.5"><Calendar size={12} className="text-primary" /> {event.event_date || 'TBA'}</span>
                                <span className="flex items-center gap-1.5"><MapPin size={12} className="text-primary" /> {event.event_location || 'TBA'}</span>
                                <span className="flex items-center gap-1.5 text-primary font-bold">{event.registration_fee}</span>
                              </div>
                              <p className="text-[11px] text-muted-foreground mt-3 line-clamp-2">{event.description}</p>
                            </div>
                            <div className="flex gap-3 shrink-0">
                              <Link 
                                to={`/hackathon-register?event=${event.slug}`}
                                className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-[10px] font-bold uppercase tracking-widest shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all"
                              >
                                Register Now
                              </Link>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </section>
          </div>

          {/* Sidebar Area */}
          <div className="space-y-10">
            {/* Notifications */}
            <section>
              <h2 className="text-sm font-mono font-bold uppercase tracking-widest text-primary mb-6 flex items-center gap-2">
                <Bell size={16} /> Notifications
              </h2>
              <div className="space-y-3">
                {isLoading ? (
                  <div className="py-10 flex justify-center"><Loader2 className="animate-spin text-muted-foreground" size={20} /></div>
                ) : notifs.length === 0 ? (
                  <div className="p-6 rounded-2xl border-2 border-dashed border-border text-center text-[10px] font-mono text-muted-foreground uppercase">
                    No new messages
                  </div>
                ) : (
                  notifs.map((n, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="p-4 rounded-xl bg-card border border-border border-l-4 border-l-primary"
                    >
                      <div className="text-[10px] font-mono text-muted-foreground mb-1">{new Date(n.created_at).toLocaleDateString()}</div>
                      <p className="text-xs leading-relaxed">{n.content}</p>
                    </motion.div>
                  ))
                )}
              </div>
            </section>

            {/* Profile Summary */}
            <section className="p-6 rounded-2xl bg-card border border-border">
              <h3 className="text-sm font-bold mb-4">Account Overview</h3>
              <div className="space-y-4 text-xs">
                <div className="flex justify-between py-2 border-b border-border">
                  <span className="text-muted-foreground">Name</span>
                  <span className="font-bold">{member.name}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-border">
                  <span className="text-muted-foreground">Member ID</span>
                  <span className="font-mono text-primary">{member.member_id}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-border">
                  <span className="text-muted-foreground">Joined</span>
                  <span className="font-bold">2026 Batch</span>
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
