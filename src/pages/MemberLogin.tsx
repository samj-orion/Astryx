import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SECURE_ROUTES } from '@/utils/routeSecurity';
import Logo from '@/components/Logo';
import { 
  Lock, 
  User, 
  ChevronLeft, 
  Loader2, 
  AlertCircle,
  Shield,
  Zap,
  ChevronRight,
  Fingerprint
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import bcrypt from 'bcryptjs';
import { rateLimit } from '@/utils/rateLimit';
import { secureStorage } from '@/utils/storage';
import { useTrafficGuard } from '@/hooks/useTrafficGuard';

const MemberLogin = () => {
  const navigate = useNavigate();
  const { checkTraffic } = useTrafficGuard();
  const [memberId, setMemberId] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (secureStorage.getItem('club_member')) {
      navigate(SECURE_ROUTES.MEMBER_DASHBOARD);
    }
  }, [navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkTraffic('login')) return;
    setIsLoading(true);
    setError('');

    try {
      const trimmedId = memberId.trim();
      const trimmedPass = password.trim();

      const isBlocked = rateLimit.check('member');
      if (isBlocked.isBlocked) {
        const msg = isBlocked.isPermanent 
          ? "CRITICAL_LOCKOUT: ACCOUNT_TERMINATED"
          : `SECURITY_SUSPENSION: RETRY_IN_${Math.ceil(isBlocked.timeLeft / 60)}_MINUTES`;
        setError(msg);
        setIsLoading(false);
        return;
      }
      
      const { data: member, error: sbError } = await supabase
        .from('club_members')
        .select('*')
        .eq('member_id', trimmedId)
        .maybeSingle();

      if (sbError) {
        setError('CORE_SYNC_FAILURE: ' + sbError.message);
        return;
      }

      if (!member) {
        rateLimit.recordAttempt('member', false);
        setError('INVALID_CREDENTIALS: ACCESS_DENIED');
        return;
      }

      const matchesHash = member.password_hash ? bcrypt.compareSync(trimmedPass, member.password_hash) : false;

      if (!matchesHash) {
        rateLimit.recordAttempt('member', false);
        setError('INVALID_CREDENTIALS: ACCESS_DENIED');
        return;
      }

      rateLimit.recordAttempt('member', true);
      const sessionSecret = document.cookie.split('; ').find(row => row.startsWith('astx_sess_bind='))?.split('=')[1] || '';
      const fingerprint = btoa(navigator.userAgent + navigator.language + sessionSecret).slice(0, 24);
      
      const sanitizedMember = {
        member_id: member.member_id,
        name: member.name,
        role: member.role,
        fingerprint
      };
      
      secureStorage.setItem('club_member', sanitizedMember);
      navigate(SECURE_ROUTES.MEMBER_DASHBOARD);
      return;
    } catch (err) {
      console.error('Auth Error:', err);
      setError('AUTH_INTEGRITY_VIOLATION: SYSTEM_LOCKED');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center p-6 relative overflow-hidden selection:bg-primary selection:text-background">
      {/* ── CINEMATIC BACKGROUND ── */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 grid-bg-premium opacity-20"></div>
        <div className="absolute top-[-400px] right-[-400px] w-[1000px] h-[1000px] bg-primary/5 rounded-full blur-[200px] animate-pulse-glow"></div>
        <div className="absolute bottom-[-400px] left-[-400px] w-[1000px] h-[1000px] bg-accent/5 rounded-full blur-[200px] animate-float"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#000_100%)]"></div>
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-[480px] w-full relative z-10"
      >
        <Link to="/" className="inline-flex items-center gap-4 text-[10px] font-black uppercase tracking-[0.5em] text-white/20 hover:text-white transition-all mb-12 ml-6 group">
          <ChevronLeft size={16} className="group-hover:-translate-x-2 transition-transform duration-500" /> 
          <span>Return to Nexus</span>
        </Link>

        <div className="glass-panel rounded-[4rem] p-12 md:p-20 shadow-[0_60px_120px_rgba(0,0,0,0.8)] premium-blur border-white/5 relative overflow-hidden group/panel">
          {/* Animated Accent Line */}
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent opacity-30"></div>
          
          <div className="text-center mb-16 relative">
            <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.4, type: "spring", stiffness: 200 }}
              className="flex items-center justify-center mx-auto mb-12"
            >
              <Logo size={80} showText={false} />
            </motion.div>
            
            <h1 className="text-4xl font-black tracking-tighter mb-4 text-white uppercase">Member Auth</h1>
            <div className="flex items-center justify-center gap-3">
              <span className="h-[1px] w-8 bg-primary/30"></span>
              <p className="text-primary text-[10px] font-black uppercase tracking-[0.4em]">Enter your club credentials to access your dashboard</p>
              <span className="h-[1px] w-8 bg-primary/30"></span>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {error && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-10 overflow-hidden"
              >
                <div className="p-6 bg-destructive/10 border border-destructive/20 rounded-3xl flex items-center gap-4 text-destructive">
                  <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center shrink-0">
                    <AlertCircle size={20} />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[9px] font-black uppercase tracking-widest opacity-60">Anomaly Detected</p>
                    <p className="text-[10px] font-black uppercase tracking-widest leading-relaxed">{error}</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleLogin} className="space-y-10">
            <div className="space-y-4">
              <label htmlFor="memberId" className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-6 flex items-center gap-2">
                <Fingerprint size={12} /> Member ID
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-7 flex items-center pointer-events-none text-white/20 group-focus-within:text-primary transition-colors duration-500">
                  <User size={20} />
                </div>
                <input 
                  type="text" 
                  id="memberId"
                  placeholder="e.g. ASTX-A1B2-4536"
                  required
                  autoComplete="username"
                  className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] pl-16 pr-8 py-6 outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all duration-500 text-[13px] font-black uppercase tracking-widest text-white placeholder:text-white/10"
                  value={memberId}
                  onChange={e => setMemberId(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-4">
              <label htmlFor="password" className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-6 flex items-center gap-2">
                <Lock size={12} /> Access Phrase
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-7 flex items-center pointer-events-none text-white/20 group-focus-within:text-primary transition-colors duration-500">
                  <Lock size={20} />
                </div>
                <input 
                  type="password" 
                  id="password"
                  placeholder="ENCRYPTION_KEY…"
                  required
                  autoComplete="current-password"
                  className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] pl-16 pr-8 py-6 outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all duration-500 text-[13px] font-black uppercase tracking-widest text-white placeholder:text-white/10"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={isLoading}
              className="group relative w-full h-20 bg-white text-background font-black rounded-[1.5rem] shadow-[0_30px_60px_rgba(255,255,255,0.1)] hover:bg-primary hover:text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-500 flex items-center justify-center gap-4 overflow-hidden"
            >
              <div className="absolute inset-0 bg-primary translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
              <div className="relative z-10 flex items-center gap-4 uppercase tracking-[0.4em] text-[11px]">
                {isLoading ? (
                  <>
                    <Loader2 className="animate-spin" size={24} />
                    <span>Verifying Integrity…</span>
                  </>
                ) : (
                  <>
                    <Zap size={24} className="fill-current" />
                    <span>Initiate Link</span>
                    <ChevronRight size={20} className="group-hover:translate-x-2 transition-transform duration-500" />
                  </>
                )}
              </div>
            </button>
          </form>

          <div className="mt-16 text-center">
            <Link to={SECURE_ROUTES.JOIN} className="group flex flex-col items-center gap-3">
              <span className="text-[9px] font-black text-white/20 uppercase tracking-[0.6em] group-hover:text-primary/60 transition-colors">Unauthorized Personnel?</span>
              <span className="text-[11px] font-black text-primary hover:text-white transition-all uppercase tracking-[0.2em] border-b-2 border-primary/20 pb-1 group-hover:border-primary">
                Don't have an ID? Apply Now
              </span>
            </Link>
          </div>
        </div>

        <p className="mt-12 text-center text-[9px] font-black text-white/10 uppercase tracking-[0.8em] select-none">
          ASTRYX-MEMBER-PROTOCOL-V.2 // CLASSIFIED
        </p>
      </motion.div>
    </div>
  );
};

export default MemberLogin;
