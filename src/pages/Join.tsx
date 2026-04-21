import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  ChevronLeft, 
  ChevronRight, 
  Zap, 
  Code2, 
  Users, 
  Rocket, 
  Check,
  Mail,
  Phone,
  Calendar,
  User,
  Building,
  Loader2,
  Cpu,
  Trophy,
  Briefcase,
  Github,
  Linkedin,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import bcrypt from 'bcryptjs';
import { rateLimit } from '@/utils/rateLimit';

const Join = () => {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [regId, setRegId] = useState('');
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dob: '',
    college: '',
    year: '',
    branch: '',
    interests: [] as string[],
    experience: '',
    whyJoin: '',
    github: '',
    linkedin: '',
    hp_email: '' // 🍯 Honeypot field (hidden from humans)
  });
  const [humanInteraction, setHumanInteraction] = useState(false);

  useEffect(() => {
    const handleInteraction = () => setHumanInteraction(true);
    window.addEventListener('mousemove', handleInteraction, { once: true });
    window.addEventListener('keydown', handleInteraction, { once: true });
    return () => {
      window.removeEventListener('mousemove', handleInteraction);
      window.removeEventListener('keydown', handleInteraction);
    };
  }, []);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ msg: string, type: 'error' | 'success' } | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const showToast = (msg: string, type: 'error' | 'success' = 'error') => {
    setToast({ msg, type });
  };

  const validateStep = (s: number) => {
    const newErrors: Record<string, string> = {};
    if (s === 1) {
      if (!formData.firstName.trim()) newErrors.firstName = 'Please enter your first name.';
      if (!formData.lastName.trim()) newErrors.lastName = 'Please enter your last name.';
      if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Please enter a valid email address.';
      if (!formData.phone.trim() || !/^[+\d\s\-()]{7,15}$/.test(formData.phone)) newErrors.phone = 'Please enter a valid phone number.';
    } else if (s === 2) {
      if (!formData.college.trim()) newErrors.college = 'Please enter your college name.';
      if (!formData.year) newErrors.year = 'Please select your year.';
      if (!formData.branch) newErrors.branch = 'Please select your branch.';
      if (formData.interests.length === 0) newErrors.interest = 'Please select at least one area of interest.';
    } else if (s === 3) {
      if (!formData.experience) newErrors.experience = 'Please select your experience level.';
      if (formData.whyJoin.trim().length < 30) newErrors.whyJoin = 'Please tell us why you want to join (min 30 characters).';
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      showToast('Please fill in all required fields correctly.', 'error');
      return false;
    }
    return true;
  };

  const nextStep = () => {
    if (validateStep(step)) {
      setStep(prev => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const prevStep = () => {
    setStep(prev => prev - 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleInterest = (val: string) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.includes(val) 
        ? prev.interests.filter(i => i !== val) 
        : [...prev.interests, val]
    }));
    setErrors(prev => ({ ...prev, interest: '' }));
  };
  const submitForm = async () => {
    if (!validateStep(3)) return;
    
    // 🛡️ SECURITY: Prevent Spam
    const isBlocked = rateLimit.check('join');
    if (isBlocked.isBlocked) {
      showToast(`Too many submissions. Please wait ${Math.ceil(isBlocked.timeLeft / 60)} minutes.`, 'error');
      return;
    }

    // 🍯 HONEYPOT & BEHAVIORAL CHECK
    if (formData.hp_email || !humanInteraction) {
      console.warn("Security Alert: Automated submission attempt blocked.");
      setIsSuccess(true); // Fake success to confuse the bot
      return;
    }

    setIsSubmitting(true);
    try {
      // Secure, unique ID generation
      const generatedId = 'ASTX-2026-' + Math.random().toString(36).substr(2, 6).toUpperCase();
      
      const { data, error } = await supabase
        .from('applications')
        .insert([{
          id: generatedId,
          name: `${formData.firstName} ${formData.lastName}`,
          email: formData.email,
          phone: formData.phone,
          college: formData.college,
          branch: formData.branch,
          year: formData.year,
          experience: formData.experience,
          interests: formData.interests,
          dob: formData.dob,
          why_join: formData.whyJoin,
          github_url: formData.github,
          linkedin_url: formData.linkedin,
          status: 'pending'
        }])
        .select()
        .single();

      if (error) throw error;

      rateLimit.recordAttempt('join', false); // Record as attempt to count against rate limit
      setRegId(generatedId);
      setIsSuccess(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e: any) {
      console.error("Submission error:", e.message);
      showToast('System validation failed. Please ensure all data is correct.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-[#e5e7eb] font-display selection:bg-primary/30 relative overflow-x-hidden">
      {/* ── Ambient Background ── */}
      <div className="fixed top-[-120px] left-[-120px] w-[500px] h-[500px] rounded-full bg-[#32ffda]/[0.06] blur-[100px] pointer-events-none z-0"></div>
      <div className="fixed bottom-[-80px] right-[-80px] w-[400px] h-[400px] rounded-full bg-[#a855f7]/[0.06] blur-[100px] pointer-events-none z-0"></div>
      <div className="fixed inset-0 grid-bg opacity-20 pointer-events-none z-0"></div>

      {/* ── Navbar ── */}
      <nav className="sticky top-0 z-50 border-b border-[#202024]/60 bg-[#0a0a0c]/85 backdrop-blur-xl">
        <div className="max-w-[1100px] mx-auto px-6 h-[60px] flex items-center justify-between">
          <Link to="/" className="text-xl font-mono font-bold tracking-widest text-[#32ffda] text-glow">ASTRYX</Link>
          <Link to="/" className="flex items-center gap-1.5 text-[0.85rem] text-[#71717a] hover:text-[#32ffda] transition-colors font-mono uppercase">
            <ChevronLeft size={14} /> Back to Home
          </Link>
        </div>
      </nav>

      {/* ── Page Content ── */}
      <div className="relative z-10 max-w-[1100px] mx-auto px-6 py-12 md:py-20 lg:py-24">
        <div className="grid lg:grid-cols-[1fr_1.6fr] gap-16 items-start">
          
          {/* Left Panel: Info */}
          <motion.aside 
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:sticky lg:top-20"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#32ffda]/30 bg-[#32ffda]/[0.06] font-mono text-[0.78rem] text-[#32ffda] mb-6">
              <Zap size={12} className="fill-[#32ffda]" /> Applications Open
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-[2.8rem] font-bold tracking-tight leading-[1.15] mb-4">
              Join <span className="gradient-text">Astryx</span><br/>Technical Club
            </h1>
            <p className="text-[0.97rem] text-[#71717a] leading-relaxed mb-8 max-w-md">
              Be part of a community that builds, breaks, and innovates. Apply below and take the first step toward turning your ideas into reality.
            </p>

            <div className="space-y-3.5 mb-10">
              {[
                { icon: <Code2 size={16} />, title: "Hands-on Projects", desc: "Work on real-world projects with expert mentorship.", color: 'cyan' },
                { icon: <Cpu size={16} />, title: "Workshops & Events", desc: "Exclusive access to hackathons, CTFs, and tech talks.", color: 'purple' },
                { icon: <Users size={16} />, title: "Strong Network", desc: "Connect with developers, designers, and industry pros.", color: 'cyan' },
                { icon: <Rocket size={16} />, title: "Career Growth", desc: "Build your portfolio and get noticed by top companies.", color: 'purple' }
              ].map((perk, i) => (
                <div key={i} className="flex gap-3 p-3.5 rounded-xl bg-[#121214]/80 border border-[#202024] hover:border-[#32ffda]/30 transition-all group">
                  <div className={`w-[34px] h-[34px] rounded-lg flex items-center justify-center shrink-0 ${perk.color === 'cyan' ? 'bg-[#32ffda]/10 text-[#32ffda]' : 'bg-[#a855f7]/10 text-[#a855f7]'}`}>
                    {perk.icon}
                  </div>
                  <div>
                    <h4 className="font-semibold text-[0.9rem] leading-none mb-1">{perk.title}</h4>
                    <p className="text-[0.78rem] text-[#71717a] leading-relaxed">{perk.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-10">
              <div className="text-center">
                <div className="text-3xl font-mono font-bold text-[#32ffda]">150+</div>
                <div className="text-[0.75rem] text-[#71717a] uppercase tracking-wider mt-0.5">Members</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-mono font-bold text-[#32ffda]">40+</div>
                <div className="text-[0.75rem] text-[#71717a] uppercase tracking-wider mt-0.5">Events/yr</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-mono font-bold text-[#32ffda]">25+</div>
                <div className="text-[0.75rem] text-[#71717a] uppercase tracking-wider mt-0.5">Projects</div>
              </div>
            </div>
          </motion.aside>

          {/* Right Panel: Form Card */}
          <motion.div 
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="bg-[#0f0f11] border border-[#202024] rounded-[1.25rem] p-6 md:p-10 relative overflow-hidden shadow-2xl"
          >
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#32ffda] to-[#a855f7] opacity-100"></div>
            
            {isSuccess ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="py-8 text-center"
              >
                <div className="w-20 h-20 bg-[#32ffda]/12 rounded-full border-2 border-[#32ffda] flex items-center justify-center mx-auto mb-6 text-[#32ffda] shadow-[0_0_30px_rgba(50,255,218,0.3)]">
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', damping: 12, delay: 0.2 }}>
                    <Check size={36} />
                  </motion.div>
                </div>
                <h2 className="text-[1.8rem] font-bold mb-2.5">Application Sent! 🎉</h2>
                <p className="text-[#71717a] leading-relaxed max-w-[340px] mx-auto mb-6 text-[0.95rem]">
                  Thanks for applying to Astryx! Your application is now under review by our core team. You will be notified via email once your account is activated.
                </p>
                <div className="inline-block bg-[#32ffda]/[0.08] border border-[#32ffda]/20 px-4 py-2 rounded-lg font-mono text-[0.8rem] text-[#32ffda] tracking-wider mb-10 text-center">
                  🔖 APPLICATION REFERENCE ID: <br/> {regId}
                </div>
                <div className="flex flex-wrap gap-4 justify-center">
                  <Link to="/member-login" className="px-6 py-2.5 rounded-lg bg-[#32ffda] text-[#0a0a0c] text-[0.9rem] font-bold shadow-lg hover:shadow-[#32ffda]/30 transition-all">Go to Login</Link>
                  <Link to="/" className="px-6 py-2.5 rounded-lg border border-[#202024] text-[0.9rem] font-bold text-[#71717a] hover:text-[#e5e7eb] hover:border-[#3f3f46] transition-all">Back to Home</Link>
                </div>
              </motion.div>
            ) : (
              <>
                <div className="mb-8">
                  <h2 className="text-[1.4rem] font-bold font-mono text-[#32ffda] mb-1.5">// Application Form</h2>
                  <p className="text-[0.875rem] text-[#71717a]">Takes about 3 minutes. All fields marked <span className="text-[#ef4444]">*</span> are required.</p>
                </div>

                {/* Progress & Steps */}
                <div className="space-y-8 mb-8">
                  <div className="h-[3px] bg-[#202024] rounded-full overflow-hidden">
                    <motion.div animate={{ width: `${(step / 3) * 100}%` }} className="h-full bg-gradient-to-r from-[#32ffda] to-[#a855f7] transition-all duration-500" />
                  </div>
                  <div className="flex items-center justify-between relative px-1">
                    {[1, 2, 3].map((s) => (
                      <React.Fragment key={s}>
                        <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center font-mono text-[0.7rem] font-bold transition-all z-10 ${step > s ? 'bg-[#32ffda] border-[#32ffda] text-[#0a0a0c]' : step === s ? 'border-[#32ffda] text-[#32ffda] bg-[#32ffda]/[0.12]' : 'border-[#202024] text-[#71717a] bg-[#0f0f11]'}`}>
                          {step > s ? <Check size={12} strokeWidth={4} /> : s}
                        </div>
                        {s < 3 && <div className={`flex-1 h-[1px] mx-[-1px] ${step > s ? 'bg-[#32ffda]' : 'bg-[#202024]'}`} />}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  {step === 1 && (
                    <motion.div key="step1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="flex items-center gap-1.5 text-[0.82rem] font-semibold font-mono text-[#e5e7eb]">
                            <User size={13} className="text-[#71717a]" /> First Name <span className="text-[#ef4444] text-[0.7rem]">*</span>
                          </label>
                          <input 
                            type="text" 
                            placeholder="e.g. Aarav"
                            className={`w-full bg-[#121214] border ${errors.firstName ? 'border-[#ef4444] shadow-[0_0_0_3px_rgba(239,68,68,0.1)]' : 'border-[#202024]'} rounded-lg px-4 py-[0.7rem] text-[0.9rem] outline-none focus:border-[#32ffda] focus:shadow-[0_0_0_3px_rgba(50,255,218,0.12)] transition-all`}
                            value={formData.firstName}
                            onChange={e => {setFormData({...formData, firstName: e.target.value}); setErrors({...errors, firstName:''}); }}
                          />
                          {errors.firstName && <motion.p initial={{y:-10, opacity:0}} animate={{y:0, opacity:1}} className="text-[0.75rem] text-[#ef4444] mt-1">{errors.firstName}</motion.p>}
                        </div>
                        <div className="space-y-2">
                          <label className="flex items-center gap-1.5 text-[0.82rem] font-semibold font-mono text-[#e5e7eb]">Last Name <span className="text-[#ef4444] text-[0.7rem]">*</span></label>
                          <input 
                            type="text" 
                            placeholder="e.g. Sharma"
                            className={`w-full bg-[#121214] border ${errors.lastName ? 'border-[#ef4444] shadow-[0_0_0_3px_rgba(239,68,68,0.1)]' : 'border-[#202024]'} rounded-lg px-4 py-[0.7rem] text-[0.9rem] outline-none focus:border-[#32ffda] transition-all`}
                            value={formData.lastName}
                            onChange={e => {setFormData({...formData, lastName: e.target.value}); setErrors({...errors, lastName:''}); }}
                          />
                          {errors.lastName && <motion.p initial={{y:-10, opacity:0}} animate={{y:0, opacity:1}} className="text-[0.75rem] text-[#ef4444] mt-1">{errors.lastName}</motion.p>}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="flex items-center gap-1.5 text-[0.82rem] font-semibold font-mono text-[#e5e7eb]">
                          <Mail size={13} className="text-[#71717a]" /> Email Address <span className="text-[#ef4444] text-[0.7rem]">*</span>
                        </label>
                        <input 
                          type="email" 
                          placeholder="you@college.edu"
                          className={`w-full bg-[#121214] border ${errors.email ? 'border-[#ef4444] shadow-[0_0_0_3px_rgba(239,68,68,0.1)]' : 'border-[#202024]'} rounded-lg px-4 py-[0.7rem] text-[0.9rem] outline-none focus:border-[#32ffda] transition-all`}
                          value={formData.email}
                          onChange={e => {setFormData({...formData, email: e.target.value}); setErrors({...errors, email:''}); }}
                        />
                        {errors.email && <motion.p initial={{y:-10, opacity:0}} animate={{y:0, opacity:1}} className="text-[0.75rem] text-[#ef4444] mt-1">{errors.email}</motion.p>}
                      </div>

                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="flex items-center gap-1.5 text-[0.82rem] font-semibold font-mono text-[#e5e7eb]">
                            <Phone size={13} className="text-[#71717a]" /> Phone <span className="text-[#ef4444] text-[0.7rem]">*</span>
                          </label>
                          <input 
                            type="tel" 
                            placeholder="+91 98765 43210"
                            className={`w-full bg-[#121214] border ${errors.phone ? 'border-[#ef4444] shadow-[0_0_0_3px_rgba(239,68,68,0.1)]' : 'border-[#202024]'} rounded-lg px-4 py-[0.7rem] text-[0.9rem] outline-none focus:border-[#32ffda] transition-all`}
                            value={formData.phone}
                            onChange={e => {setFormData({...formData, phone: e.target.value}); setErrors({...errors, phone:''}); }}
                          />
                          {errors.phone && <motion.p initial={{y:-10, opacity:0}} animate={{y:0, opacity:1}} className="text-[0.75rem] text-[#ef4444] mt-1">{errors.phone}</motion.p>}
                        </div>
                        <div className="space-y-2">
                          {/* 🍯 Honeypot: Hidden from human users */}
                          <div className="hidden" aria-hidden="true">
                            <input 
                              type="text" 
                              name="hp_email" 
                              tabIndex={-1} 
                              autoComplete="off"
                              value={formData.hp_email}
                              onChange={e => setFormData({...formData, hp_email: e.target.value})}
                            />
                          </div>
                          <label className="flex items-center gap-1.5 text-[0.82rem] font-semibold font-mono text-[#e5e7eb]">
                            <Calendar size={13} className="text-[#71717a]" /> Date of Birth
                          </label>
                          <input 
                            type="date" 
                            className="w-full bg-[#121214] border border-[#202024] rounded-lg px-4 py-[0.7rem] text-[0.9rem] outline-none focus:border-[#32ffda] transition-all"
                            value={formData.dob}
                            onChange={e => setFormData({...formData, dob: e.target.value})}
                          />
                        </div>
                      </div>

                      <div className="pt-6 border-t border-[#202024] flex justify-end">
                        <button onClick={nextStep} className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#32ffda] text-[#0a0a0c] text-[0.9rem] font-bold shadow-lg hover:shadow-[#32ffda]/20 transition-all">
                          Next — Academics <ChevronRight size={16} strokeWidth={2.2} />
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {step === 2 && (
                    <motion.div key="step2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
                      <div className="space-y-2">
                        <label className="flex items-center gap-1.5 text-[0.82rem] font-semibold font-mono text-[#e5e7eb]">
                          <Building size={13} className="text-[#71717a]" /> College / University <span className="text-[#ef4444] text-[0.7rem]">*</span>
                        </label>
                        <input 
                          type="text" 
                          placeholder="e.g. IIT Bombay, VIT Vellore…"
                          className={`w-full bg-[#121214] border ${errors.college ? 'border-[#ef4444]' : 'border-[#202024]'} rounded-lg px-4 py-[0.7rem] text-[0.9rem] outline-none focus:border-[#32ffda] transition-all`}
                          value={formData.college}
                          onChange={e => {setFormData({...formData, college: e.target.value}); setErrors({...errors, college:''}); }}
                        />
                        {errors.college && <p className="text-[0.75rem] text-[#ef4444]">{errors.college}</p>}
                      </div>

                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-[0.82rem] font-semibold font-mono text-[#e5e7eb]">Year of Study <span className="text-[#ef4444] text-[0.7rem]">*</span></label>
                          <div className="relative">
                            <select 
                              className={`w-full bg-[#121214] border ${errors.year ? 'border-[#ef4444]' : 'border-[#202024]'} rounded-lg px-4 py-[0.7rem] text-[0.9rem] outline-none focus:border-[#32ffda] appearance-none cursor-pointer`}
                              value={formData.year}
                              onChange={e => {setFormData({...formData, year: e.target.value}); setErrors({...errors, year:''}); }}
                            >
                              <option value="">Select year</option>
                              <option value="1">1st Year</option>
                              <option value="2">2nd Year</option>
                              <option value="3">3rd Year</option>
                              <option value="4">4th Year</option>
                              <option value="pg">Postgraduate</option>
                            </select>
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[#71717a]">
                              <ChevronRight size={14} className="rotate-90" />
                            </div>
                          </div>
                          {errors.year && <p className="text-[0.75rem] text-[#ef4444]">{errors.year}</p>}
                        </div>
                        <div className="space-y-2">
                          <label className="text-[0.82rem] font-semibold font-mono text-[#e5e7eb]">Branch / Department <span className="text-[#ef4444] text-[0.7rem]">*</span></label>
                          <div className="relative">
                            <select 
                              className={`w-full bg-[#121214] border ${errors.branch ? 'border-[#ef4444]' : 'border-[#202024]'} rounded-lg px-4 py-[0.7rem] text-[0.9rem] outline-none focus:border-[#32ffda] appearance-none cursor-pointer`}
                              value={formData.branch}
                              onChange={e => {setFormData({...formData, branch: e.target.value}); setErrors({...errors, branch:''}); }}
                            >
                              <option value="">Select branch</option>
                              <option>Computer Science</option>
                              <option>Information Technology</option>
                              <option>Electronics & Communication</option>
                              <option>Electrical Engineering</option>
                              <option>Mechanical Engineering</option>
                              <option>Civil Engineering</option>
                              <option>Data Science / AI</option>
                              <option>Design</option>
                              <option>Other</option>
                            </select>
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[#71717a]">
                              <ChevronRight size={14} className="rotate-90" />
                            </div>
                          </div>
                          {errors.branch && <p className="text-[0.75rem] text-[#ef4444]">{errors.branch}</p>}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <label className="flex items-center gap-1.5 text-[0.82rem] font-semibold font-mono text-[#e5e7eb]">
                          <Cpu size={13} className="text-[#71717a]" /> Areas of Interest <span className="text-[#ef4444] text-[0.7rem]">*</span>
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                          {['Web Dev', 'AI / ML', 'Cybersecurity', 'Mobile Dev', 'Cloud / DevOps', 'UI / UX', 'IoT / Hardware', 'Blockchain'].map((int) => (
                            <button
                              key={int}
                              type="button"
                              onClick={() => toggleInterest(int)}
                              className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-[0.82rem] transition-all ${formData.interests.includes(int) ? 'bg-[#32ffda]/10 border-[#32ffda] text-[#32ffda]' : 'bg-[#121214] border-[#202024] text-[#71717a] hover:border-[#32ffda]/40'}`}
                            >
                              <div className={`w-4 h-4 rounded-sm border flex items-center justify-center transition-all ${formData.interests.includes(int) ? 'bg-[#32ffda] border-[#32ffda]' : 'border-[#71717a]'}`}>
                                {formData.interests.includes(int) && <Check size={10} className="text-[#0a0a0c]" strokeWidth={4} />}
                              </div>
                              {int}
                            </button>
                          ))}
                        </div>
                        {errors.interest && <p className="text-[0.75rem] text-[#ef4444]">{errors.interest}</p>}
                      </div>

                      <div className="pt-6 border-t border-[#202024] flex justify-between">
                        <button onClick={prevStep} className="flex items-center gap-2 px-6 py-2.5 rounded-lg border border-[#202024] text-[0.9rem] font-bold text-[#71717a] hover:text-[#e5e7eb] hover:border-[#3f3f46] transition-all">
                          <ChevronLeft size={16} /> Back
                        </button>
                        <button onClick={nextStep} className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#32ffda] text-[#0a0a0c] text-[0.9rem] font-bold shadow-lg hover:shadow-[#32ffda]/20 transition-all">
                          Next — About You <ChevronRight size={16} strokeWidth={2.2} />
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {step === 3 && (
                    <motion.div key="step3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
                      <div className="space-y-3">
                        <label className="text-[0.82rem] font-semibold font-mono text-[#e5e7eb]">Experience Level <span className="text-[#ef4444] text-[0.7rem]">*</span></label>
                        <div className="space-y-2">
                          {[
                            { id: 'Beginner', sub: 'Just starting out — little or no coding experience' },
                            { id: 'Intermediate', sub: 'Built a few projects, comfortable with at least one language' },
                            { id: 'Advanced', sub: 'Significant experience, internships or published projects' }
                          ].map((exp) => (
                            <button
                              key={exp.id}
                              type="button"
                              onClick={() => {setFormData({...formData, experience: exp.id}); setErrors({...errors, experience:''});}}
                              className={`w-full flex items-center gap-3.5 p-3.5 rounded-lg border text-left transition-all ${formData.experience === exp.id ? 'bg-[#32ffda]/[0.08] border-[#32ffda]' : 'bg-[#121214] border-[#202024] hover:border-[#32ffda]/40'}`}
                            >
                              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${formData.experience === exp.id ? 'border-[#32ffda]' : 'border-[#71717a]'}`}>
                                {formData.experience === exp.id && <div className="w-1.5 h-1.5 rounded-full bg-[#32ffda]" />}
                              </div>
                              <div>
                                <div className={`font-semibold text-[0.85rem] ${formData.experience === exp.id ? 'text-[#32ffda]' : ''}`}>{exp.id}</div>
                                <div className="text-[0.73rem] text-[#71717a] mt-0.5">{exp.sub}</div>
                              </div>
                            </button>
                          ))}
                        </div>
                        {errors.experience && <p className="text-[0.75rem] text-[#ef4444]">{errors.experience}</p>}
                      </div>

                      <div className="space-y-2">
                        <label className="flex items-center gap-1.5 text-[0.82rem] font-semibold font-mono text-[#e5e7eb]">
                          <Zap size={13} className="text-[#71717a]" /> Why do you want to join Astryx? <span className="text-[#ef4444] text-[0.7rem]">*</span>
                        </label>
                        <textarea 
                          placeholder="Tell us what excites you about Astryx and what you hope to contribute or gain…"
                          rows={4}
                          maxLength={500}
                          className={`w-full bg-[#121214] border ${errors.whyJoin ? 'border-[#ef4444]' : 'border-[#202024]'} rounded-lg px-4 py-[0.7rem] text-[0.9rem] outline-none focus:border-[#32ffda] transition-all resize-none leading-relaxed`}
                          value={formData.whyJoin}
                          onChange={e => {setFormData({...formData, whyJoin: e.target.value}); setErrors({...errors, whyJoin:''}); }}
                        />
                        <div className="flex justify-between items-center text-[0.72rem] font-mono">
                          {errors.whyJoin ? <p className="text-[#ef4444]">{errors.whyJoin}</p> : <div />}
                          <div className={`transition-colors ${formData.whyJoin.length >= 500 ? 'text-[#ef4444]' : formData.whyJoin.length >= 450 ? 'text-[#f59e0b]' : 'text-[#71717a]'}`}>
                            {formData.whyJoin.length} / 500
                          </div>
                        </div>
                      </div>

                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="flex items-center gap-1.5 text-[0.82rem] font-semibold font-mono text-[#e5e7eb]">
                            <Github size={13} className="text-[#71717a]" /> GitHub / Portfolio URL
                          </label>
                          <input 
                            type="url" 
                            placeholder="https://github.com/yourusername"
                            className="w-full bg-[#121214] border border-[#202024] rounded-lg px-4 py-[0.7rem] text-[0.9rem] outline-none focus:border-[#32ffda] transition-all"
                            value={formData.github}
                            onChange={e => setFormData({...formData, github: e.target.value})}
                          />
                          <p className="text-[0.75rem] text-[#71717a] flex items-center gap-1.5"><AlertCircle size={12} /> Optional — helps us understand your work</p>
                        </div>
                        <div className="space-y-2">
                          <label className="flex items-center gap-1.5 text-[0.82rem] font-semibold font-mono text-[#e5e7eb]">
                            <Linkedin size={13} className="text-[#71717a]" /> LinkedIn Profile
                          </label>
                          <input 
                            type="url" 
                            placeholder="https://linkedin.com/in/yourprofile"
                            className="w-full bg-[#121214] border border-[#202024] rounded-lg px-4 py-[0.7rem] text-[0.9rem] outline-none focus:border-[#32ffda] transition-all"
                            value={formData.linkedin}
                            onChange={e => setFormData({...formData, linkedin: e.target.value})}
                          />
                        </div>
                      </div>

                      <div className="pt-6 border-t border-[#202024] flex justify-between">
                        <button onClick={prevStep} className="flex items-center gap-2 px-6 py-2.5 rounded-lg border border-[#202024] text-[0.9rem] font-bold text-[#71717a] hover:text-[#e5e7eb] hover:border-[#3f3f46] transition-all">
                          <ChevronLeft size={16} /> Back
                        </button>
                        <button 
                          onClick={submitForm} 
                          disabled={isSubmitting}
                          className="flex items-center gap-2 px-8 py-3 rounded-lg bg-[#32ffda] text-[#0a0a0c] text-[0.9rem] font-bold shadow-[0_0_20px_rgba(50,255,218,0.4)] hover:shadow-[#32ffda]/40 transition-all disabled:opacity-50"
                        >
                          {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : <Rocket size={18} strokeWidth={2.5} />}
                          {isSubmitting ? 'SUBMITTING...' : 'Submit Application'}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}
          </motion.div>
        </div>
      </div>

      {/* ── Toast ── */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className={`fixed bottom-6 right-6 z-[999] px-5 py-3 rounded-lg border shadow-2xl flex items-center gap-2.5 text-[0.85rem] max-w-[320px] ${toast.type === 'error' ? 'bg-[#0f0f11] border-[#ef4444]/40 text-[#ef4444]' : 'bg-[#0f0f11] border-[#32ffda]/40 text-[#32ffda]'}`}
          >
            {toast.type === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Join;
