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
  Search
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
  
  // Messaging States
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [activeChat, setActiveChat] = useState('admin');
  const [allMembers, setAllMembers] = useState<any[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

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
                    <div className="grid lg:grid-cols-3 gap-0 h-[75vh] min-h-[500px] bg-card/50 backdrop-blur-xl border border-border rounded-[2.5rem] overflow-hidden shadow-2xl relative z-10">
                      {/* Chat Sidebar (Independent Scroll & Isolated from Page) */}
                      <div className="border-r border-border bg-background/20 h-full overflow-y-auto overscroll-contain custom-scrollbar relative z-10 flex flex-col">
                        <div className="p-8 border-b border-border bg-background/10 backdrop-blur-sm sticky top-0 z-20 space-y-4">
                          <div className="flex items-center justify-between">
                            <h3 className="text-lg font-bold tracking-tight">Messages</h3>
                            <Users size={18} className="text-muted-foreground cursor-pointer hover:text-primary transition-colors" />
                          </div>
                          
                          {/* Search Bar */}
                          <div className="relative group">
                            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
                            <input 
                              type="text"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              placeholder="Search people..."
                              className="w-full bg-secondary/50 border border-border rounded-xl pl-9 pr-4 py-2 text-[11px] outline-none focus:border-primary/50 transition-all"
                            />
                          </div>
                        </div>

                        <div className="flex flex-col py-2">
                          <div className="px-8 py-2 text-[9px] font-mono font-bold text-muted-foreground uppercase tracking-widest opacity-50">Administration</div>
                          <button 
                            onClick={() => setActiveChat('admin')}
                            className={`px-8 py-5 text-left hover:bg-secondary/40 transition-all flex items-center gap-5 group relative ${activeChat === 'admin' ? 'bg-secondary/60' : ''}`}
                          >
                            {activeChat === 'admin' && <motion.div layoutId="active-chat" className="absolute left-0 top-2 bottom-2 w-1 bg-primary rounded-r-full" />}
                            <div className="relative">
                              <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-[#833ab4] via-[#fd1d1d] to-[#fcb045] p-[2px]">
                                <div className="w-full h-full rounded-full bg-card border-2 border-background flex items-center justify-center overflow-hidden">
                                  <Shield size={22} className="text-primary" />
                                </div>
                              </div>
                              <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 border-[3px] border-card rounded-full shadow-lg" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-[13px] font-bold truncate group-hover:text-primary transition-colors">Support Team</div>
                              <div className="text-[10px] text-muted-foreground truncate font-medium uppercase tracking-tight">Astryx Official</div>
                            </div>
                          </button>
                          
                          <div className="px-8 py-4 mt-2 text-[9px] font-mono font-bold text-muted-foreground uppercase tracking-widest opacity-50 border-t border-border/50">Contacts</div>
                          {allMembers.filter(m => m.name.toLowerCase().includes(searchQuery.toLowerCase())).map(m => (
                            <button 
                              key={m.member_id}
                              onClick={() => setActiveChat(m.member_id)}
                              className={`px-8 py-5 text-left hover:bg-secondary/40 transition-all flex items-center gap-5 group relative ${activeChat === m.member_id ? 'bg-secondary/60' : ''}`}
                            >
                              {activeChat === m.member_id && <motion.div layoutId="active-chat" className="absolute left-0 top-2 bottom-2 w-1 bg-primary rounded-r-full" />}
                              <div className="relative">
                                <div className="w-14 h-14 rounded-full bg-secondary/80 flex items-center justify-center text-xl font-bold uppercase overflow-hidden border border-border group-hover:border-primary/40 transition-colors">
                                  {m.name.charAt(0)}
                                </div>
                                <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 border-[3px] border-card rounded-full shadow-lg" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-[13px] font-bold truncate group-hover:text-primary transition-colors">{m.name}</div>
                                <div className="text-[10px] text-muted-foreground truncate uppercase font-mono tracking-tighter opacity-60">{m.member_id}</div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Chat Window */}
                      <div className="lg:col-span-2 flex flex-col h-full bg-background/5">
                        {/* Header */}
                        <div className="px-8 py-5 border-b border-border flex items-center gap-5 bg-background/40 backdrop-blur-xl sticky top-0 z-20">
                           <div className="w-12 h-12 rounded-full bg-secondary/80 flex items-center justify-center text-xl font-bold border border-border shadow-sm">
                             {activeChat === 'admin' ? 'A' : allMembers.find(m => m.member_id === activeChat)?.name?.charAt(0) || 'D'}
                           </div>
                           <div>
                             <h4 className="text-[15px] font-bold leading-none mb-1.5 tracking-tight">
                               {activeChat === 'admin' ? 'Astryx Support' : allMembers.find(m => m.member_id === activeChat)?.name || 'Direct Chat'}
                             </h4>
                             <div className="flex items-center gap-2">
                               <span className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
                               <span className="text-[10px] text-green-500 font-bold uppercase tracking-widest">Active now</span>
                             </div>
                           </div>
                        </div>

                        {/* Messages Area (Isolated Scroll & Isolated from Page) */}
                        <div className="flex-1 overflow-y-auto overscroll-contain min-h-0 p-8 space-y-4 custom-scrollbar bg-[radial-gradient(circle_at_top_right,rgba(var(--primary-rgb),0.03),transparent)]">
                          {messages.filter(m => 
                            (m.sender_id === member.member_id && m.receiver_id === activeChat) ||
                            (m.sender_id === activeChat && m.receiver_id === member.member_id) ||
                            (activeChat === 'admin' && m.receiver_id === 'admin' && m.sender_id === member.member_id) ||
                            (activeChat === 'admin' && m.sender_id === 'admin' && m.receiver_id === member.member_id)
                          ).length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-20">
                               <div className="w-20 h-20 rounded-full border-2 border-dashed border-foreground/30 flex items-center justify-center">
                                 <MessageSquare size={32} />
                               </div>
                               <p className="text-xs font-mono uppercase tracking-[0.2em] font-bold">Encrypted Channel Established</p>
                            </div>
                          ) : (
                            messages.filter(m => 
                              (m.sender_id === member.member_id && m.receiver_id === activeChat) ||
                              (m.sender_id === activeChat && m.receiver_id === member.member_id) ||
                              (activeChat === 'admin' && m.receiver_id === 'admin' && m.sender_id === member.member_id) ||
                              (activeChat === 'admin' && m.sender_id === 'admin' && m.receiver_id === member.member_id)
                            ).map((m, i) => {
                              const isOwn = m.sender_id === member.member_id;
                              return (
                                <motion.div 
                                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  key={m.id} 
                                  className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                                >
                                  <div className={`max-w-[80%] px-5 py-3 rounded-[1.5rem] text-[13px] leading-relaxed relative group ${isOwn ? 'bg-gradient-to-br from-primary via-primary to-accent text-primary-foreground rounded-br-none shadow-xl shadow-primary/10' : 'bg-secondary border border-border text-foreground rounded-tl-none'}`}>
                                    {messageCrypto.decrypt(m.content)}
                                    <div className={`text-[8px] mt-1.5 opacity-50 font-bold tracking-widest uppercase ${isOwn ? 'text-right' : 'text-left'}`}>
                                      {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </div>
                                    <div className={`absolute bottom-0 ${isOwn ? '-right-1 border-l-primary' : '-left-1 border-r-secondary'} w-2 h-2`} />
                                  </div>
                                </motion.div>
                              );
                            })
                          )}
                          <div ref={messagesEndRef} />
                        </div>

                        {/* Input Area */}
                        <div className="p-8 bg-background/40 backdrop-blur-md border-t border-border">
                          <form onSubmit={sendMessage} className="relative flex items-center gap-4">
                            <div className="flex-1 relative group">
                              <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-accent/10 rounded-full blur-md opacity-0 group-focus-within:opacity-100 transition-opacity" />
                              <input 
                                type="text"
                                value={newMessage}
                                onChange={e => setNewMessage(e.target.value)}
                                placeholder="Message..."
                                className="w-full bg-secondary/80 border border-border rounded-full px-8 py-4 text-sm outline-none focus:border-primary/50 focus:bg-background transition-all pr-14 shadow-inner relative z-10"
                              />
                              <div className="absolute right-6 top-1/2 -translate-y-1/2 flex items-center gap-3 text-muted-foreground z-20">
                                <Rocket size={18} className="cursor-pointer hover:text-primary transition-colors opacity-40 hover:opacity-100" />
                              </div>
                            </div>
                            <button 
                              disabled={isSending || !newMessage.trim()}
                              className="p-4 bg-primary text-primary-foreground rounded-full shadow-lg shadow-primary/20 hover:scale-110 active:scale-95 transition-all disabled:opacity-30 disabled:scale-100 relative z-10"
                            >
                              {isSending ? <Loader2 size={22} className="animate-spin" /> : <Send size={22} />}
                            </button>
                          </form>
                        </div>
                      </div>
                    </div>
                  )}


                  {activeTab === 'events' && (
                    <div className="space-y-4">
                      {[
                        { title: "System Design Workshop", date: "Apr 22, 2026", loc: "Lab 4", tag: "Technical" },
                        { title: "Team Bonding Session", date: "Apr 25, 2026", loc: "Garden Area", tag: "Social" }
                      ].map((event, i) => (
                        <div key={i} className="p-6 rounded-2xl bg-card border border-border flex items-center justify-between gap-6 group hover:border-primary/30 transition-all">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-sm mb-2">{event.title}</h4>
                            <div className="flex gap-4 text-[10px] font-mono text-muted-foreground">
                              <span className="flex items-center gap-1.5"><Calendar size={12} /> {event.date}</span>
                              <span className="flex items-center gap-1.5"><MapPin size={12} /> {event.loc}</span>
                            </div>
                          </div>
                          <span className="px-3 py-1 rounded-full bg-accent/10 border border-accent/20 text-accent text-[10px] font-bold shrink-0">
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
