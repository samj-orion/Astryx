import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Calendar, 
  ChevronLeft, 
  Plus, 
  MapPin, 
  Tag, 
  Save, 
  X, 
  Trash2, 
  Edit3, 
  Globe, 
  CheckCircle2, 
  Loader2,
  AlertCircle,
  Archive,
  Search
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { supabase } from '@/integrations/supabase/client';
import DOMPurify from 'dompurify';
import { secureStorage } from '@/utils/storage';

import { useSecuritySession } from '@/hooks/useSecuritySession';
import { useTrafficGuard } from '@/hooks/useTrafficGuard';

const ManageEvents = () => {
  const navigate = useNavigate();
  const { checkTraffic } = useTrafficGuard();
  useSecuritySession(false, 'club_member', '/member-login', 'club_members');
  const [member, setMember] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [alert, setAlert] = useState<{ msg: string, type: 'error' | 'success' } | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    sort_date: new Date().toISOString().split('T')[0],
    location: '',
    category: 'Upcoming',
    register_url: ''
  });

  const [adminForms, setAdminForms] = useState<any[]>([]);
  const [defaultEventName, setDefaultEventName] = useState('Default Hackathon');
  const [isCustomUrl, setIsCustomUrl] = useState(false);

  useEffect(() => {
    const m = secureStorage.getItem('club_member');
    if (!m) {
      navigate('/member-login');
      return;
    }
    setMember(m);
    checkPermission(m.member_id);
    fetchAdminForms();
  }, [navigate]);

  const fetchAdminForms = async () => {
    try {
      const { data } = await supabase
        .from('hackathon_events')
        .select('slug, title')
        .order('created_at', { ascending: false });
      if (data) setAdminForms(data);

      const { data: settings } = await supabase
        .from('hackathon_settings')
        .select('event_name')
        .eq('id', 'current_event')
        .single();
      if (settings) setDefaultEventName(settings.event_name);
    } catch(e) {}
  };

  const checkPermission = async (id: string) => {
    try {
      const { data, error } = await supabase
        .from('club_members')
        .select('can_manage_events')
        .eq('member_id', id)
        .single();
      
      if (data && data.can_manage_events) {
        loadEvents();
      } else {
        navigate('/member-dashboard');
      }
    } catch(e) {}
  };

  const loadEvents = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('hackathon_events')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      if (data) setEvents(data);
    } catch(e: any) {
      console.error("Load events error:", e);
      showAlert("Failed to load events: " + e.message);
    }
    setIsLoading(false);
  };

  const showAlert = (msg: string, type: 'error' | 'success' = 'error') => {
    setAlert({ msg, type });
    setTimeout(() => setAlert(null), 5000);
  };

  const resetForm = () => {
    setEditingId(null);
    setFormData({
      title: '',
      description: '',
      date: '',
      sort_date: new Date().toISOString().split('T')[0],
      location: '',
      category: 'Upcoming',
      register_url: ''
    });
  };

  const handleEdit = (ev: any) => {
    setEditingId(ev.id);
    setFormData({
      title: ev.title,
      description: ev.description,
      date: ev.event_date || ev.date || '',
      sort_date: ev.sort_date || new Date().toISOString().split('T')[0],
      location: ev.event_location || ev.location || '',
      category: ev.category || 'Hackathon',
      register_url: ev.register_url || ''
    });

    // Detect if it's a known form or a custom URL
    const isDefault = ev.register_url === '/hackathon-register';
    const isKnownAdmin = adminForms.some(f => `/hackathon-register?event=${f.slug}` === (ev.register_url || ''));
    setIsCustomUrl(ev.register_url && !isDefault && !isKnownAdmin);

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.description || !formData.date) {
      return showAlert('Please fill in all required fields.');
    }

    if (!checkTraffic('manage_events')) return;

    setIsSaving(true);
    try {
      const slug = formData.title.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '');

      const eventData: any = {
        title: formData.title,
        description: DOMPurify.sanitize(formData.description),
        event_date: formData.date,
        event_location: formData.location,
        slug: slug
      };

      let error;
      if (editingId) {
        const { error: err } = await supabase
          .from('hackathon_events')
          .update(eventData)
          .eq('id', editingId);
        error = err;
      } else {
        const { error: err } = await supabase
          .from('hackathon_events')
          .insert([eventData]);
        error = err;
      }

      if (error) throw error;

      showAlert(editingId ? 'Event updated!' : 'Event published!', 'success');
      resetForm();
      loadEvents();
    } catch(e: any) {
      showAlert('Failed to save event: ' + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteEvent = async (id: string) => {
    if (!confirm('Delete this event? This cannot be undone.')) return;
    try {
      const { error } = await supabase
        .from('hackathon_events')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      loadEvents();
      if (editingId === id) resetForm();
    } catch(e) {}
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-display pb-32">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="text-xl font-mono font-bold tracking-widest text-primary">ASTRYX</Link>
          <Link to="/member-dashboard" className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-muted-foreground hover:text-primary transition-all">
            <ChevronLeft size={16} /> Dashboard
          </Link>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 pt-28">
        <div className="grid lg:grid-cols-[1fr_400px] gap-12 items-start">
          
          {/* Event Form */}
          <div className="space-y-8">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card border border-border rounded-[2.5rem] p-8 md:p-12 shadow-xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50"></div>
              
              <div className="flex items-center gap-3 mb-10">
                <Calendar className="text-primary" size={24} />
                <h1 className="text-xl font-mono font-bold uppercase tracking-tight text-primary">
                  {editingId ? `// Editing: ${formData.title}` : '// Add New Event'}
                </h1>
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

              <form onSubmit={handleSave} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">Event Title *</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Astryx Hackathon 2026"
                    className="w-full bg-secondary border border-border rounded-2xl px-6 py-4 outline-none focus:border-primary transition-all font-bold"
                    value={formData.title}
                    onChange={e => setFormData({...formData, title: e.target.value})}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">Description *</label>
                  <textarea 
                    placeholder="What is this event about?"
                    rows={4}
                    className="w-full bg-secondary border border-border rounded-2xl px-6 py-4 outline-none focus:border-primary transition-all text-sm leading-relaxed"
                    value={formData.description}
                    onChange={e => setFormData({...formData, description: e.target.value})}
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-2"><Calendar size={12} /> Display Date / Range *</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Apr 19–20, 2026"
                      className="w-full bg-secondary border border-border rounded-2xl px-6 py-4 outline-none focus:border-primary transition-all text-sm"
                      value={formData.date}
                      onChange={e => setFormData({...formData, date: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-2"><Calendar size={12} /> Sort Date (Hidden) *</label>
                    <input 
                      type="date" 
                      className="w-full bg-secondary border border-border rounded-2xl px-6 py-4 outline-none focus:border-primary transition-all text-sm"
                      value={formData.sort_date}
                      onChange={e => setFormData({...formData, sort_date: e.target.value})}
                    />
                    <p className="text-[8px] font-mono text-muted-foreground ml-1">Used for chronological ordering only.</p>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-2"><MapPin size={12} /> Location</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Main Auditorium"
                      className="w-full bg-secondary border border-border rounded-2xl px-6 py-4 outline-none focus:border-primary transition-all text-sm"
                      value={formData.location}
                      onChange={e => setFormData({...formData, location: e.target.value})}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-2"><Tag size={12} /> Event Type</label>
                    <select 
                      className="w-full bg-secondary border border-border rounded-2xl px-6 py-4 outline-none focus:border-primary transition-all text-sm appearance-none"
                      value={formData.category}
                      onChange={e => {
                        const val = e.target.value;
                        setFormData(prev => ({
                          ...prev, 
                          category: val,
                          register_url: val === 'Hackathon' ? 'hackathon-register' : prev.register_url
                        }));
                      }}
                    >
                      {['Upcoming', 'Workshop', 'Hackathon', 'Competition', 'Seminar', 'Online', 'Past'].map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-2"><Globe size={12} /> Registration URL</label>
                    {formData.category === 'Hackathon' && (
                      <span className="text-[8px] font-mono font-bold text-primary px-2 py-0.5 rounded bg-primary/10 border border-primary/20 uppercase tracking-widest">Linked to Hackathon Portal</span>
                    )}
                  </div>
                  {!isCustomUrl ? (
                    <select 
                      className="w-full bg-secondary border border-border rounded-2xl px-6 py-4 outline-none focus:border-primary transition-all text-sm font-bold appearance-none cursor-pointer"
                      value={formData.register_url}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === 'custom') {
                          setIsCustomUrl(true);
                        } else {
                          setFormData({...formData, register_url: val});
                        }
                      }}
                    >
                      <option value="">-- No Registration Link --</option>
                      <optgroup label="System Default">
                        <option value="/hackathon-register">{defaultEventName} (Initial Form)</option>
                      </optgroup>
                      {adminForms.length > 0 && (
                        <optgroup label="Admin-Created Forms">
                          {adminForms.map(f => (
                            <option key={f.slug} value={`/hackathon-register?event=${f.slug}`}>{f.title}</option>
                          ))}
                        </optgroup>
                      )}
                      <option value="custom">Enter Custom External URL...</option>
                    </select>
                  ) : (
                    <input 
                      type="url" 
                      placeholder="https://google.com/forms/..."
                      className="w-full bg-secondary border border-border rounded-2xl px-6 py-4 outline-none focus:border-primary transition-all text-sm font-mono"
                      value={formData.register_url}
                      onChange={e => setFormData({...formData, register_url: e.target.value})}
                    />
                  )}
                  <div className="flex justify-between items-center px-1">
                    <p className="text-[8px] text-muted-foreground italic">
                      {isCustomUrl ? 'External links will open in a new tab.' : 'Linked events will use the selected registration form.'}
                    </p>
                    <button 
                      type="button"
                      onClick={() => setIsCustomUrl(!isCustomUrl)}
                      className="text-[8px] font-bold text-primary hover:underline uppercase"
                    >
                      {isCustomUrl ? 'Select from List' : 'Enter Custom URL'}
                    </button>
                  </div>
                </div>

                <div className="flex gap-4 pt-6">
                  <button 
                    type="submit" 
                    disabled={isSaving}
                    className="flex-1 py-4 bg-primary text-primary-foreground font-bold rounded-2xl shadow-xl shadow-primary/20 hover:shadow-primary/40 hover:-translate-y-1 active:translate-y-0 transition-all flex items-center justify-center gap-2"
                  >
                    {isSaving ? <Loader2 className="animate-spin" size={20} /> : (editingId ? <Save size={20} /> : <Plus size={20} />)}
                    {editingId ? 'UPDATE EVENT' : 'PUBLISH EVENT'}
                  </button>
                  <button 
                    type="button"
                    onClick={resetForm}
                    className="px-8 py-4 border border-border rounded-2xl text-sm font-bold hover:bg-secondary transition-all"
                  >
                    CANCEL
                  </button>
                </div>
              </form>
            </motion.div>
          </div>

          {/* Events List Sidebar */}
          <aside className="space-y-8">
            <div className="bg-card border border-border rounded-[2rem] p-8 shadow-lg">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-sm font-mono font-bold uppercase tracking-widest text-primary flex items-center gap-2">
                  <Search size={16} /> // All Events
                </h2>
                <div className="text-[10px] font-mono font-bold text-muted-foreground bg-secondary px-2 py-1 rounded">
                  {events.length} TOTAL
                </div>
              </div>

              <div className="space-y-4 max-h-[700px] overflow-y-auto pr-2 custom-scrollbar">
                {isLoading ? (
                  <div className="py-20 flex justify-center"><Loader2 className="animate-spin text-muted-foreground" /></div>
                ) : events.length === 0 ? (
                  <div className="py-20 border-2 border-dashed border-border rounded-3xl text-center text-xs font-mono text-muted-foreground uppercase">
                    No events found.
                  </div>
                ) : (
                  events.map((ev) => (
                    <motion.div 
                      key={ev.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`p-5 rounded-2xl border transition-all ${editingId === ev.id ? 'bg-primary/5 border-primary shadow-lg shadow-primary/5' : 'bg-secondary/50 border-border hover:border-primary/30'}`}
                    >
                      <div className="flex justify-between items-start gap-4 mb-3">
                        <h4 className={`font-bold text-sm ${editingId === ev.id ? 'text-primary' : ''}`}>{ev.title}</h4>
                        <span className="px-2 py-0.5 rounded text-[8px] font-mono font-bold uppercase tracking-widest bg-primary/10 text-primary border border-primary/20">
                          {ev.category}
                        </span>
                      </div>
                      <div className="space-y-1.5 text-[10px] font-mono text-muted-foreground mb-4">
                        <div className="flex items-center gap-2"><Calendar size={10} /> {ev.event_date || ev.date}</div>
                        <div className="flex items-center gap-2"><MapPin size={10} /> {ev.event_location || ev.location || 'TBA'}</div>
                      </div>
                      <div className="flex gap-2 pt-3 border-t border-border/50">
                        <button onClick={() => handleEdit(ev)} className="flex-1 py-2 rounded-lg bg-secondary border border-border text-[10px] font-bold uppercase hover:text-primary hover:border-primary transition-all flex items-center justify-center gap-1.5">
                          <Edit3 size={12} /> Edit
                        </button>
                        <button onClick={() => deleteEvent(ev.id)} className="px-3 py-2 rounded-lg bg-secondary border border-border text-destructive hover:bg-destructive hover:text-destructive-foreground transition-all">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </div>

            <div className="p-8 rounded-[2rem] bg-gradient-to-br from-primary/20 to-accent/20 border border-white/10 text-center">
              <CheckCircle2 size={32} className="mx-auto text-primary mb-4" />
              <h4 className="font-bold text-sm mb-2">Sync Status</h4>
              <p className="text-[10px] font-mono text-muted-foreground leading-relaxed">
                Changes made here are instantly visible on the public events listing.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default ManageEvents;
