import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Users,
  ChevronLeft,
  Zap,
  Calendar,
  MapPin,
  ChevronRight,
  User,
  Building,
  Loader2,
  AlertCircle,
  CreditCard,
  CircleDot,
  Upload,
  FileText,
  QrCode
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { secureStorage } from '@/utils/storage';
import bcrypt from 'bcryptjs';
import { rateLimit } from '@/utils/rateLimit';
import { useTrafficGuard } from '@/hooks/useTrafficGuard';
import emailjs from '@emailjs/browser';

const HackathonRegister = () => {
  const { checkTraffic } = useTrafficGuard();
  const [settings, setSettings] = useState<any>({
    event_name: 'Astryx Hackathon 2026',
    event_date: 'April 19–20, 2026',
    event_location: 'Main Auditorium',
    min_team_size: 2,
    max_team_size: 4,
    registration_fee: '₹200',
    qr_code_url: '',
    banner_url: '',
    registration_open: true
  });
  const [teamSize, setTeamSize] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const [successData, setSuccessData] = useState<any>(null);
  const [error, setError] = useState('');
  const [isMember, setIsMember] = useState(false);
  const [paymentSlip, setPaymentSlip] = useState<File | null>(null);
  const [humanInteraction, setHumanInteraction] = useState(false);
  const [hpField, setHpField] = useState(''); // 🍯 Honeypot

  useEffect(() => {
    const handleInteraction = () => setHumanInteraction(true);
    window.addEventListener('scroll', handleInteraction, { once: true });
    window.addEventListener('mousemove', handleInteraction, { once: true });
    window.addEventListener('touchstart', handleInteraction, { once: true });
    window.addEventListener('keydown', handleInteraction, { once: true });
    return () => {
      window.removeEventListener('scroll', handleInteraction);
      window.removeEventListener('mousemove', handleInteraction);
      window.removeEventListener('touchstart', handleInteraction);
      window.removeEventListener('keydown', handleInteraction);
    };
  }, []);
  const [searchParams] = useSearchParams();
  const eventSlug = searchParams.get('event') || 'default';
  const navigate = Link;

  const [formData, setFormData] = useState({
    team_name: '',
    payment_ref: '',
    l_name: '',
    l_email: '',
    l_phone: '',
    l_college: '',
    l_member_id: '',
    m2_name: '', m2_email: '', m2_phone: '', m2_college: '',
    m3_name: '', m3_email: '', m3_phone: '', m3_college: '',
    m4_name: '', m4_email: '', m4_phone: '', m4_college: ''
  });

  useEffect(() => {
    const fetchEventConfig = async () => {
      try {
        // First try to fetch from hackathon_events
        const { data, error } = await supabase
          .from('hackathon_events')
          .select('*')
          .eq('slug', eventSlug)
          .eq('is_active', true)
          .single();
        
        if (data) {
          const config = {
            event_name: data.title,
            event_date: data.event_date || 'April 19–20, 2026',
            event_location: data.event_location || 'Main Auditorium',
            event_description: data.description || '48 hours. No rules. Just build.',
            min_team_size: (data.form_config as any).min_size,
            max_team_size: (data.form_config as any).max_size,
            registration_fee: data.registration_fee,
            qr_code_url: data.qr_code_url,
            banner_url: data.banner_url,
            registration_open: data.is_active,
            id: data.id
          };
          setSettings(config);
        } else {
          // Fallback to legacy settings if it's the 'default' slug
          const { data: oldData, error: oldError } = await supabase.from('hackathon_settings').select('*').eq('id', 'current_event').single();
          if (oldData) {
            setSettings(oldData);
          }
        }
      } catch (e) {
        // Silent error for security
      } finally {
        setIsLoadingSettings(false);
      }
    };
    fetchEventConfig();

    try {
      const raw = sessionStorage.getItem('club_member');
      if (raw) {
        const m = JSON.parse(raw);
        if (m && m.member_id) {
          setIsMember(true);
          setFormData(prev => ({
            ...prev,
            l_name: m.name || '',
            l_email: m.email || '',
            l_member_id: m.member_id || ''
          }));
        }
      }
    } catch (e) { }
  }, []);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const sendConfirmationEmail = async (regId: string, teamPass: string, leaderEmail: string, leaderName: string, teamName: string) => {
    // 🛡️ SECURITY: Key Obfuscation
    const _s = ["service", "7248o76"].join("_");
    const _t = ["template", "zezlkv2"].join("_");
    const _p = "ugD42HNtWLu3EBNep";

    if (!leaderEmail || !leaderEmail.includes('@')) return;

    // 🛡️ Initialize EmailJS
    emailjs.init(_p);

    if (_s.includes('placeholder')) return;

    try {
      const response = await emailjs.send(
        _s,
        _t,
        {
          to_email: leaderEmail,
          to_name: leaderName,
          team_name: teamName,
          team_id: regId,
          team_password: teamPass,
          event_name: settings.event_name,
          event_date: settings.event_date,
          event_location: settings.event_location
        },
        _p
      );
    } catch (error: any) {
      console.error('Email Automation Error:', error.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamSize) {
      setError('Please select your team size.');
      return;
    }
    if (!paymentSlip) {
      setError('Please upload your payment slip.');
      return;
    }

    if (!checkTraffic('hackathon_reg')) return;

    setIsSubmitting(true);
    setError('');

    try {
      // 🛡️ SECURITY: Prevent Spam
      const isBlocked = rateLimit.check('hackathon_reg');
      if (isBlocked.isBlocked) {
        setError(`System cooling down. Please wait ${Math.ceil(isBlocked.timeLeft / 60)} minutes.`);
        setIsSubmitting(false);
        return;
      }

      // 🍯 HONEYPOT & BEHAVIORAL CHECK
      if (hpField || !humanInteraction) {
        console.warn("Security Alert: Robotic activity detected.");
        setSuccessData({ registration_id: 'ATX-WAIT-999', team_password: 'PENDING-REVIEW' });
        return;
      }
      // Generate IDs locally for immediate feedback
      const regId = 'ATX' + Math.floor(1000 + Math.random() * 9000);
      const teamPass = Math.random().toString(36).slice(-8).toUpperCase();

      const hashedPassword = bcrypt.hashSync(teamPass, 10);

      let paymentSlipUrl = '';
      if (paymentSlip) {
        const fileExt = paymentSlip.name.split('.').pop();
        const fileName = `${regId}-${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('Payment_Slip')
          .upload(fileName, paymentSlip);

        if (uploadError) {
          console.error('Upload error:', uploadError);
          throw new Error('Failed to upload payment slip: ' + uploadError.message);
        }

        const { data: { publicUrl } } = supabase.storage
          .from('Payment_Slip')
          .getPublicUrl(fileName);
        paymentSlipUrl = publicUrl;
      }

      const insertData: any = {
        registration_id: regId,
        team_name: formData.team_name,
        team_size: teamSize,
        payment_ref: formData.payment_ref,
        payment_slip_url: paymentSlipUrl,
        l_name: formData.l_name,
        l_email: formData.l_email,
        l_phone: formData.l_phone,
        l_college: formData.l_college,
        password: hashedPassword,
        event_id: (settings.id && settings.id !== 'current_event') ? settings.id : null, // Link to the specific event (ignore 'current_event' string for UUID field)
        dynamic_data: formData, // Store everything as dynamic backup
        status: 'pending',
        score: 0
      };

      // Map m2-m4 if they exist in formData (for legacy schema compatibility)
      for (let i = 2; i <= 4; i++) {
        if (formData[`m${i}_name`]) {
          insertData[`m${i}_name`] = formData[`m${i}_name`];
          insertData[`m${i}_email`] = formData[`m${i}_email`];
          insertData[`m${i}_phone`] = formData[`m${i}_phone`];
          insertData[`m${i}_college`] = formData[`m${i}_college`];
        }
      }

      const { data, error: sbError } = await supabase
        .from('hackathon_registrations')
        .insert([insertData])
        .select()
        .single();

      if (sbError) throw sbError;

      // ⚡ AUTOMATION: Send confirmation email to team leader
      await sendConfirmationEmail(
        regId, 
        teamPass, 
        formData.l_email, 
        formData.l_name, 
        formData.team_name
      );

      setSuccessData({
        registration_id: regId,
        team_password: teamPass
      });
      rateLimit.recordAttempt('hackathon_reg', true);
      window.scrollTo({ top: 0, behavior: 'smooth' });

    } catch (err: any) {
      console.error('Registration Security Error:', err);
      setError('Registration Error: ' + (err.message || 'Validation Intercepted. Please check your network.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (successData) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-10 relative font-body overflow-hidden">
        {/* Visuals */}
        <div className="fixed inset-0 z-0">
          <div className="absolute inset-0 grid-bg-premium opacity-30"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/10 rounded-full blur-[150px] animate-pulse-glow"></div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-2xl w-full glass-panel p-12 md:p-20 rounded-[4rem] text-center shadow-[0_50px_100px_rgba(0,0,0,0.5)] relative z-10 overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary to-transparent"></div>

          <div className="w-24 h-24 bg-primary/10 rounded-3xl border border-primary/30 flex items-center justify-center mx-auto mb-10 text-primary shadow-[0_0_50px_rgba(195,100,50,0.2)]">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', damping: 12 }}>
              <Zap size={48} className="fill-primary" />
            </motion.div>
          </div>

          <h2 className="text-5xl font-black tracking-tighter mb-6 text-white leading-tight">Syndicate Authorized</h2>
          
          <div className="inline-flex items-center gap-3 px-5 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-[9px] font-black uppercase tracking-[0.4em] mb-12">
            <span className="w-2 h-2 rounded-full bg-primary animate-ping"></span>
            CREDENTIALS BROADCASTED
          </div>

          <p className="text-white/40 text-lg leading-relaxed mb-12 max-w-md mx-auto font-light">
            Your syndicate has been logged into the tactical archives. Encryption keys have been dispatched to the leader's endpoint.
          </p>

          <div className="space-y-8 mb-16">
            <div className="p-8 rounded-[2rem] bg-white/[0.03] border border-white/5 relative group">
              <div className="text-[10px] text-white/20 font-black uppercase tracking-[0.4em] mb-3">Unit Identifier</div>
              <div className="text-3xl font-mono font-black text-primary tracking-tighter">
                {successData.registration_id}
              </div>
            </div>
            <div className="p-8 rounded-[2rem] bg-white/[0.03] border border-white/5 relative group">
              <div className="text-[10px] text-white/20 font-black uppercase tracking-[0.4em] mb-3">Encryption Key</div>
              <div className="text-3xl font-mono font-black text-accent tracking-tighter">
                {successData.team_password}
              </div>
              <div className="mt-4 text-[9px] font-bold text-destructive uppercase tracking-widest opacity-50">CRITICAL: DO NOT LEAK THIS HASH</div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-5 justify-center">
            <Link to="/hackathon-login" className="px-10 py-5 bg-white text-background font-black rounded-2xl shadow-xl hover:bg-primary transition-all duration-500 flex items-center justify-center gap-3 uppercase tracking-widest text-[11px]">
              Access Hub <ChevronRight size={18} />
            </Link>
            <Link to="/" className="px-10 py-5 border border-white/10 text-white/40 font-black rounded-2xl hover:text-white hover:bg-white/5 transition-all duration-500 uppercase tracking-widest text-[11px]">
              Exit System
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-body selection:bg-primary/30 relative overflow-x-hidden">
      {/* ── BACKGROUND VISUALS ── */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 grid-bg-premium opacity-30"></div>
        <div className="absolute inset-0 mesh-gradient opacity-40"></div>
        <div className="absolute top-[-200px] left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-primary/5 rounded-full blur-[150px] animate-pulse-glow"></div>
      </div>

      <nav className="sticky top-0 z-50 border-b border-white/5 bg-background/60 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto px-10 h-24 flex items-center justify-between">
          <Link to="/" className="text-3xl font-mono font-black tracking-tighter text-white">
            ASTRYX<span className="text-primary">.</span>
          </Link>
          <Link to="/" className="flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.4em] text-white/30 hover:text-primary transition-all group">
            <ChevronLeft size={16} /> Back To Home 
          </Link>
        </div>
      </nav>

      {/* Banner */}
      <div className="relative py-24 md:py-32 overflow-hidden text-center px-10">
        <div className="relative z-10 max-w-4xl mx-auto">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-3 px-5 py-2 rounded-full border border-primary/30 bg-primary/5 font-black text-[9px] uppercase tracking-[0.3em] text-primary mb-10"
          >
            <CircleDot size={14} className="fill-primary animate-pulse" /> Registration Open
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-8xl font-black tracking-tighter mb-8 text-white leading-[0.9]"
          >
            {settings.event_name.split(' ').slice(0, -1).join(' ')} <span className="gradient-text-premium">{settings.event_name.split(' ').pop()}</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-white/40 text-xl mb-16 max-w-2xl mx-auto font-light leading-relaxed"
          >
            {settings.event_description || '48 hours of pure creation. Break the limits, build the impossible, and secure the top spot.'}
          </motion.p>

          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="flex flex-wrap justify-center gap-12 text-[10px] text-white/40 font-black uppercase tracking-[0.3em]"
          >
            <span className="flex items-center gap-3"><Calendar size={18} className="text-primary" /> {settings.event_date}</span>
            <span className="flex items-center gap-3"><MapPin size={18} className="text-primary" /> {settings.event_location}</span>
            <span className="flex items-center gap-3"><Users size={18} className="text-primary" /> SYNDICATE OF {settings.min_team_size}–{settings.max_team_size}</span>
          </motion.div>
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-10 py-24">
        {!settings.registration_open && (
          <div className="mb-20 p-10 rounded-[3rem] border border-destructive/30 bg-destructive/5 text-center">
            <h2 className="text-2xl font-black text-destructive mb-3 uppercase tracking-widest">Registration closed</h2>
            <p className="text-white/40 text-sm font-bold uppercase tracking-widest">Registration for this operation is currently locked by admin</p>
          </div>
        )}

        {isLoadingSettings ? (
          <div className="flex items-center justify-center py-32 text-primary">
            <Loader2 className="animate-spin" size={48} />
          </div>
        ) : settings.registration_open ? (
          <>
        {isMember && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="mb-10 p-8 rounded-[2.5rem] glass-panel border-primary/30 bg-primary/5 flex items-center gap-6">
            <div className="w-14 h-14 rounded-2xl bg-primary/20 flex items-center justify-center text-primary">
              <Zap size={24} className="fill-primary" />
            </div>
            <div className="flex-1">
              <strong className="text-primary text-[10px] font-black uppercase tracking-[0.4em] block">Member Protocol Active</strong>
              <p className="text-white/40 text-xs font-light mt-1">Identity verified. Leader synchronization complete.</p>
            </div>
            <Link to="/member-dashboard" className="text-[9px] font-black uppercase tracking-widest text-white/40 hover:text-white transition-colors">← Dashboard</Link>
          </motion.div>
        )}

        {error && (
          <div className="mb-10 p-8 rounded-[2.5rem] bg-destructive/10 border border-destructive/20 text-destructive text-[11px] font-black uppercase tracking-widest flex items-center gap-4">
            <AlertCircle size={24} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-12">
          {/* 🍯 Honeypot */}
          <div className="hidden" aria-hidden="true">
            <input 
              type="text" 
              name="full_name_validation" 
              tabIndex={-1} 
              autoComplete="off"
              value={hpField}
              onChange={e => setHpField(e.target.value)}
            />
          </div>

          {/* Team Info */}
          <div className="glass-panel p-10 md:p-16 rounded-[4rem] shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent"></div>
            <h3 className="flex items-center gap-4 text-[11px] font-black text-primary uppercase tracking-[0.4em] mb-12">
              <Users size={18} /> // Team Details
            </h3>
            <div className="grid gap-10">
              <div className="space-y-4">
                <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40 ml-6">Team Name <span className="text-primary">*</span></label>
                <input
                  type="text"
                  placeholder="Enter your team name"
                  required
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-6 text-sm font-black uppercase tracking-[0.2em] outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all text-white placeholder:text-white/10"
                  value={formData.team_name}
                  onChange={e => handleInputChange('team_name', e.target.value)}
                />
              </div>
              <div className="space-y-4">
                <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40 ml-6">Team Size <span className="text-primary">*</span></label>
                <div className="relative">
                  <select
                    required
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-6 text-sm font-black uppercase tracking-[0.2em] outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all text-white appearance-none cursor-pointer"
                    value={teamSize || ''}
                    onChange={e => setTeamSize(parseInt(e.target.value))}
                  >
                    <option value="" className="bg-background">Select size...</option>
                    {Array.from({ length: settings.max_team_size - settings.min_team_size + 1 }, (_, i) => settings.min_team_size + i).map(size => (
                      <option key={size} value={size} className="bg-background">{size} Members</option>
                    ))}
                  </select>
                  <div className="absolute right-8 top-1/2 -translate-y-1/2 pointer-events-none text-white/20">
                    <ChevronRight size={18} className="rotate-90" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Team Leader */}
          <div className="glass-panel p-10 md:p-16 rounded-[4rem] shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent"></div>
            <h3 className="flex items-center gap-4 text-[11px] font-black text-primary uppercase tracking-[0.4em] mb-12">
              <Zap size={18} /> // Team Leader (Member 1)
            </h3>
            <div className="grid md:grid-cols-2 gap-10">
              <div className="space-y-4">
                <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40 ml-6">Full Name <span className="text-primary">*</span></label>
                <input type="text" placeholder="LEADER NAME" required className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-6 text-sm font-black uppercase tracking-widest outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all text-white placeholder:text-white/10" value={formData.l_name} onChange={e => handleInputChange('l_name', e.target.value)} />
              </div>
              <div className="space-y-4">
                <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40 ml-6">Email <span className="text-primary">*</span></label>
                <input type="email" placeholder="email@example.com" required className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-6 text-sm font-black uppercase tracking-widest outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all text-white placeholder:text-white/10" value={formData.l_email} onChange={e => handleInputChange('l_email', e.target.value)} />
              </div>
              <div className="space-y-4">
                <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40 ml-6">Phone <span className="text-primary">*</span></label>
                <input type="tel" placeholder="+91 XXXXX XXXXX" required className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-6 text-sm font-black uppercase tracking-widest outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all text-white placeholder:text-white/10" value={formData.l_phone} onChange={e => handleInputChange('l_phone', e.target.value)} />
              </div>
              <div className="space-y-4">
                <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40 ml-6">College / University <span className="text-primary">*</span></label>
                <input type="text" placeholder="Instution name" required className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-6 text-sm font-black uppercase tracking-widest outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all text-white placeholder:text-white/10" value={formData.l_college} onChange={e => handleInputChange('l_college', e.target.value)} />
              </div>
              {formData.l_member_id && (
                <div className="md:col-span-2 space-y-4">
                  <label className="text-[10px] font-black uppercase tracking-[0.3em] text-primary ml-6">Verified Member ID</label>
                  <input type="text" readOnly className="w-full bg-primary/5 border border-primary/20 rounded-2xl px-8 py-6 text-sm font-black text-primary cursor-default uppercase tracking-widest" value={formData.l_member_id} />
                </div>
              )}
            </div>
          </div>

          {/* Member 2-4 (Dynamic) */}
          <AnimatePresence>
            {[2, 3, 4].map(num => (
              teamSize >= num && (
                <motion.div
                  key={num}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="glass-card p-10 md:p-16 rounded-[3.5rem] border-white/5 bg-white/[0.02]"
                >
                  <h3 className="flex items-center gap-4 text-[10px] font-black text-white/20 uppercase tracking-[0.4em] mb-12">
                    <User size={16} /> // Member {num}
                  </h3>
                  <div className="grid md:grid-cols-2 gap-10">
                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40 ml-6">Full Name</label>
                      <input type="text" placeholder="Full Name" className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-5 text-sm font-black uppercase tracking-widest outline-none focus:border-primary/30 transition-all text-white placeholder:text-white/10" value={(formData as any)[`m${num}_name`]} onChange={e => handleInputChange(`m${num}_name`, e.target.value)} />
                    </div>
                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40 ml-6">Email</label>
                      <input type="email" placeholder="email@gmail.com" className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-5 text-sm font-black uppercase tracking-widest outline-none focus:border-primary/30 transition-all text-white placeholder:text-white/10" value={(formData as any)[`m${num}_email`]} onChange={e => handleInputChange(`m${num}_email`, e.target.value)} />
                    </div>
                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40 ml-6">Phone</label>
                      <input type="tel" placeholder="+91 XXXXX XXXXX" className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-5 text-sm font-black uppercase tracking-widest outline-none focus:border-primary/30 transition-all text-white placeholder:text-white/10" value={(formData as any)[`m${num}_phone`]} onChange={e => handleInputChange(`m${num}_phone`, e.target.value)} />
                    </div>
                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40 ml-6">College / Institution</label>
                      <input type="text" placeholder="Institution name" className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-5 text-sm font-black uppercase tracking-widest outline-none focus:border-primary/30 transition-all text-white placeholder:text-white/10" value={(formData as any)[`m${num}_college`]} onChange={e => handleInputChange(`m${num}_college`, e.target.value)} />
                    </div>
                  </div>
                </motion.div>
              )
            ))}
          </AnimatePresence>

          {/* Payment Section */}
          <AnimatePresence>
            {teamSize >= 2 && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-panel p-10 md:p-20 rounded-[4rem] shadow-2xl text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent"></div>
                <h3 className="flex items-center justify-center gap-4 text-[11px] font-black text-primary uppercase tracking-[0.4em] mb-12">
                  <CreditCard size={18} /> // Registration Fee Payment
                </h3>

                {settings.banner_url && (
                  <div className="mb-16 -mx-10 md:-mx-20 -mt-10 md:-mt-20 overflow-hidden relative group">
                    <div className="absolute inset-0 bg-background/40 group-hover:bg-transparent transition-colors duration-1000"></div>
                    <img src={settings.banner_url} alt="Banner" className="w-full h-64 object-cover" />
                  </div>
                )}
                
                <div className="inline-block px-12 py-8 bg-primary/5 border border-dashed border-primary/30 rounded-[2.5rem] mb-12 shadow-[0_0_50px_rgba(195,100,50,0.1)]">
                  <div className="text-[10px] font-black uppercase tracking-[0.5em] text-white/30 mb-3">Total Fee</div>
                  <div className="text-5xl font-black tracking-tighter text-primary">{settings.registration_fee}</div>
                </div>

                <p className="text-white/40 text-lg mb-16 max-w-lg mx-auto leading-relaxed font-light">
                  Please pay the exact registration fee by scanning the QR code below. Then enter your transaction reference ID.
                </p>

                <div className="mb-16">
                  {settings.qr_code_url ? (
                    <div className="relative inline-block group">
                      <div className="absolute -inset-4 bg-primary/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>
                      <img src={settings.qr_code_url} alt="Payment QR" className="relative w-56 h-56 mx-auto rounded-3xl border-2 border-white/5 p-4 bg-white object-contain shadow-2xl" />
                    </div>
                  ) : (
                    <div className="w-56 h-56 mx-auto rounded-3xl border-2 border-dashed border-white/10 flex items-center justify-center text-white/20 text-[10px] font-black uppercase tracking-widest p-8 text-center">
                      Payment Link Restricted
                    </div>
                  )}
                </div>

                <div className="text-left space-y-10 max-w-lg mx-auto">
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40 ml-8">Transaction Reference ID <span className="text-primary">*</span></label>
                    <input
                      type="text"
                      placeholder="e.g. UPI_REF_ID_000000"
                      required
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-6 text-sm font-black uppercase tracking-widest outline-none focus:border-primary/50 transition-all text-white placeholder:text-white/10"
                      value={formData.payment_ref}
                      onChange={e => handleInputChange('payment_ref', e.target.value)}
                    />
                  </div>

                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40 ml-8">Payment Log Export <span className="text-primary">*</span></label>
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        required
                        className="hidden"
                        id="slip-upload"
                        onChange={e => setPaymentSlip(e.target.files?.[0] || null)}
                      />
                      <label
                        htmlFor="slip-upload"
                        className={`w-full flex items-center justify-center gap-6 px-8 py-10 border-2 border-dashed rounded-[2rem] cursor-pointer transition-all duration-500 ${paymentSlip ? 'border-primary bg-primary/5 text-primary shadow-[0_0_40px_rgba(195,100,50,0.1)]' : 'border-white/10 hover:border-primary/40 text-white/20'}`}
                      >
                        {paymentSlip ? (
                          <>
                            <FileText size={32} />
                            <div className="text-left">
                              <div className="text-sm font-black uppercase tracking-widest truncate max-w-[200px]">{paymentSlip.name}</div>
                              <div className="text-[9px] font-bold uppercase tracking-widest opacity-50 mt-1">Exported Successfully</div>
                            </div>
                          </>
                        ) : (
                          <>
                            <Upload size={32} />
                            <div className="text-left">
                              <div className="text-sm font-black uppercase tracking-widest">Select Intelligence File</div>
                              <div className="text-[9px] font-bold uppercase tracking-widest opacity-50 mt-1">PNG, JPG or PDF (MAX 5MB)</div>
                            </div>
                          </>
                        )}
                      </label>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="submit"
            disabled={isSubmitting}
            className="group relative w-full py-6 bg-white text-background font-black rounded-3xl overflow-hidden hover:scale-[1.02] active:scale-[0.98] transition-all duration-500 shadow-[0_30px_60px_rgba(255,255,255,0.1)]"
          >
            <div className="absolute inset-0 bg-primary translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
            <span className="relative z-10 flex items-center justify-center gap-4 uppercase tracking-[0.3em] text-sm">
              {isSubmitting ? <Loader2 className="animate-spin" size={24} /> : (
                <>
                  Finalize Authorization <ChevronRight size={20} />
                </>
              )}
            </span>
          </button>
        </form>
          </>
        ) : null}
      </main>
    </div>
  );
};

export default HackathonRegister;
