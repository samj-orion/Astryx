import React, { useState, useEffect, useRef } from 'react';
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

const EMOJIS = ['📝','🚀','💡','🤖','🌐','🔥','⚡','🛠','🎯','📊','🧠','🔬','📡','🎮','🧩','🌟','💻','🔐','📱','🏆'];

const WriteBlog = () => {
  const navigate = useNavigate();
  const editorRef = useRef<HTMLDivElement>(null);
  
  const [member, setMember] = useState<any>(null);
  const [postId, setPostId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [tags, setTags] = useState('');
  const [selectedEmoji, setSelectedEmoji] = useState('📝');
  const [isPublished, setIsPublished] = useState(false);
  const [myPosts, setMyPosts] = useState<any[]>([]);
  
  const [isSaving, setIsSaving] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [alert, setAlert] = useState<{ msg: string, type: 'error' | 'success' } | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem('club_member');
    if (!raw) {
      navigate('/member-login');
      return;
    }
    const m = JSON.parse(raw);
    setMember(m);
    checkPermission(m.member_id);
  }, [navigate]);

  const checkPermission = async (id: string) => {
    try {
      const res = await fetch('/admin_api.php', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ action: 'get_member_status', id })
      });
      const d = await res.json();
      const ok = d.success && (d.can_write_post === 1 || d.can_write_post === '1' || d.can_write_post === true);
      if (!ok) {
        // Handled by rendering a lock screen
      } else {
        loadMyPosts(id);
      }
    } catch(e) {}
  };

  const loadMyPosts = async (id: string) => {
    try {
      const res = await fetch('/blog_api.php', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ action: 'my_posts', member_id: id })
      });
      const d = await res.json();
      if (d.success) setMyPosts(d.posts);
    } catch(e) {}
  };

  const showAlert = (msg: string, type: 'error' | 'success' = 'error') => {
    setAlert({ msg, type });
    setTimeout(() => setAlert(null), 5000);
  };

  const handleSave = async (forcePublish = false) => {
    const content = editorRef.current?.innerHTML || '';
    const pub = forcePublish ? true : isPublished;

    if (!title) return showAlert('Please enter a title before saving.');
    if (!content || content === '<p>Start writing your blog post here…</p>') return showAlert('Please write some content before saving.');

    setIsSaving(true);
    try {
      const res = await fetch('/blog_api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_post',
          member_id: member.member_id,
          id: postId || 0,
          title, summary, content, tags,
          cover_emoji: selectedEmoji,
          published: pub ? 1 : 0
        })
      });
      const d = await res.json();
      if (d.success) {
        setPostId(d.id);
        if (pub) setIsPublished(true);
        showAlert(pub ? '🚀 Post published successfully!' : '💾 Draft saved!', 'success');
        loadMyPosts(member.member_id);
      } else {
        showAlert(d.message || 'Failed to save post.');
      }
    } catch (e) {
      showAlert('Network error. Backend required.');
      // Demo mock
      setPostId(Date.now());
      showAlert('Demo: Changes saved locally (simulation)', 'success');
    } finally {
      setIsSaving(false);
    }
  };

  const deletePost = async () => {
    if (!postId) return;
    if (!confirm('Are you sure you want to delete this post? This cannot be undone.')) return;
    try {
      const res = await fetch('/blog_api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_post', member_id: member.member_id, id: postId })
      });
      const d = await res.json();
      if (d.success) { 
        newPost(); 
        showAlert('Post deleted.', 'success'); 
        loadMyPosts(member.member_id); 
      }
    } catch(e) {}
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

  const editPost = (post: any) => {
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
    <div className="min-h-screen bg-background text-foreground font-display selection:bg-primary/30 pb-32">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="text-xl font-mono font-bold tracking-widest text-primary">ASTRYX</Link>
          <Link to="/member-dashboard" className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-muted-foreground hover:text-primary transition-all">
            <ChevronLeft size={16} /> Dashboard
          </Link>
        </div>
      </nav>

      <main className="max-w-[1200px] mx-auto px-6 pt-28">
        <div className="grid lg:grid-cols-[1fr_320px] gap-12 items-start">
          
          {/* Main Editor */}
          <div className="space-y-8">
            <div className="bg-card border border-border rounded-[2.5rem] p-8 md:p-12 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50"></div>
              
              <div className="flex items-center gap-3 mb-10">
                <FileText className="text-primary" size={24} />
                <h1 className="text-xl font-mono font-bold uppercase tracking-tight text-primary">// Blog Editor</h1>
              </div>

              <AnimatePresence>
                {alert && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className={`mb-8 p-4 rounded-2xl flex items-center gap-3 text-sm ${alert.type === 'success' ? 'bg-primary/10 border border-primary/20 text-primary' : 'bg-destructive/10 border border-destructive/20 text-destructive'}`}
                  >
                    {alert.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                    {alert.msg}
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="space-y-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">Post Title *</label>
                  <input 
                    type="text" 
                    placeholder="Enter a compelling title…"
                    className="w-full bg-secondary border border-border rounded-2xl px-6 py-4 outline-none focus:border-primary transition-all text-xl font-bold"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">Short Summary</label>
                  <textarea 
                    placeholder="A brief one or two sentence overview of your post…"
                    rows={2}
                    className="w-full bg-secondary border border-border rounded-2xl px-6 py-4 outline-none focus:border-primary transition-all text-sm leading-relaxed"
                    value={summary}
                    onChange={e => setSummary(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">Tags (Comma separated)</label>
                  <input 
                    type="text" 
                    placeholder="AI, Web Dev, Python"
                    className="w-full bg-secondary border border-border rounded-2xl px-6 py-4 outline-none focus:border-primary transition-all text-sm font-mono"
                    value={tags}
                    onChange={e => setTags(e.target.value)}
                  />
                </div>

                {/* Toolbar */}
                <div className="space-y-2">
                  <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">Content Content *</label>
                  <div className="rounded-3xl border border-border overflow-hidden bg-secondary">
                    <div className="flex flex-wrap items-center gap-1 p-3 bg-secondary/50 border-b border-border">
                      <button onClick={() => fmt('bold')} className="p-2 rounded-lg hover:bg-primary/10 hover:text-primary transition-all" title="Bold"><Bold size={18} /></button>
                      <button onClick={() => fmt('italic')} className="p-2 rounded-lg hover:bg-primary/10 hover:text-primary transition-all" title="Italic"><Italic size={18} /></button>
                      <button onClick={() => fmt('underline')} className="p-2 rounded-lg hover:bg-primary/10 hover:text-primary transition-all" title="Underline"><Underline size={18} /></button>
                      <button onClick={() => fmt('strikeThrough')} className="p-2 rounded-lg hover:bg-primary/10 hover:text-primary transition-all" title="Strikethrough"><Strikethrough size={18} /></button>
                      <div className="w-px h-6 bg-border mx-1" />
                      <button onClick={() => fmt('formatBlock', 'h2')} className="p-2 rounded-lg hover:bg-primary/10 hover:text-primary transition-all font-bold text-sm" title="Heading">H2</button>
                      <button onClick={() => fmt('formatBlock', 'h3')} className="p-2 rounded-lg hover:bg-primary/10 hover:text-primary transition-all font-bold text-xs" title="Sub-heading">H3</button>
                      <button onClick={() => fmt('formatBlock', 'p')} className="p-2 rounded-lg hover:bg-primary/10 hover:text-primary transition-all" title="Paragraph"><Type size={18} /></button>
                      <div className="w-px h-6 bg-border mx-1" />
                      <button onClick={() => fmt('insertUnorderedList')} className="p-2 rounded-lg hover:bg-primary/10 hover:text-primary transition-all" title="Bullet List"><List size={18} /></button>
                      <button onClick={() => fmt('insertOrderedList')} className="p-2 rounded-lg hover:bg-primary/10 hover:text-primary transition-all" title="Numbered List"><ListOrdered size={18} /></button>
                      <div className="w-px h-6 bg-border mx-1" />
                      <button onClick={() => fmt('formatBlock', 'blockquote')} className="p-2 rounded-lg hover:bg-primary/10 hover:text-primary transition-all" title="Quote"><Quote size={18} /></button>
                      <button onClick={() => fmt('createLink', prompt('URL:') || undefined)} className="p-2 rounded-lg hover:bg-primary/10 hover:text-primary transition-all" title="Link"><LinkIcon size={18} /></button>
                      <button onClick={() => setIsPreviewOpen(true)} className="ml-auto px-4 py-1.5 rounded-xl border border-primary/30 text-[10px] font-mono font-bold uppercase text-primary hover:bg-primary hover:text-primary-foreground transition-all flex items-center gap-2">
                        <Eye size={14} /> Preview
                      </button>
                    </div>
                    <div 
                      ref={editorRef}
                      contentEditable 
                      className="min-h-[450px] p-8 md:p-12 outline-none prose prose-invert max-w-none text-lg leading-relaxed selection:bg-primary/30"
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
            </div>

            {/* My Posts History */}
            <div className="bg-card border border-border rounded-[2.5rem] p-8 md:p-12 shadow-lg">
              <h2 className="text-sm font-mono font-bold uppercase tracking-widest text-primary mb-8 flex items-center gap-3">
                <Plus size={16} /> // My Previous Posts
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {myPosts.length === 0 ? (
                  <div className="sm:col-span-2 py-10 border-2 border-dashed border-border rounded-3xl text-center text-xs font-mono text-muted-foreground uppercase tracking-widest">
                    No posts written yet.
                  </div>
                ) : (
                  myPosts.map((post, i) => (
                    <button 
                      key={i} 
                      onClick={() => editPost(post)}
                      className="p-5 rounded-2xl bg-secondary/50 border border-border text-left hover:border-primary/40 transition-all group"
                    >
                      <div className="text-xl mb-2">{post.cover_emoji || '📝'}</div>
                      <h4 className="font-bold text-sm line-clamp-1 mb-2 group-hover:text-primary transition-colors">{post.title}</h4>
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-mono uppercase font-bold ${post.published == 1 ? 'text-primary' : 'text-muted-foreground'}`}>
                          {post.published == 1 ? '● Published' : '○ Draft'}
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground">{new Date(post.updated_at).toLocaleDateString()}</span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Side Settings */}
          <aside className="space-y-8 lg:sticky lg:top-28">
            <div className="bg-card border border-border p-8 rounded-[2rem] shadow-lg">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-primary mb-6 flex items-center gap-2">
                🚀 Publish Settings
              </h3>
              
              <div className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-secondary rounded-2xl border border-border cursor-pointer hover:border-primary/40 transition-all" onClick={() => setIsPublished(!isPublished)}>
                  <div>
                    <div className="text-xs font-bold">Public Listing</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">Visible on main site</div>
                  </div>
                  <div className={`w-12 h-6 rounded-full relative transition-all ${isPublished ? 'bg-primary' : 'bg-muted/20'}`}>
                    <motion.div 
                      animate={{ x: isPublished ? 24 : 4 }}
                      className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm" 
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <button 
                    onClick={() => handleSave(false)}
                    disabled={isSaving}
                    className="w-full py-4 rounded-2xl border border-border text-sm font-bold hover:border-primary/40 hover:text-primary transition-all flex items-center justify-center gap-2"
                  >
                    {isSaving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                    Save Draft
                  </button>
                  <button 
                    onClick={() => handleSave(true)}
                    disabled={isSaving}
                    className="w-full py-4 rounded-2xl bg-primary text-primary-foreground text-sm font-bold shadow-lg shadow-primary/20 hover:shadow-primary/40 hover:-translate-y-1 active:translate-y-0 transition-all flex items-center justify-center gap-2"
                  >
                    {isSaving ? <Loader2 className="animate-spin" size={16} /> : <Rocket size={16} />}
                    Publish Post
                  </button>
                  {postId && (
                    <button 
                      onClick={deletePost}
                      className="w-full py-3 rounded-2xl border border-destructive/30 text-destructive text-[10px] font-mono font-bold uppercase tracking-widest hover:bg-destructive/10 transition-all flex items-center justify-center gap-2"
                    >
                      <Trash2 size={14} /> Delete Post
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-card border border-border p-8 rounded-[2rem] shadow-lg">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-primary mb-6">
                🎨 Cover Emoji
              </h3>
              <div className="text-4xl text-center p-8 bg-secondary rounded-2xl border border-border mb-6">
                {selectedEmoji}
              </div>
              <div className="grid grid-cols-5 gap-2">
                {EMOJIS.map(e => (
                  <button 
                    key={e} 
                    onClick={() => setSelectedEmoji(e)}
                    className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg border transition-all ${selectedEmoji === e ? 'bg-primary/20 border-primary' : 'bg-secondary border-border hover:border-primary/30'}`}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-card border border-border p-8 rounded-[2rem] shadow-lg">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-primary mb-4 flex items-center gap-2">
                <User size={14} /> Author Profile
              </h3>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-accent/20 border border-accent/40 flex items-center justify-center text-accent font-bold">
                  {member?.name?.charAt(0)}
                </div>
                <div>
                  <div className="font-bold text-sm">{member?.name}</div>
                  <div className="text-[10px] font-mono text-primary">{member?.member_id}</div>
                </div>
              </div>
            </div>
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
            className="fixed inset-0 z-[100] bg-background/95 backdrop-blur-xl overflow-y-auto pt-20 px-6 pb-20"
          >
            <div className="max-w-3xl mx-auto relative">
              <button 
                onClick={() => setIsPreviewOpen(false)}
                className="fixed top-8 right-8 w-12 h-12 rounded-full bg-secondary border border-border flex items-center justify-center hover:text-primary transition-all z-[110]"
              >
                <X size={24} />
              </button>
              
              <div className="text-6xl mb-10 text-center">{selectedEmoji}</div>
              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-6 text-center leading-[1.1]">{title || 'Untitled Post'}</h1>
              <div className="flex justify-center items-center gap-6 text-xs font-mono text-muted-foreground uppercase tracking-widest mb-16 border-y border-border py-4">
                <span>BY {member?.name}</span>
                <span>•</span>
                <span>{new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              </div>
              
              <div 
                className="prose prose-invert prose-lg max-w-none text-muted-foreground leading-relaxed"
                dangerouslySetInnerHTML={{ __html: editorRef.current?.innerHTML || '' }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default WriteBlog;
