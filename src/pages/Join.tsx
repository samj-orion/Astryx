import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Logo from '@/components/Logo';
import Footer from '@/components/Footer';
import {
  ChevronLeft,
  ChevronRight,
  Zap,
  Code2,
  Users,
  Rocket,
  Check,
  Shield,
  AlertCircle,
  ArrowLeft,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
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
    university: '',
    year_of_study: '',
    department: '',
    interests: [] as string[],
    experience: '',
    why_join: '',
    github: '',
    linkedin: '',
    portfolio: '',
    skills: [] as string[],
    referral: '',
    hp_email: ''
  });
  const [humanInteraction, setHumanInteraction] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
      setHumanInteraction(true);
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('keydown', () => setHumanInteraction(true), { once: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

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
    if (s === 1) {
      if (!formData.firstName || !formData.lastName || !formData.email || !formData.phone || !formData.dob) {
        showToast('Identity synchronization incomplete.');
        return false;
      }
    } else if (s === 2) {
      if (!formData.university || !formData.year_of_study || !formData.department || formData.interests.length === 0) {
        showToast('Sector calibration incomplete.');
        return false;
      }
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
  };

  const toggleSkill = (val: string) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.includes(val)
        ? prev.skills.filter(i => i !== val)
        : [...prev.skills, val]
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(3)) return;

    const isBlocked = rateLimit.check('join');
    if (isBlocked.isBlocked) {
      showToast(`Flood protection active. Wait ${Math.ceil(isBlocked.timeLeft / 60)}m.`, 'error');
      return;
    }

    if (formData.hp_email || !humanInteraction) {
      setIsSuccess(true);
      return;
    }

    setIsSubmitting(true);
    try {
      const generatedId = 'ASTX-' + Math.random().toString(36).substr(2, 6).toUpperCase();

      const { error } = await supabase
        .from('applications')
        .insert([{
          id: generatedId,
          name: `${formData.firstName} ${formData.lastName}`,
          email: formData.email,
          phone: formData.phone,
          dob: formData.dob,
          college: formData.university,
          year: formData.year_of_study,
          branch: formData.department,
          interests: formData.interests,
          experience: formData.experience,
          why_join: formData.why_join,
          github_url: formData.github,
          linkedin_url: formData.linkedin,
          portfolio_url: formData.portfolio,
          skills: formData.skills,
          referral_source: formData.referral,
          status: 'pending'
        } as any]);

      if (error) throw error;

      rateLimit.recordAttempt('join', true);
      setRegId(generatedId);
      setIsSuccess(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e: any) {
      showToast(`System synchronization failure: ${e.message || 'Unknown Error'}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020202] text-white font-sans selection:bg-primary/20 overflow-x-hidden">
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute inset-0 bg-[#020202]"></div>
        <motion.div
          animate={{ y: ["0%", "100%", "0%"] }}
          transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
          className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-primary/30 to-transparent z-[5] blur-sm"
        ></motion.div>
        <motion.div
          animate={{ opacity: [0.1, 0.3, 0.1], scale: [1, 1.1, 1] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[10%] left-[20%] w-[60%] h-[60%] bg-primary/20 rounded-[100%] blur-[180px] rotate-[35deg] z-0"
        ></motion.div>
        <motion.div
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 300, repeat: Infinity, ease: "linear" }}
          className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] z-0 opacity-20"
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[40%] bg-primary/10 blur-[150px] rotate-[25deg] rounded-[100%]"></div>
        </motion.div>
      </div>

      <div
        className="fixed inset-0 z-[1] pointer-events-none opacity-30 transition-opacity duration-1000"
        style={{
          background: `radial-gradient(circle 800px at ${mousePos.x}px ${mousePos.y}px, rgba(195, 100, 50, 0.1), transparent 80%)`
        }}
      />

      <nav className="fixed top-0 left-0 right-0 z-50 w-full border-b border-white/5 bg-background/20 backdrop-blur-3xl h-20">
        <div className="w-full px-6 md:px-16 h-full flex items-center justify-between relative">
          <Link to="/" className="relative z-10">
            <Logo />
          </Link>
          <div className="flex items-center gap-8">
            <Link to="/" className="text-[10px] font-black uppercase tracking-[0.4em] text-white/30 hover:text-white transition-all flex items-center gap-3 group">
              <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" /> Home
            </Link>
          </div>
        </div>
      </nav>

      <main className="relative z-10 pt-32 md:pt-44 pb-20 md:pb-32 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full border border-white/10 bg-white/5 backdrop-blur-md text-[9px] font-black uppercase tracking-[0.4em] text-primary mb-8"
            >
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-[0_0_10px_rgba(195,100,50,1)]"></span>
              Enrollment Protocol
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-4xl xs:text-5xl md:text-8xl font-black tracking-tighter mb-6 uppercase"
            >
              Join the <span className="text-primary italic">CLUB</span>
            </motion.h1>
            <p className="text-base md:text-xl text-white/40 font-light max-w-2xl mx-auto">
              Secure your place in the next technological epoch. Start your synchronization.
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            className="glass-panel rounded-3xl md:rounded-[4rem] p-6 xs:p-10 md:p-20 relative overflow-hidden shadow-[0_50px_100px_rgba(0,0,0,0.6)] premium-blur border-white/10"
          >
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent opacity-40"></div>

            {isSuccess ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="py-12 text-center"
              >
                <div className="w-32 h-32 bg-primary/10 rounded-full border-2 border-primary/20 flex items-center justify-center mx-auto mb-10 text-primary shadow-[0_0_80px_rgba(195,100,50,0.2)]">
                  <Check size={56} strokeWidth={3} />
                </div>
                <h2 className="text-4xl font-black tracking-tighter mb-6 text-white uppercase">Sync Complete</h2>
                <p className="text-white/30 leading-relaxed max-w-md mx-auto mb-12 text-[12px] font-black uppercase tracking-widest">
                  Your profile has been encrypted and stored within the archives. Await verification.
                </p>
                <div className="bg-white/5 border border-white/10 p-8 rounded-[2rem] inline-block mb-16 text-center">
                  <p className="text-primary text-[10px] font-black uppercase tracking-[0.5em] mb-3">ID_DESIGNATION</p>
                  <p className="text-xl font-mono text-white/60 tracking-[0.2em]">{regId}</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-6 justify-center">
                  <Link to="/" className="px-10 py-5 rounded-2xl bg-white text-background text-[11px] font-black uppercase tracking-[0.3em] shadow-2xl hover:bg-primary transition-all duration-500 hover:scale-105 active:scale-95">Return to Nexus</Link>
                </div>
              </motion.div>
            ) : (
              <>
                <div className="mb-12">
                  <h2 className="text-3xl font-black tracking-tighter text-white uppercase mb-3">Synchronization Node</h2>
                  <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.4em] flex items-center gap-2">
                    <Shield size={12} className="text-primary" /> Multi-stage tactical identity verification
                  </p>
                </div>

                <div className="mb-16">
                  <div className="h-[2px] bg-white/5 rounded-full relative overflow-hidden mb-8">
                    <motion.div
                      animate={{ width: `${(step / 3) * 100}%` }}
                      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full bg-primary shadow-[0_0_20px_rgba(195,100,50,0.8)]"
                    />
                  </div>
                  <div className="flex items-center justify-between px-2">
                    {[1, 2, 3].map((s) => (
                      <div key={s} className="flex flex-col items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-[10px] font-black transition-all duration-500 border ${step >= s ? 'bg-primary border-primary text-background' : 'bg-white/5 text-white/20 border-white/10'}`}>
                          {step > s ? <Check size={16} /> : `0${s}`}
                        </div>
                        <span className={`text-[8px] font-black uppercase tracking-widest ${step >= s ? 'text-primary' : 'text-white/10'}`}>
                          {s === 1 ? 'Identity' : s === 2 ? 'Sector' : 'Mission'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-10">
                  <AnimatePresence mode="wait">
                    {step === 1 && (
                      <motion.div
                        key="step1"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-8"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="space-y-3">
                            <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">First Name</label>
                            <input
                              required
                              type="text"
                              value={formData.firstName}
                              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white focus:outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all"
                              placeholder="e.g. Aarav"
                            />
                          </div>
                          <div className="space-y-3">
                            <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">Last Name</label>
                            <input
                              required
                              type="text"
                              value={formData.lastName}
                              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white focus:outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all"
                              placeholder="e.g. Sharma"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="space-y-3">
                            <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">Email Address</label>
                            <input
                              required
                              type="email"
                              value={formData.email}
                              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white focus:outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all"
                              placeholder="you@college.edu"
                            />
                          </div>
                          <div className="space-y-3">
                            <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">Date of Birth</label>
                            <input
                              required
                              type="date"
                              value={formData.dob}
                              onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white focus:outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all"
                            />
                          </div>
                        </div>
                        <div className="space-y-3">
                          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">Phone Number</label>
                          <input
                            required
                            type="tel"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white focus:outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all"
                            placeholder="+91 9691837895"
                          />
                        </div>
                      </motion.div>
                    )}

                    {step === 2 && (
                      <motion.div
                        key="step2"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-8"
                      >
                        <div className="space-y-3">
                          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">College / University</label>
                          <input
                            required
                            type="text"
                            value={formData.university}
                            onChange={(e) => setFormData({ ...formData, university: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white focus:outline-none focus:border-primary/50 transition-all"
                            placeholder="e.g. IIT Bombay, VIT Vellore..."
                          />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="space-y-3">
                            <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">Year of Study</label>
                            <select
                              required
                              value={formData.year_of_study}
                              onChange={(e) => setFormData({ ...formData, year_of_study: e.target.value })}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white focus:outline-none focus:border-primary/50 transition-all appearance-none cursor-pointer"
                            >
                              <option value="" className="bg-background">Select year</option>
                              <option value="1" className="bg-background">1st Year</option>
                              <option value="2" className="bg-background">2nd Year</option>
                              <option value="3" className="bg-background">3rd Year</option>
                              <option value="4" className="bg-background">4th Year</option>
                              <option value="5" className="bg-background">Post-Graduate</option>
                            </select>
                          </div>
                          <div className="space-y-3">
                            <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">Branch / Department</label>
                            <select
                              required
                              value={formData.department}
                              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white focus:outline-none focus:border-primary/50 transition-all appearance-none cursor-pointer"
                            >
                              <option value="" className="bg-background">Select Branch</option>
                              <option value="CSE" className="bg-background">Computer Science & Engineering</option>
                              <option value="IT" className="bg-background">Information Technology</option>
                              <option value="ECE" className="bg-background">Electronics & Communication</option>
                              <option value="EE" className="bg-background">Electrical Engineering</option>
                              <option value="ME" className="bg-background">Mechanical Engineering</option>
                              <option value="CE" className="bg-background">Civil Engineering</option>
                              <option value="AIDS" className="bg-background">AI & Data Science</option>
                              <option value="CHE" className="bg-background">Chemical Engineering</option>
                              <option value="BT" className="bg-background">Biotechnology</option>
                              <option value="AE" className="bg-background">Aerospace Engineering</option>
                              <option value="Other" className="bg-background">Other Sector</option>
                            </select>
                          </div>
                        </div>

                        <div className="space-y-6">
                          <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/30 ml-2">Areas of Interest (Tactical Grid)</label>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                            {['Web Dev', 'AI /ML', 'Cyber Defense', 'Mobile Dev', 'Cloud/DevOps', 'Interface (UI/UX)', 'Robotics', 'Game Dev', 'Blockchain', 'IoT/Hardware', 'Data Science', 'Others'].map((int) => (
                              <button
                                key={int}
                                type="button"
                                onClick={() => toggleInterest(int)}
                                className={`p-4 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all duration-500 ${formData.interests.includes(int) ? 'bg-primary border-primary text-background shadow-[0_0_20px_rgba(195,100,50,0.3)]' : 'bg-white/5 border-white/10 text-white/20 hover:border-primary/30'}`}
                              >
                                {int}
                              </button>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {step === 3 && (
                      <motion.div
                        key="step3"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-8"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="space-y-3">
                            <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">Experience level</label>
                            <select
                              required
                              value={formData.experience}
                              onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white focus:outline-none focus:border-primary/50 transition-all appearance-none cursor-pointer"
                            >
                              <option value="" className="bg-background">Select Tier</option>
                              <option value="Novice" className="bg-background">Beginner</option>
                              <option value="Intermediate" className="bg-background">Intermediate</option>
                              <option value="Expert" className="bg-background">Advanced</option>
                            </select>
                          </div>
                          <div className="space-y-3">
                            <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">Referral Source</label>
                            <select
                              required
                              value={formData.referral}
                              onChange={(e) => setFormData({ ...formData, referral: e.target.value })}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white focus:outline-none focus:border-primary/50 transition-all appearance-none cursor-pointer"
                            >
                              <option value="" className="bg-background">How did you find us?</option>
                              <option value="Social Media" className="bg-background">Social Media</option>
                              <option value="College Poster" className="bg-background">College Poster</option>
                              <option value="Friend/Senior" className="bg-background">Friend / Senior</option>
                              <option value="Other" className="bg-background">Other</option>
                            </select>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">Why do you want to join Astryx?</label>
                          <textarea
                            required
                            value={formData.why_join}
                            onChange={(e) => setFormData({ ...formData, why_join: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-[2rem] px-8 py-8 text-white focus:outline-none focus:border-primary/50 h-32 resize-none leading-relaxed"
                            placeholder="Tell us what excites you about Astryx and what you hope to contribute or gain..."
                          />
                        </div>

                        <div className="space-y-6">
                          <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/30 ml-2">Technical Arsenal (Skills)</label>
                          <div className="flex flex-wrap gap-3">
                            {['React', 'Node.js', 'Python', 'Solidity', 'Figma', 'C++', 'Go', 'Rust', 'TensorFlow', 'PostgreSQL'].map((skill) => (
                              <button
                                key={skill}
                                type="button"
                                onClick={() => toggleSkill(skill)}
                                className={`px-4 py-2 rounded-lg border text-[9px] font-black uppercase tracking-widest transition-all duration-300 ${formData.skills.includes(skill) ? 'bg-white text-background border-white' : 'bg-white/5 border-white/10 text-white/30 hover:border-white/30'}`}
                              >
                                {skill}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="space-y-3">
                            <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">GitHub Profile URL</label>
                            <input
                              type="url"
                              value={formData.github}
                              onChange={(e) => setFormData({ ...formData, github: e.target.value })}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white focus:outline-none focus:border-primary/50 transition-all"
                              placeholder="github.com/username"
                            />
                          </div>
                          <div className="space-y-3">
                            <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">LinkedIn Profile URL</label>
                            <input
                              type="url"
                              value={formData.linkedin}
                              onChange={(e) => setFormData({ ...formData, linkedin: e.target.value })}
                              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white focus:outline-none focus:border-primary/50 transition-all"
                              placeholder="linkedin.com/in/username"
                            />
                          </div>
                        </div>
                        <div className="space-y-3">
                          <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 ml-2">Personal Portfolio / Website URL</label>
                          <input
                            type="url"
                            value={formData.portfolio}
                            onChange={(e) => setFormData({ ...formData, portfolio: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white focus:outline-none focus:border-primary/50 transition-all"
                            placeholder="yourportfolio.com"
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="flex items-center justify-between pt-8 border-t border-white/5">
                    {step > 1 ? (
                      <button
                        type="button"
                        onClick={prevStep}
                        className="px-8 py-4 rounded-xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-white hover:bg-white/5 transition-all"
                      >
                        Previous Node
                      </button>
                    ) : <div />}

                    <button
                      type={step === 3 ? "submit" : "button"}
                      onClick={step < 3 ? nextStep : undefined}
                      disabled={isSubmitting}
                      className="px-12 py-5 bg-primary text-background rounded-2xl font-black text-[11px] uppercase tracking-[0.3em] shadow-[0_20px_40px_rgba(195,100,50,0.3)] hover:scale-105 transition-all flex items-center gap-3 disabled:opacity-50"
                    >
                      {isSubmitting ? 'Synchronizing...' : step === 3 ? 'Finalize Protocol' : 'Next Node'}
                      {step < 3 && <ChevronRight size={16} />}
                    </button>
                  </div>
                </form>
              </>
            )}
          </motion.div>
        </div>
      </main>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            className={`fixed bottom-12 right-12 z-[100] px-10 py-6 rounded-[2rem] border shadow-[0_40px_80px_rgba(0,0,0,0.8)] flex items-center gap-6 text-[10px] font-black uppercase tracking-[0.3em] premium-blur ${toast.type === 'error' ? 'bg-background/80 border-destructive text-destructive' : 'bg-background/80 border-primary text-primary'}`}
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${toast.type === 'error' ? 'bg-destructive/10' : 'bg-primary/10'}`}>
              {toast.type === 'error' ? <AlertCircle size={20} /> : <Check size={20} />}
            </div>
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
};

export default Join;
