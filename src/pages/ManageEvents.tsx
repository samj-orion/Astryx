import React, { useState, useEffect, useCallback } from 'react';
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

interface Member {
  member_id: string;
  name: string;
  can_manage_events: boolean;
}

interface Event {
  id: string;
  title: string;
  description: string;
  event_date: string;
  date?: string;
  sort_date?: string;
  location?: string;
  event_location?: string;
  category?: string;
  register_url?: string;
  created_at: string;
  banner_url?: string;
  qr_code_url?: string;
  is_active?: boolean;
  slug?: string;
  form_config?: any;
  registration_fee?: string;
}

const ManageEvents = () => {
  const navigate = useNavigate();
  const { checkTraffic } = useTrafficGuard();
  const [member, setMember] = useState<Member | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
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

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('hackathon_events')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      if (data) setEvents(data as any);
    } catch(e: unknown) {
      const message = e instanceof Error ? e.message : 'Unknown error';
      console.error("Load events error:", e);
      showAlert("Failed to load events: " + message);
    }
    setIsLoading(false);
  }, []);

  const checkPermission = useCallback(async (id: string) => {
    try {
      const { data } = await supabase
        .from('club_members')
        .select('can_manage_events')
        .eq('member_id', id)
        .single();
      
      if (data && data.can_manage_events) {
        loadEvents();
      } else {
        navigate('/member-dashboard');
      }
    } catch(e) {
      // Silent catch for permission check
    }
  }, [navigate, loadEvents]);

  const fetchAdminForms = useCallback(async () => {
    try {
      const { data } = await supabase
        .from('hackathon_events')
        .select('slug, title')
        .order('created_at', { ascending: false });
      if (data) setAdminForms(data as any);

      const { data: settings } = await supabase
        .from('hackathon_settings')
        .select('event_name')
        .eq('id', 'current_event')
        .single();
      if (settings) setDefaultEventName((settings as any).event_name);
      
      const sessionKey = 'session_data';
      const current = secureStorage.getItem(sessionKey);
      if (current) {
        // Add rotation entropy
        const rotated = { ...(current as any), rotated_at: Date.now(), entropy: Math.random().toString(36) };
        secureStorage.setItem(sessionKey, rotated);
      }
    } catch(e) {
      // Silent catch for secondary data
    }
  }, []);

  useEffect(() => {
    const m = secureStorage.getItem('club_member') as Member | null;
    if (!m) {
      navigate('/member-login');
      return;
    }
    setMember(m);
    checkPermission(m.member_id);
    fetchAdminForms();
  }, [navigate, checkPermission, fetchAdminForms]);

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

  const handleEdit = (ev: Event) => {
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

      const eventData = {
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
    } catch(e: unknown) {
      const message = e instanceof Error ? e.message : 'Unknown error';
      showAlert('Failed to save event: ' + message);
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
    } catch(e) {
      // Silent catch for delete
    }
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
              <Archive size={14} className="fill-primary" /> Logistics Deployment
            </div>
            <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-white leading-none">
              Operation <span className="gradient-text-premium">Grid</span> Scheduler
            </h1>
            <p className="text-xl text-white/30 font-light max-w-xl leading-relaxed">Initialize, configure, and synchronize tactical events across the global Astryx network.</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-[1fr_450px] gap-20 items-start">
          
          {/* Event Form */}
          <div className="space-y-12">
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-panel rounded-[4rem] p-12 md:p-20 relative overflow-hidden group"
            >
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent"></div>
              
              <div className="flex items-center gap-6 mb-16">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20">
                  <Calendar className="text-primary" size={28} />
                </div>
                <h2 className="text-3xl font-black tracking-tighter text-white uppercase">
                  {editingId ? `Edit Protocol: ${formData.title}` : 'Initialize Event'}
                </h2>
              </div>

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

              <form onSubmit={handleSave} className="space-y-10">
                <div className="space-y-4">
                  <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-2">Operation Designation *</label>
                  <input 
                    type="text" 
                    placeholder="e.g. IGNITE HACKATHON 2026"
                    className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] px-8 py-6 outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all text-lg font-black uppercase tracking-tight text-white placeholder:text-white/5"
                    value={formData.title}
                    onChange={e => setFormData({...formData, title: e.target.value})}
                  />
                </div>

                <div className="space-y-4">
                  <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-2">Briefing & Methodology *</label>
                  <textarea 
                    placeholder="Technical specifications and operational goals…"
                    rows={6}
                    className="w-full bg-white/5 border border-white/10 rounded-[2rem] px-8 py-6 outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all text-base leading-relaxed text-white placeholder:text-white/5 custom-scrollbar"
                    value={formData.description}
                    onChange={e => setFormData({...formData, description: e.target.value})}
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-10">
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-2 flex items-center gap-3"><Calendar size={14} className="text-primary" /> Visual Timeline *</label>
                    <input 
                      type="text" 
                      placeholder="e.g. APR 22–24, 2026"
                      className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] px-8 py-5 outline-none focus:border-primary/50 transition-all text-sm font-black uppercase tracking-widest text-white"
                      value={formData.date}
                      onChange={e => setFormData({...formData, date: e.target.value})}
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-2 flex items-center gap-3"><Calendar size={14} className="text-primary" /> System Sort Date *</label>
                    <input 
                      type="date" 
                      className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] px-8 py-5 outline-none focus:border-primary/50 transition-all text-sm font-black uppercase tracking-widest text-white custom-date-input"
                      value={formData.sort_date}
                      onChange={e => setFormData({...formData, sort_date: e.target.value})}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-10">
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-2 flex items-center gap-3"><MapPin size={14} className="text-primary" /> Deployment Zone</label>
                    <input 
                      type="text" 
                      placeholder="e.g. VIRTUAL / HYBRID"
                      className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] px-8 py-5 outline-none focus:border-primary/50 transition-all text-sm font-black uppercase tracking-widest text-white"
                      value={formData.location}
                      onChange={e => setFormData({...formData, location: e.target.value})}
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-2 flex items-center gap-3"><Tag size={14} className="text-primary" /> Category</label>
                    <div className="relative group">
                      <select 
                        className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] px-8 py-5 outline-none focus:border-primary/50 transition-all text-[10px] font-black uppercase tracking-[0.3em] text-white appearance-none cursor-pointer"
                        value={formData.category}
                        onChange={e => {
                          const val = e.target.value;
                          setFormData(prev => ({
                            ...prev, 
                            category: val,
                            register_url: val === 'Hackathon' ? '/hackathon-register' : prev.register_url
                          }));
                        }}
                      >
                        {['Upcoming', 'Workshop', 'Hackathon', 'Competition', 'Seminar', 'Online', 'Past'].map(t => (
                          <option key={t} value={t} className="bg-background">{t}</option>
                        ))}
                      </select>
                      <Plus size={16} className="absolute right-8 top-1/2 -translate-y-1/2 text-white/20 pointer-events-none" />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between items-center mb-2 px-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 flex items-center gap-3"><Globe size={14} className="text-primary" /> Uplink Protocol</label>
                    {formData.category === 'Hackathon' && (
                      <span className="text-[8px] font-black text-primary px-3 py-1 rounded-full bg-primary/10 border border-primary/20 uppercase tracking-widest">Internal Sync Active</span>
                    )}
                  </div>
                  {!isCustomUrl ? (
                    <div className="relative group">
                      <select 
                        className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] px-8 py-6 outline-none focus:border-primary/50 transition-all text-[11px] font-black uppercase tracking-widest text-white appearance-none cursor-pointer"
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
                        <option value="" className="bg-background">-- NO ACTIVE UPLINK --</option>
                        <optgroup label="SYSTEM DEFAULTS" className="bg-background font-black">
                          <option value="/hackathon-register" className="bg-background">{defaultEventName} (INITIAL PORTAL)</option>
                        </optgroup>
                        {adminForms.length > 0 && (
                          <optgroup label="CUSTOM DEPLOYMENTS" className="bg-background font-black">
                            {adminForms.map(f => (
                              <option key={f.slug} value={`/hackathon-register?event=${f.slug}`} className="bg-background">{f.title}</option>
                            ))}
                          </optgroup>
                        )}
                        <option value="custom" className="bg-background">OVERRIDE WITH EXTERNAL URL...</option>
                      </select>
                      <Globe size={18} className="absolute right-8 top-1/2 -translate-y-1/2 text-white/20 pointer-events-none" />
                    </div>
                  ) : (
                    <div className="relative group">
                      <input 
                        type="url" 
                        placeholder="https://nexus.uplink/protocol/..."
                        className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] px-8 py-6 outline-none focus:border-primary/50 transition-all text-sm font-mono text-white placeholder:text-white/5"
                        value={formData.register_url}
                        onChange={e => setFormData({...formData, register_url: e.target.value})}
                      />
                    </div>
                  )}
                  <div className="flex justify-between items-center px-4">
                    <p className="text-[9px] text-white/20 font-black uppercase tracking-widest">
                      {isCustomUrl ? 'EXTERNAL ARCHIVES REDIRECT ENABLED' : 'INTERNAL DATABASE SYNCHRONIZATION'}
                    </p>
                    <button 
                      type="button"
                      onClick={() => setIsCustomUrl(!isCustomUrl)}
                      className="text-[9px] font-black text-primary hover:text-white transition-all uppercase tracking-widest border-b border-primary/20 pb-0.5"
                    >
                      {isCustomUrl ? 'Back to Registry' : 'Manual Override'}
                    </button>
                  </div>
                </div>

                <div className="flex gap-6 pt-10">
                  <button 
                    type="submit" 
                    disabled={isSaving}
                    className="group relative flex-1 h-20 bg-white text-background font-black rounded-3xl shadow-[0_20px_50px_rgba(255,255,255,0.1)] hover:bg-primary hover:text-white hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-4 disabled:opacity-20 overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-primary translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
                    <div className="relative z-10 flex items-center gap-4 uppercase tracking-[0.2em] text-[11px]">
                      {isSaving ? <Loader2 className="animate-spin" size={24} /> : (editingId ? <Save size={24} /> : <Plus size={24} />)}
                      {editingId ? 'Confirm Deployment' : 'Launch Operation'}
                    </div>
                  </button>
                  <button 
                    type="button"
                    onClick={resetForm}
                    className="h-20 px-10 border border-white/10 rounded-3xl text-[10px] font-black uppercase tracking-widest text-white/30 hover:bg-white/5 transition-all"
                  >
                    Abort
                  </button>
                </div>
              </form>
            </motion.div>
          </div>

          {/* Events List Sidebar */}
          <aside className="space-y-12">
            <section className="glass-panel p-10 rounded-[3.5rem] relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent"></div>
              <div className="flex items-center justify-between mb-12">
                <h2 className="text-[11px] font-black uppercase tracking-[0.5em] text-primary flex items-center gap-4">
                  <div className="w-8 h-[1px] bg-primary/30"></div>
                  Grid Inventory
                </h2>
                <div className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[9px] font-black text-white/30 uppercase tracking-widest">
                  {events.length} ACTIVE
                </div>
              </div>

              <div className="space-y-6 max-h-[800px] overflow-y-auto pr-4 custom-scrollbar">
                {isLoading ? (
                  <div className="py-20 flex justify-center"><Loader2 className="animate-spin text-primary" size={32} /></div>
                ) : events.length === 0 ? (
                  <div className="py-20 border-2 border-dashed border-white/10 rounded-[2.5rem] text-center">
                     <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white/10">No Active Operations</p>
                  </div>
                ) : (
                  events.map((ev, i) => (
                    <motion.div 
                      key={ev.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className={`group p-8 rounded-[2.5rem] border transition-all relative overflow-hidden ${editingId === ev.id ? 'bg-primary/5 border-primary/40' : 'bg-white/[0.02] border-white/5 hover:border-primary/20'}`}
                    >
                      {editingId === ev.id && <div className="absolute top-0 left-0 w-1 h-full bg-primary animate-pulse"></div>}
                      <div className="flex justify-between items-start gap-4 mb-6">
                        <h4 className={`font-black text-lg tracking-tight uppercase ${editingId === ev.id ? 'text-primary' : 'text-white'}`}>{ev.title}</h4>
                        <span className="px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-[0.2em] bg-primary/10 text-primary border border-primary/20 shrink-0">
                          {ev.category}
                        </span>
                      </div>
                      <div className="space-y-3 text-[10px] font-black uppercase tracking-widest text-white/20 mb-8">
                        <div className="flex items-center gap-3"><Calendar size={14} className="text-primary" /> {ev.event_date || ev.date}</div>
                        <div className="flex items-center gap-3"><MapPin size={14} className="text-primary" /> {ev.event_location || ev.location || 'SECURE ZONE'}</div>
                      </div>
                      <div className="flex gap-3 pt-6 border-t border-white/5">
                        <button 
                          onClick={() => handleEdit(ev)} 
                          className="flex-1 py-3 rounded-xl bg-white/5 border border-white/10 text-[9px] font-black uppercase tracking-widest text-white/40 hover:text-primary hover:border-primary transition-all flex items-center justify-center gap-2"
                        >
                          <Edit3 size={14} /> Reconfigure
                        </button>
                        <button 
                          onClick={() => deleteEvent(ev.id)} 
                          className="w-12 h-12 flex items-center justify-center rounded-xl bg-destructive/5 border border-destructive/10 text-destructive/40 hover:bg-destructive hover:text-white transition-all"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </section>

            <div className="p-10 rounded-[3.5rem] bg-gradient-to-br from-primary/10 to-accent/10 border border-white/5 text-center group hover:scale-[1.02] transition-all duration-700">
              <CheckCircle2 size={40} className="mx-auto text-primary mb-6 animate-pulse" />
              <h4 className="font-black text-white uppercase tracking-widest mb-3">Synchronization State</h4>
              <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] leading-relaxed">
                Global archives updated in real-time. Changes are persistent across all public nodes.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default ManageEvents;
