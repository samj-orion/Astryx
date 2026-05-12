import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  FileText, 
  ChevronLeft, 
  Save, 
  Rocket, 
  Trash2, 
  Eye, 
  X, 
  Bold, 
  Italic, 
  Underline, 
  Strikethrough, 
  Type, 
  Quote, 
  Link as LinkIcon, 
  Code,
  List,
  ListOrdered,
  Plus,
  Loader2,
  AlertCircle,
  CheckCircle2,
  User
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import DOMPurify from 'dompurify';

const EMOJIS = ['📝','🚀','💡','🤖','🌐','🔥','⚡','🛠','🎯','📊','🧠','🔬','📡','🎮','🧩','🌟','💻','🔐','📱','🏆'];

import { supabase } from '@/integrations/supabase/client';
import { secureStorage } from '@/utils/storage';

import { useSecuritySession } from '@/hooks/useSecuritySession';

interface Member {
  member_id: string;
  name: string;
  can_write_post: boolean;
}

interface Post {
  id: string;
  title: string;
  content: string;
  summary?: string;
  cover_emoji?: string;
  tags?: string;
  published: number;
  author_id: string;
  author_name: string;
  created_at: string;
  updated_at?: string;
}

const WriteBlog = () => {
  const navigate = useNavigate();
  useSecuritySession(false, 'club_member', '/member-login', 'club_members');
  const editorRef = useRef<HTMLDivElement>(null);
  
  const [member, setMember] = useState<Member | null>(null);
  const [postId, setPostId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [tags, setTags] = useState('');
  const [selectedEmoji, setSelectedEmoji] = useState('📝');
  const [isPublished, setIsPublished] = useState(false);
  const [myPosts, setMyPosts] = useState<Post[]>([]);
  
  const [isSaving, setIsSaving] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [alert, setAlert] = useState<{ msg: string, type: 'error' | 'success' } | null>(null);

  const loadMyPosts = useCallback(async (id: string) => {
    try {
      const { data } = await supabase
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (data) setMyPosts(data as any);
    } catch(e) {
      // Silent catch for post loading
    }
  }, []);

  const checkPermission = useCallback(async (id: string) => {
    try {
      const { data } = await supabase
        .from('club_members')
        .select('can_write_post')
        .eq('member_id', id)
        .single();
      
      if (data && data.can_write_post) {
        loadMyPosts(id);
      } else {
        navigate('/member-dashboard');
      }
    } catch(e) {
      // Silent catch for permission check
    }
  }, [navigate, loadMyPosts]);

  useEffect(() => {
    const m = secureStorage.getItem('club_member') as Member | null;
    if (!m) {
      navigate('/member-login');
      return;
    }
    setMember(m);
    checkPermission(m.member_id);
  }, [navigate, checkPermission]);

  const showAlert = (msg: string, type: 'error' | 'success' = 'error') => {
    setAlert({ msg, type });
    setTimeout(() => setAlert(null), 5000);
  };

  const handleSave = async (forcePublish = false) => {
    const content = editorRef.current?.innerHTML || '';

    if (!title) return showAlert('Please enter a title before saving.');
    if (!content || content === '<p>Start writing your blog post here…</p>') return showAlert('Please write some content before saving.');

    setIsSaving(true);
    try {
      const postData = {
        title,
        summary,
        content: DOMPurify.sanitize(content),
        tags,
        cover_emoji: selectedEmoji,
        author_name: member?.name || 'Unknown'
      };

      let error;
      if (postId) {
        const { error: err } = await supabase
          .from('posts')
          .update(postData)
          .eq('id', postId);
        error = err;
      } else {
        const { data, error: err } = await supabase
          .from('posts')
          .insert([postData])
          .select()
          .single();
        if (data) setPostId(data.id);
        error = err;
      }

      if (error) throw error;

      showAlert(forcePublish ? '🚀 Post published successfully!' : '💾 Draft saved!', 'success');
      if (member) loadMyPosts(member.member_id);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Unknown error';
      showAlert('Failed to save post: ' + message);
    } finally {
      setIsSaving(false);
    }
  };

  const deletePost = async () => {
    if (!postId) return;
    if (!confirm('Are you sure you want to delete this post? This cannot be undone.')) return;
    try {
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', postId);
      
      if (error) throw error;
      newPost();
      showAlert('Post deleted.', 'success');
      loadMyPosts(member.member_id);
    } catch(e) {
      // Silent catch for delete
    }
  };

  const newPost = () => {
    setPostId(null);
    setIsPublished(false);
    setSelectedEmoji('📝');
    setTitle('');
    setSummary('');
    setTags('');
    if (editorRef.current) editorRef.current.innerHTML = '<p>Start writing your blog post here…</p>';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const editPost = (post: Post) => {
    setPostId(post.id);
    setSelectedEmoji(post.cover_emoji || '📝');
    setIsPublished(post.published == 1);
    setTitle(post.title);
    setSummary(post.summary || '');
    setTags(post.tags || '');
    if (editorRef.current) editorRef.current.innerHTML = post.content;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const fmt = (cmd: string, val: string | undefined = undefined) => {
    document.execCommand(cmd, false, val);
    editorRef.current?.focus();
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-body selection:bg-primary/30 relative overflow-x-hidden">
      {/* ── BACKGROUND VISUALS ── */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 grid-bg-premium opacity-20"></div>
        <div className="absolute top-[-300px] left-[-300px] w-[800px] h-[800px] bg-primary/5 rounded-full blur-[150px] animate-pulse-glow"></div>
        <div className="absolute bottom-[-300px] right-[-300px] w-[800px] h-[800px] bg-accent/5 rounded-full blur-[150px] animate-float"></div>
      </div>

      <nav className="fixed top-0 left-0 right-0 z-[100] border-b border-white/5 bg-background/60 backdrop-blur-2xl">
        <div className="max-w-[1600px] mx-auto px-10 h-24 flex items-center justify-between">
          <Link to="/" className="text-3xl font-mono font-black tracking-tighter text-white">
            ASTRYX<span className="text-primary">.</span>
          </Link>
          <Link to="/member-dashboard" className="flex items-center gap-4 px-6 py-2 rounded-xl border border-white/5 text-[9px] font-black uppercase tracking-widest text-white/40 hover:text-primary hover:bg-primary/5 transition-all">
            <ChevronLeft size={16} /> Exit to Nexus
          </Link>
        </div>
      </nav>

      <main className="relative z-10 max-w-[1600px] mx-auto px-10 pt-36 pb-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-12 mb-20">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-3 px-5 py-2 rounded-full border border-primary/30 bg-primary/5 font-black text-[9px] uppercase tracking-[0.3em] text-primary">
              <FileText size={14} className="fill-primary" /> Intelligence Broadcasting
            </div>
            <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-white leading-none">
              Cipher <span className="gradient-text-premium">Archive</span> Editor
            </h1>
            <p className="text-xl text-white/30 font-light max-w-xl leading-relaxed">Compose and transmit high-fidelity documentation to the global syndicate network.</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-[1fr_400px] gap-16 items-start">
          
          {/* Main Editor */}
          <div className="space-y-12">
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-panel rounded-[4rem] p-12 md:p-16 relative overflow-hidden group"
            >
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent"></div>
              
              <AnimatePresence>
                {alert && (
                  <motion.div 
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className={`mb-12 p-6 rounded-2xl flex items-center gap-4 text-sm font-bold border ${alert.type === 'success' ? 'bg-primary/5 border-primary/20 text-primary' : 'bg-destructive/5 border border-destructive/20 text-destructive'}`}
                  >
                    {alert.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                    <span className="uppercase tracking-widest">{alert.msg}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="space-y-12">
                <div className="space-y-4">
                  <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Codename / Title *</label>
                  <input 
                    type="text" 
                    placeholder="ENTER ARCHIVE DESIGNATION…"
                    className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] px-8 py-6 outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all text-3xl font-black tracking-tighter text-white placeholder:text-white/5 uppercase"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-10">
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Executive Summary</label>
                    <textarea 
                      placeholder="Brief operational overview…"
                      rows={3}
                      className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] px-8 py-6 outline-none focus:border-primary/50 transition-all text-sm leading-relaxed text-white placeholder:text-white/5 custom-scrollbar"
                      value={summary}
                      onChange={e => setSummary(e.target.value)}
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Metadata Tags (CSV)</label>
                    <input 
                      type="text" 
                      placeholder="AI, CYBER, QUANTUM…"
                      className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] px-8 py-6 outline-none focus:border-primary/50 transition-all text-[11px] font-black uppercase tracking-[0.2em] text-primary placeholder:text-white/5"
                      value={tags}
                      onChange={e => setTags(e.target.value)}
                    />
                    <div className="flex flex-wrap gap-2 mt-4 px-2">
                      {tags.split(',').filter(t => t.trim()).map((t, idx) => (
                        <span key={idx} className="px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-[8px] font-black text-primary uppercase tracking-widest">{t.trim()}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Toolbar */}
                <div className="space-y-4">
                  <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Core Intelligence content *</label>
                  <div className="rounded-[2.5rem] border border-white/10 overflow-hidden bg-white/[0.02] backdrop-blur-xl group-focus-within:border-primary/30 transition-all">
                    <div className="flex flex-wrap items-center gap-2 p-4 bg-white/5 border-b border-white/5">
                      <div className="flex items-center gap-1 bg-black/20 p-1.5 rounded-xl border border-white/5">
                        <button onClick={() => fmt('bold')} className="p-2.5 rounded-lg hover:bg-primary/20 hover:text-primary transition-all text-white/40" title="Bold"><Bold size={16} /></button>
                        <button onClick={() => fmt('italic')} className="p-2.5 rounded-lg hover:bg-primary/20 hover:text-primary transition-all text-white/40" title="Italic"><Italic size={16} /></button>
                        <button onClick={() => fmt('underline')} className="p-2.5 rounded-lg hover:bg-primary/20 hover:text-primary transition-all text-white/40" title="Underline"><Underline size={16} /></button>
                      </div>
                      
                      <div className="flex items-center gap-1 bg-black/20 p-1.5 rounded-xl border border-white/5">
                        <button onClick={() => fmt('formatBlock', 'h2')} className="px-3 py-1.5 rounded-lg hover:bg-primary/20 hover:text-primary transition-all text-[10px] font-black text-white/40" title="Heading">H2</button>
                        <button onClick={() => fmt('formatBlock', 'h3')} className="px-3 py-1.5 rounded-lg hover:bg-primary/20 hover:text-primary transition-all text-[10px] font-black text-white/40" title="Sub-heading">H3</button>
                        <button onClick={() => fmt('formatBlock', 'p')} className="p-2.5 rounded-lg hover:bg-primary/20 hover:text-primary transition-all text-white/40" title="Paragraph"><Type size={16} /></button>
                      </div>

                      <div className="flex items-center gap-1 bg-black/20 p-1.5 rounded-xl border border-white/5">
                        <button onClick={() => fmt('insertUnorderedList')} className="p-2.5 rounded-lg hover:bg-primary/20 hover:text-primary transition-all text-white/40" title="Bullet List"><List size={16} /></button>
                        <button onClick={() => fmt('insertOrderedList')} className="p-2.5 rounded-lg hover:bg-primary/20 hover:text-primary transition-all text-white/40" title="Numbered List"><ListOrdered size={16} /></button>
                      </div>

                      <div className="flex items-center gap-1 bg-black/20 p-1.5 rounded-xl border border-white/5">
                        <button onClick={() => fmt('formatBlock', 'blockquote')} className="p-2.5 rounded-lg hover:bg-primary/20 hover:text-primary transition-all text-white/40" title="Quote"><Quote size={16} /></button>
                        <button onClick={() => fmt('createLink', prompt('Target URL:') || undefined)} className="p-2.5 rounded-lg hover:bg-primary/20 hover:text-primary transition-all text-white/40" title="Link"><LinkIcon size={16} /></button>
                      </div>
                      
                      <button 
                        onClick={() => setIsPreviewOpen(true)} 
                        className="ml-auto px-6 py-2.5 rounded-xl border border-primary/30 text-[9px] font-black uppercase tracking-[0.2em] text-primary hover:bg-primary hover:text-background transition-all flex items-center gap-3"
                      >
                        <Eye size={14} /> Scan Preview
                      </button>
                    </div>
                    <div 
                      ref={editorRef}
                      contentEditable 
                      className="min-h-[600px] p-12 md:p-20 outline-none prose prose-invert max-w-none text-xl leading-[1.8] text-white/70 selection:bg-primary/30 font-light"
                      onFocus={(e) => {
                        if (e.target.innerHTML === '<p>Start writing your blog post here…</p>') {
                          e.target.innerHTML = '';
                        }
                      }}
                    >
                      <p>Start writing your blog post here…</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* My Posts History */}
            <div className="glass-panel rounded-[3.5rem] p-12 md:p-16 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary/30 to-transparent"></div>
              <h2 className="text-[11px] font-black uppercase tracking-[0.5em] text-primary mb-12 flex items-center gap-4">
                <div className="w-8 h-[1px] bg-primary/30"></div>
                Transmission History
              </h2>
              <div className="grid sm:grid-cols-2 gap-8">
                {myPosts.length === 0 ? (
                  <div className="sm:col-span-2 py-24 border-2 border-dashed border-white/5 rounded-[3rem] text-center">
                    <p className="text-[10px] font-black uppercase tracking-[0.5em] text-white/10">No Archives Found</p>
                  </div>
                ) : (
                  myPosts.map((post, i) => (
                    <button 
                      key={i} 
                      onClick={() => editPost(post)}
                      className="group p-8 rounded-[2rem] bg-white/[0.01] border border-white/5 text-left hover:border-primary/30 hover:bg-white/[0.03] transition-all relative overflow-hidden"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div className="text-3xl filter grayscale group-hover:grayscale-0 transition-all">{post.cover_emoji || '📝'}</div>
                        <span className={`text-[8px] font-black uppercase tracking-[0.2em] px-2 py-1 rounded border ${post.published == 1 ? 'bg-primary/10 border-primary/20 text-primary' : 'bg-white/5 border-white/10 text-white/20'}`}>
                          {post.published == 1 ? 'PUBLISHED' : 'DRAFT'}
                        </span>
                      </div>
                      <h4 className="font-black text-lg tracking-tight text-white mb-6 uppercase line-clamp-1 group-hover:text-primary transition-colors">{post.title}</h4>
                      <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-widest text-white/10">
                        <span>{new Date(post.updated_at).toLocaleDateString()}</span>
                        <ChevronLeft size={14} className="rotate-180 group-hover:translate-x-2 transition-transform text-primary" />
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Side Settings */}
          <aside className="space-y-12 lg:sticky lg:top-36">
            <section className="glass-panel p-10 rounded-[3rem] relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent"></div>
              <h3 className="text-[11px] font-black uppercase tracking-[0.4em] text-primary mb-10 flex items-center gap-3">
                <Rocket size={16} /> Transmission Controls
              </h3>
              
              <div className="space-y-8">
                <div 
                  className="flex items-center justify-between p-6 bg-white/[0.03] rounded-[2rem] border border-white/5 cursor-pointer hover:border-primary/40 transition-all group" 
                  onClick={() => setIsPublished(!isPublished)}
                >
                  <div>
                    <div className="text-[11px] font-black uppercase text-white tracking-widest">Syndicate Feed</div>
                    <div className="text-[9px] text-white/20 font-black uppercase tracking-widest mt-1">Broadcast to main network</div>
                  </div>
                  <div className={`w-14 h-7 rounded-full relative transition-all duration-500 ${isPublished ? 'bg-primary shadow-[0_0_15px_rgba(195,100,50,0.5)]' : 'bg-white/5 border border-white/10'}`}>
                    <motion.div 
                      animate={{ x: isPublished ? 30 : 4 }}
                      className="absolute top-1 w-5 h-5 rounded-full bg-white shadow-xl" 
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <button 
                    onClick={() => handleSave(false)}
                    disabled={isSaving}
                    className="group relative w-full h-16 rounded-[1.5rem] border border-white/10 text-[10px] font-black uppercase tracking-[0.3em] text-white/40 hover:text-white hover:border-primary/50 transition-all flex items-center justify-center gap-3"
                  >
                    {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                    Cache Draft
                  </button>
                  <button 
                    onClick={() => handleSave(true)}
                    disabled={isSaving}
                    className="group relative w-full h-20 bg-white text-background font-black rounded-[1.5rem] shadow-[0_20px_50px_rgba(255,255,255,0.1)] hover:bg-primary hover:text-white hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-4 overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-primary translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
                    <div className="relative z-10 flex items-center gap-4 uppercase tracking-[0.3em] text-[11px]">
                      {isSaving ? <Loader2 className="animate-spin" size={24} /> : <Rocket size={24} />}
                      Deploy Broadcast
                    </div>
                  </button>
                  {postId && (
                    <button 
                      onClick={deletePost}
                      className="w-full py-4 rounded-xl text-destructive/40 hover:text-destructive hover:bg-destructive/5 transition-all text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-3"
                    >
                      <Trash2 size={16} /> Wipe Archive
                    </button>
                  )}
                </div>
              </div>
            </section>

            <section className="glass-panel p-10 rounded-[3rem] relative overflow-hidden text-center">
              <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 mb-8">Identification Matrix</h3>
              <div className="text-6xl mb-8 transform group-hover:scale-110 transition-transform duration-700 select-none drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
                {selectedEmoji}
              </div>
              <div className="grid grid-cols-5 gap-3">
                {EMOJIS.map(e => (
                  <button 
                    key={e} 
                    onClick={() => setSelectedEmoji(e)}
                    className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl border transition-all ${selectedEmoji === e ? 'bg-primary/20 border-primary text-primary scale-110' : 'bg-white/5 border-white/5 text-white/20 hover:border-primary/30'}`}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </section>

            <section className="glass-panel p-10 rounded-[3rem] relative overflow-hidden bg-gradient-to-br from-white/[0.02] to-transparent">
              <div className="flex items-center gap-6">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-2xl font-black text-primary shadow-[0_0_30px_rgba(195,100,50,0.2)]">
                  {member?.name?.charAt(0)}
                </div>
                <div>
                  <div className="text-sm font-black text-white uppercase tracking-tighter">{member?.name}</div>
                  <div className="text-[9px] font-black uppercase tracking-widest text-primary mt-1 opacity-50">{member?.member_id}</div>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </main>

      {/* Preview Modal */}
      <AnimatePresence>
        {isPreviewOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1000] bg-background/95 backdrop-blur-3xl overflow-y-auto pt-40 px-10 pb-40"
          >
            <div className="max-w-4xl mx-auto relative">
              <button 
                onClick={() => setIsPreviewOpen(false)}
                className="fixed top-12 right-12 w-16 h-16 rounded-full bg-white text-background flex items-center justify-center hover:bg-primary hover:text-white transition-all z-[1100] shadow-2xl"
              >
                <X size={32} />
              </button>
              
              <div className="text-9xl mb-16 text-center select-none">{selectedEmoji}</div>
              <h1 className="text-6xl md:text-8xl font-black tracking-tighter mb-12 text-center leading-[0.9] text-white uppercase">{title || 'Untitled Archive'}</h1>
              
              <div className="flex justify-center items-center gap-10 text-[10px] font-black text-white/30 uppercase tracking-[0.4em] mb-24 border-y border-white/5 py-10">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-black">{member?.name?.charAt(0)}</div>
                  <span>OPERATOR: {member?.name}</span>
                </div>
                <div className="w-2 h-2 rounded-full bg-primary/20"></div>
                <span>TRANSMITTED: {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              </div>
              
              <div 
                className="prose prose-invert prose-2xl max-w-none text-white/60 leading-[1.8] font-light"
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(editorRef.current?.innerHTML || '') }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default WriteBlog;
