import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SECURE_ROUTES } from '@/utils/routeSecurity';
import { 
  Lock, 
  Users, 
  ArrowLeft, 
  Loader2, 
  AlertCircle,
  Trophy,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import bcrypt from 'bcryptjs';
import { rateLimit } from '@/utils/rateLimit';
import { secureStorage } from '@/utils/storage';

const HackathonLogin = () => {
  const navigate = useNavigate();
  const [teamId, setTeamId] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (secureStorage.getItem('hackathon_team')) {
      navigate(SECURE_ROUTES.HACKATHON_DASHBOARD);
    }
  }, [navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const { data, error: sbError } = await supabase
        .from('hackathon_registrations')
        .select('*')
        .eq('registration_id', teamId.trim())
        .maybeSingle();

      const isBlocked = rateLimit.check('hackathon');
      if (isBlocked.isBlocked) {
        const msg = isBlocked.isPermanent 
          ? "CRITICAL: Team account permanently locked due to multiple failed authentication attempts. Contact Hackathon Organizers."
          : `SECURITY LOCKOUT: Too many failed attempts. Please try again in ${Math.ceil(isBlocked.timeLeft / 60)} minutes.`;
        setError(msg);
        setIsLoading(false);
        return;
      }

      if (sbError) throw sbError;

      if (data && bcrypt.compareSync(password.trim(), data.password || '')) {
        // Get the session secret from cookie (it's automatically created by secureStorage if missing)
        const sessionSecret = document.cookie.split('; ').find(row => row.startsWith('astx_sess_bind='))?.split('=')[1] || '';
        const fingerprint = btoa(navigator.userAgent + navigator.language + sessionSecret).slice(0, 24);

        // Sanitize data before storing
        const sanitizedTeam = {
          registration_id: data.registration_id,
          team_name: data.team_name,
          team_size: data.team_size,
          id: data.id,
          status: data.status,
          l_name: data.l_name,
          fingerprint
        };
        
        secureStorage.setItem('hackathon_team', sanitizedTeam);
        rateLimit.recordAttempt('hackathon', true);
        navigate(SECURE_ROUTES.HACKATHON_DASHBOARD);
      } else {
        rateLimit.recordAttempt('hackathon', false);
        setError('Invalid Team ID or Password. (Check for extra spaces if you copy-pasted)');
      }
    } catch (err: any) {
      rateLimit.recordAttempt('hackathon', false);
      console.error('Login Error:', err);
      setError('Error: ' + (err.message || 'Secure Connection Interrupted'));
    } finally {
      setIsLoading(false);
    }
  };

  return (    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6 relative overflow-hidden font-body">
      {/* ── BACKGROUND VISUALS ── */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 grid-bg-premium opacity-30"></div>
        <div className="absolute inset-0 mesh-gradient opacity-40"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/10 rounded-full blur-[150px] animate-pulse-glow"></div>
      </div>
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="max-w-[480px] w-full relative z-10"
      >
        <Link to="/" className="inline-flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.4em] text-white/40 hover:text-primary transition-all mb-12 ml-4 group">
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> Back to System
        </Link>

        <div className="glass-panel rounded-[3rem] p-12 md:p-16 shadow-[0_50px_100px_rgba(0,0,0,0.5)] premium-blur relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent"></div>
          
          <div className="text-center mb-12">
            <motion.div 
              animate={{ rotateY: [0, 360] }}
              transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
              className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto text-primary border border-primary/20 mb-8 shadow-[0_0_30px_rgba(195,100,50,0.2)]"
            >
              <Trophy size={40} />
            </motion.div>
            <h1 className="text-4xl font-black tracking-tighter mb-4 text-white">Team Access</h1>
            <p className="text-primary text-[10px] font-black uppercase tracking-[0.4em] opacity-80">Hackathon Login</p>
          </div>

          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-10 p-5 bg-destructive/10 border border-destructive/20 rounded-2xl flex items-center gap-4 text-destructive text-xs font-bold leading-relaxed"
            >
              <ShieldAlert size={20} className="shrink-0" />
              {error}
            </motion.div>
          )}

          <form onSubmit={handleLogin} className="space-y-8">
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40 ml-4">Identification ID</label>
              <div className="relative group">
                <Users className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-primary transition-colors duration-500" size={20} />
                <input 
                  type="text" 
                  placeholder="HACK-000000"
                  required
                  autoComplete="username"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl pl-16 pr-6 py-5 outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all duration-500 text-sm font-mono text-white placeholder:text-white/10"
                  value={teamId}
                  onChange={e => setTeamId(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40 ml-4">Secure Passphrase</label>
              <div className="relative group">
                <Lock className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-primary transition-colors duration-500" size={20} />
                <input 
                  type="password" 
                  placeholder="••••••••••••"
                  required
                  autoComplete="current-password"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl pl-16 pr-6 py-5 outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all duration-500 text-sm text-white placeholder:text-white/10"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={isLoading}
              className="group relative w-full bg-white text-background font-black py-5 rounded-2xl overflow-hidden hover:scale-[1.02] active:scale-[0.98] transition-all duration-500 shadow-[0_20px_40px_rgba(255,255,255,0.1)]"
            >
              <div className="absolute inset-0 bg-primary translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
              <span className="relative z-10 flex items-center justify-center gap-3 uppercase tracking-widest text-[11px]">
                {isLoading ? (
                  <Loader2 className="animate-spin" size={20} />
                ) : (
                  <>
                    Authorize Access <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </span>
            </button>
          </form>

          <div className="mt-12 pt-10 border-t border-white/5 flex flex-col items-center gap-5">
            <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Unauthorized Access Prohibited</p>
            <Link 
              to={SECURE_ROUTES.HACKATHON_REGISTER} 
              className="text-[11px] font-black text-primary hover:text-white transition-colors uppercase tracking-[0.2em] border-b border-primary/20 pb-1"
            >
              Register New Unit
            </Link>
          </div>
        </div>
        
        <p className="mt-12 text-center text-[9px] font-black text-white/20 uppercase tracking-[0.5em]">
          AST-SECURE-INFRA-V.2.6 // CLASSIFIED
        </p>
      </motion.div>
    </div>
  );
};

export default HackathonLogin;
