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
    return () => {
      window.removeEventListener('scroll', handleInteraction);
      window.removeEventListener('mousemove', handleInteraction);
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
    const SERVICE_ID = "service_7248o76"; 
    const TEMPLATE_ID = "template_zezlkv2";
    const PUBLIC_KEY = "ugD42HNtWLu3EBNep";

    // 🛡️ Initialize EmailJS
    emailjs.init(PUBLIC_KEY);

    console.log("🚀 Attempting to send confirmation email to:", leaderEmail);

    if (SERVICE_ID.includes('placeholder')) {
      console.warn("EmailJS not configured. Skipping automated email.");
      return;
    }

    try {
      const response = await emailjs.send(
        SERVICE_ID,
        TEMPLATE_ID,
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
        PUBLIC_KEY
      );
      console.log('✅ EmailJS Response:', response.status, response.text);
    } catch (error: any) {
      console.error('❌ CRITICAL: Automated email delivery failed:', error);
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
      rateLimit.recordAttempt('hackathon_reg', false); // Count as attempt
      window.scrollTo({ top: 0, behavior: 'smooth' });

    } catch (err: any) {
      console.error('Registration Security Error:', err.message);
      setError('❌ System Validation Intercepted. Please check your network or try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (successData) {
    return (
      <div className="min-h-screen bg-[#0a0a0c] text-[#e5e7eb] flex items-center justify-center p-6 relative font-display">
        <div className="absolute inset-0 grid-bg opacity-10 pointer-events-none"></div>
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-[580px] w-full bg-[#0f0f11] border border-[#202024] p-10 md:p-14 rounded-[1.25rem] text-center shadow-2xl relative"
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#32ffda] to-transparent"></div>

          <div className="w-20 h-20 bg-[#32ffda]/10 rounded-full flex items-center justify-center mx-auto mb-8 border border-[#32ffda]/30 text-[#32ffda] shadow-[0_0_30px_rgba(50,255,218,0.2)]">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', damping: 12 }}>
              <Zap size={40} className="fill-[#32ffda]" />
            </motion.div>
          </div>

          <h2 className="text-[1.8rem] font-bold mb-4">🎉 Registration Successful!</h2>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#32ffda]/10 border border-[#32ffda]/20 text-[#32ffda] text-[0.75rem] font-mono mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-[#32ffda] animate-pulse"></span>
            CREDENTIALS SENT TO LEADER EMAIL
          </div>
          <p className="text-[#71717a] text-[0.95rem] leading-relaxed mb-10 max-w-[420px] mx-auto">
            Your team has been registered. We've sent a copy of these details to your leader's email. Please save them securely:
          </p>

          <div className="space-y-6 mb-12">
            <div>
              <div className="text-[0.8rem] text-[#71717a] font-mono uppercase tracking-widest mb-2">Team ID (for login):</div>
              <div className="inline-block px-6 py-3 bg-[#32ffda]/[0.08] border border-[#32ffda]/20 rounded-lg font-mono text-xl font-bold text-[#32ffda] tracking-wider">
                {successData.registration_id}
              </div>
            </div>
            <div>
              <div className="text-[0.8rem] text-[#71717a] font-mono uppercase tracking-widest mb-2">Password (DO NOT LOSE THIS!):</div>
              <div className="inline-block px-6 py-3 bg-[#f59e0b]/[0.08] border border-[#f59e0b]/20 rounded-lg font-mono text-xl font-bold text-[#f59e0b] tracking-wider">
                {successData.team_password}
              </div>
            </div>
          </div>

          <p className="text-[#71717a] text-[0.85rem] mb-10 border-t border-[#202024] pt-8">
            We will review your payment reference. You can now log into your team dashboard.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/hackathon-login" className="px-8 py-3.5 bg-[#32ffda] text-[#0a0a0c] font-bold rounded-lg shadow-lg hover:shadow-[#32ffda]/30 transition-all flex items-center justify-center gap-2">
              Go to Team Login <ChevronRight size={18} />
            </Link>
            <Link to="/" className="px-8 py-3.5 border border-[#202024] text-[#71717a] font-bold rounded-lg hover:text-[#e5e7eb] hover:border-[#3f3f46] transition-all">
              Back to Home
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-[#e5e7eb] font-display selection:bg-primary/30 relative overflow-x-hidden">
      <nav className="sticky top-0 z-50 border-b border-[#202024]/60 bg-[#0a0a0c]/85 backdrop-blur-xl">
        <div className="max-w-[1000px] mx-auto px-6 h-[60px] flex items-center justify-between">
          <Link to="/" className="text-xl font-mono font-bold tracking-widest text-[#32ffda]">ASTRYX</Link>
          <Link to="/" className="flex items-center gap-1.5 text-[0.85rem] text-[#71717a] hover:text-[#32ffda] transition-colors font-mono uppercase">
            <ChevronLeft size={16} /> Back to Events
          </Link>
        </div>
      </nav>

      {/* Banner */}
      <div className="relative py-16 md:py-20 bg-gradient-to-br from-[#0a0a0c] to-[#121214] border-b border-[#202024] text-center px-6">
        <div className="absolute inset-0 grid-bg opacity-10 pointer-events-none"></div>
        <div className="relative z-10 max-w-[700px] mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#32ffda]/30 bg-[#32ffda]/[0.06] font-mono text-[0.78rem] text-[#32ffda] mb-6">
            <CircleDot size={10} className="fill-[#32ffda] animate-pulse" /> Registration Open
          </div>
          <h1 className="text-3xl md:text-[2.8rem] font-bold tracking-tight mb-4">
            {settings.event_name.split(' ').slice(0, -1).join(' ')} <span className="gradient-text">{settings.event_name.split(' ').pop()}</span>
          </h1>
          <p className="text-[#71717a] text-[0.95rem] mb-10">{settings.event_description || '48 hours. No rules. Just build. Compete with your team and win amazing prizes.'}</p>

          <div className="flex flex-wrap justify-center gap-6 text-[0.875rem] text-[#71717a] font-mono uppercase tracking-wider">
            <span className="flex items-center gap-2"><Calendar size={15} className="text-[#32ffda]" /> {settings.event_date}</span>
            <span className="flex items-center gap-2"><MapPin size={15} className="text-[#32ffda]" /> {settings.event_location}</span>
            <span className="flex items-center gap-2"><Users size={15} className="text-[#32ffda]" /> Teams of {settings.min_team_size}–{settings.max_team_size}</span>
          </div>
        </div>
      </div>

      <main className="max-w-[750px] mx-auto px-6 py-12 md:py-16">
        {!settings.registration_open && (
          <div className="mb-12 p-8 rounded-3xl border border-red-500/30 bg-red-500/5 text-center">
            <h2 className="text-xl font-bold text-red-500 mb-2">Registration Currently Closed</h2>
            <p className="text-sm text-[#71717a]">Registration for this event is currently disabled by the administration.</p>
          </div>
        )}

        {isLoadingSettings ? (
          <div className="flex items-center justify-center py-20 text-[#32ffda]">
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : settings.registration_open ? (
          <>
        {isMember && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 p-4 rounded-xl border border-[#32ffda]/30 bg-[#32ffda]/[0.05] flex items-center gap-4">
            <div className="text-xl">🎖️</div>
            <div className="flex-1">
              <strong className="text-[#32ffda] text-[0.875rem] block">Registering as Astryx Club Member</strong>
              <p className="text-[#71717a] text-[0.78rem] mt-0.5">Your leader details have been pre-filled. You can still edit them below.</p>
            </div>
            <Link to="/member-dashboard" className="text-[#71717a] text-[0.8rem] hover:text-[#e5e7eb] transition-colors font-mono">← Dashboard</Link>
          </motion.div>
        )}

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-[0.875rem] flex items-center gap-3">
            <AlertCircle size={18} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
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
          <div className="bg-[#0f0f11] border border-[#202024] p-8 rounded-[1.25rem] shadow-xl">
            <h3 className="flex items-center gap-2 font-mono text-[0.9rem] font-bold text-[#32ffda] mb-8">
              <Users size={16} /> // Team Details
            </h3>
            <div className="grid gap-6">
              <div className="space-y-2">
                <label className="text-[0.8rem] font-mono text-[#71717a]">Team Name <span className="text-[#ef4444]">*</span></label>
                <input
                  type="text"
                  placeholder="e.g. Binary Wolves"
                  required
                  className="w-full bg-[#121214] border border-[#202024] rounded-lg px-4 py-3 text-[0.95rem] outline-none focus:border-[#32ffda] transition-all"
                  value={formData.team_name}
                  onChange={e => handleInputChange('team_name', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[0.8rem] font-mono text-[#71717a]">Team Size <span className="text-[#ef4444]">*</span></label>
                <div className="relative">
                  <select
                    required
                    className="w-full bg-[#121214] border border-[#202024] rounded-lg px-4 py-3 text-[0.95rem] outline-none focus:border-[#32ffda] appearance-none cursor-pointer"
                    value={teamSize || ''}
                    onChange={e => setTeamSize(parseInt(e.target.value))}
                  >
                    <option value="">Select size...</option>
                    {Array.from({ length: settings.max_team_size - settings.min_team_size + 1 }, (_, i) => settings.min_team_size + i).map(size => (
                      <option key={size} value={size}>{size} Members</option>
                    ))}
                  </select>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[#71717a]">
                    <ChevronRight size={14} className="rotate-90" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Team Leader */}
          <div className="bg-[#0f0f11] border border-[#202024] p-8 rounded-[1.25rem] shadow-xl">
            <h3 className="flex items-center gap-2 font-mono text-[0.9rem] font-bold text-[#32ffda] mb-8">
              <Zap size={16} /> // Team Leader (Member 1)
            </h3>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[0.8rem] font-mono text-[#71717a]">Full Name <span className="text-[#ef4444]">*</span></label>
                <input type="text" placeholder="Full name" required className="w-full bg-[#121214] border border-[#202024] rounded-lg px-4 py-3 text-[0.95rem] outline-none focus:border-[#32ffda] transition-all" value={formData.l_name} onChange={e => handleInputChange('l_name', e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-[0.8rem] font-mono text-[#71717a]">Email <span className="text-[#ef4444]">*</span></label>
                <input type="email" placeholder="email@example.com" required className="w-full bg-[#121214] border border-[#202024] rounded-lg px-4 py-3 text-[0.95rem] outline-none focus:border-[#32ffda] transition-all" value={formData.l_email} onChange={e => handleInputChange('l_email', e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-[0.8rem] font-mono text-[#71717a]">Phone <span className="text-[#ef4444]">*</span></label>
                <input type="tel" placeholder="+91 XXXXX XXXXX" required className="w-full bg-[#121214] border border-[#202024] rounded-lg px-4 py-3 text-[0.95rem] outline-none focus:border-[#32ffda] transition-all" value={formData.l_phone} onChange={e => handleInputChange('l_phone', e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-[0.8rem] font-mono text-[#71717a]">College / University <span className="text-[#ef4444]">*</span></label>
                <input type="text" placeholder="Institution name" required className="w-full bg-[#121214] border border-[#202024] rounded-lg px-4 py-3 text-[0.95rem] outline-none focus:border-[#32ffda] transition-all" value={formData.l_college} onChange={e => handleInputChange('l_college', e.target.value)} />
              </div>
              {formData.l_member_id && (
                <div className="md:col-span-2 space-y-2">
                  <label className="text-[0.8rem] font-mono text-[#32ffda]">Member ID (auto-linked)</label>
                  <input type="text" readOnly className="w-full bg-[#32ffda]/[0.05] border border-[#32ffda]/30 rounded-lg px-4 py-3 text-[0.95rem] text-[#32ffda] cursor-default" value={formData.l_member_id} />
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
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-[#121214] border border-[#202024] p-8 rounded-[1rem] shadow-lg"
                >
                  <h3 className="flex items-center gap-2 font-mono text-[0.8rem] font-bold text-[#71717a] mb-6">
                    <User size={14} /> // Member {num}
                  </h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[0.75rem] font-mono text-[#71717a]">Full Name</label>
                      <input type="text" placeholder="Full name" className="w-full bg-[#0d0d0d] border border-[#202024] rounded-lg px-4 py-2.5 text-[0.9rem] outline-none focus:border-[#32ffda]" value={(formData as any)[`m${num}_name`]} onChange={e => handleInputChange(`m${num}_name`, e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[0.75rem] font-mono text-[#71717a]">Email</label>
                      <input type="email" placeholder="email@example.com" className="w-full bg-[#0d0d0d] border border-[#202024] rounded-lg px-4 py-2.5 text-[0.9rem] outline-none focus:border-[#32ffda]" value={(formData as any)[`m${num}_email`]} onChange={e => handleInputChange(`m${num}_email`, e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[0.75rem] font-mono text-[#71717a]">Phone</label>
                      <input type="tel" placeholder="+91 XXXXX XXXXX" className="w-full bg-[#0d0d0d] border border-[#202024] rounded-lg px-4 py-2.5 text-[0.9rem] outline-none focus:border-[#32ffda]" value={(formData as any)[`m${num}_phone`]} onChange={e => handleInputChange(`m${num}_phone`, e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[0.75rem] font-mono text-[#71717a]">College / University</label>
                      <input type="text" placeholder="Institution name" className="w-full bg-[#0d0d0d] border border-[#202024] rounded-lg px-4 py-2.5 text-[0.9rem] outline-none focus:border-[#32ffda]" value={(formData as any)[`m${num}_college`]} onChange={e => handleInputChange(`m${num}_college`, e.target.value)} />
                    </div>
                  </div>
                </motion.div>
              )
            ))}
          </AnimatePresence>

          {/* Payment Section */}
          <AnimatePresence>
            {teamSize >= 2 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-[#0f0f11] border border-[#202024] p-8 rounded-[1.25rem] shadow-xl text-center">
                <h3 className="flex items-center justify-center gap-2 font-mono text-[0.9rem] font-bold text-[#32ffda] mb-8">
                  <CreditCard size={16} /> // Registration Fee Payment
                </h3>

                {settings.banner_url && (
                  <div className="mb-10 -mx-8 -mt-8 overflow-hidden rounded-t-[1.25rem]">
                    <img src={settings.banner_url} alt="Banner" className="w-full h-48 object-cover" />
                  </div>
                )}
                <div className="inline-block px-8 py-5 bg-[#32ffda]/[0.05] border border-dashed border-[#32ffda]/40 rounded-xl mb-6">
                  <div className="text-3xl font-mono font-bold text-[#32ffda]">Total: {settings.registration_fee}</div>
                  <p className="text-[#71717a] text-[0.75rem] mt-1 font-mono uppercase tracking-widest">Fixed fee per team</p>
                </div>

                <p className="text-[#71717a] text-[0.9rem] mb-8 max-w-[450px] mx-auto leading-relaxed">
                  Please pay the exact registration fee by scanning the QR code below. Then enter your transaction reference ID.
                </p>

                <div className="mb-8">
                  {settings.qr_code_url ? (
                    <img src={settings.qr_code_url} alt="Payment QR" className="w-48 h-48 mx-auto rounded-xl border-2 border-[#202024] p-2 bg-white object-contain" />
                  ) : (
                    <div className="w-48 h-48 mx-auto rounded-xl border-2 border-dashed border-[#202024] flex items-center justify-center text-[#71717a] text-[0.8rem] font-mono p-4 text-center">
                      Payment QR not configured
                    </div>
                  )}
                </div>

                <div className="text-left space-y-2 max-w-[450px] mx-auto">
                  <label className="text-[0.8rem] font-mono text-[#71717a]">Transaction Reference ID <span className="text-[#ef4444]">*</span></label>
                  <input
                    type="text"
                    placeholder="e.g. UPI Ref ID or Transaction No."
                    required
                    className="w-full bg-[#121214] border border-[#202024] rounded-lg px-4 py-3 text-[0.95rem] outline-none focus:border-[#32ffda] mb-6"
                    value={formData.payment_ref}
                    onChange={e => handleInputChange('payment_ref', e.target.value)}
                  />

                  <div className="space-y-2">
                    <label className="text-[0.8rem] font-mono text-[#71717a]">Upload Payment Slip / Screenshot <span className="text-[#ef4444]">*</span></label>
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
                        className={`w-full flex items-center justify-center gap-3 px-4 py-8 border-2 border-dashed rounded-xl cursor-pointer transition-all ${paymentSlip ? 'border-[#32ffda] bg-[#32ffda]/5 text-[#32ffda]' : 'border-[#202024] hover:border-[#32ffda]/40 text-[#71717a]'}`}
                      >
                        {paymentSlip ? (
                          <>
                            <FileText size={24} />
                            <div className="text-left">
                              <div className="text-[0.9rem] font-bold truncate max-w-[200px]">{paymentSlip.name}</div>
                              <div className="text-[0.7rem] opacity-70">File selected successfully</div>
                            </div>
                          </>
                        ) : (
                          <>
                            <Upload size={24} />
                            <div className="text-left">
                              <div className="text-[0.9rem] font-bold">Choose a file...</div>
                              <div className="text-[0.7rem]">PNG, JPG or PDF (Max 5MB)</div>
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
            className="w-full py-4 bg-[#32ffda] text-[#0a0a0c] font-bold rounded-lg shadow-[0_0_20px_rgba(50,255,218,0.3)] hover:shadow-[#32ffda]/40 transition-all flex items-center justify-center gap-2 text-lg disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="animate-spin" size={20} /> : 'Register Team →'}
          </button>
        </form>
          </>
        ) : null}
      </main>
    </div>
  );
};

export default HackathonRegister;
