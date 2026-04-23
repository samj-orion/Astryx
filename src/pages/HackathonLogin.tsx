import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
      navigate('/hackathon-dashboard');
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

      if (data && bcrypt.compareSync(password, data.password || '')) {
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
        rateLimit.recordAttempt('hackathon_team', true);
        navigate('/hackathon-dashboard');
      } else {
        rateLimit.recordAttempt('hackathon', false);
        setError('Invalid Team ID or Password.');
      }
    } catch (err) {
      rateLimit.recordAttempt('hackathon', false);
      console.error('Login Error:', err);
      setError('❌ Secure Connection Interrupted. System Protected.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6 relative overflow-hidden">
      {/* Dynamic Grid Background */}
      <div className="absolute inset-0 grid-bg opacity-10"></div>
      
      {/* Decorative Glows */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/10 rounded-full blur-[120px] pointer-events-none animate-pulse" style={{ animationDelay: '1s' }}></div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-[420px] w-full relative z-10"
      >
        <Link to="/" className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-muted-foreground hover:text-primary transition-all mb-8 ml-2">
          <ArrowLeft size={16} /> Back to Home
        </Link>

        <div className="bg-card border border-primary/20 rounded-[2.5rem] p-10 shadow-2xl backdrop-blur-xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-primary to-transparent opacity-60"></div>
          
          <div className="text-center mb-10">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-primary border border-primary/30 mb-4 shadow-[0_0_20px_rgba(175,85,50,0.2)]">
              <Trophy size={32} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Team Login</h1>
            <p className="text-muted-foreground text-sm mt-2 font-mono uppercase tracking-tighter opacity-80">Hackathon 2026 Portal</p>
          </div>

          {error && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mb-8 p-4 bg-destructive/10 border border-destructive/20 rounded-2xl flex items-center gap-3 text-destructive text-sm"
            >
              <ShieldAlert size={18} className="shrink-0" />
              {error}
            </motion.div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-2">Team ID</label>
              <div className="relative group">
                <Users className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={18} />
                <input 
                  type="text" 
                  placeholder="HACK-A1B2C3"
                  required
                  autoComplete="username"
                  className="w-full bg-secondary border border-border rounded-2xl pl-12 pr-4 py-4 outline-none focus:border-primary transition-all text-sm font-mono"
                  value={teamId}
                  onChange={e => setTeamId(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-2">Team Password</label>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={18} />
                <input 
                  type="password" 
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  className="w-full bg-secondary border border-border rounded-2xl pl-12 pr-4 py-4 outline-none focus:border-primary transition-all text-sm"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-primary text-primary-foreground font-bold py-4 rounded-2xl shadow-[0_10px_30px_rgba(175,85,50,0.3)] hover:shadow-[0_15px_40px_rgba(175,85,50,0.5)] hover:-translate-y-1 active:translate-y-0 transition-all flex items-center justify-center gap-2 group"
            >
              {isLoading ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <>
                  LOGIN TO DASHBOARD <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="mt-10 pt-8 border-t border-border flex flex-col items-center gap-4">
            <p className="text-xs text-muted-foreground">Not registered for the hackathon yet?</p>
            <Link 
              to="/hackathon-register" 
              className="text-xs font-bold text-primary hover:underline font-mono uppercase tracking-widest"
            >
              Register your team here
            </Link>
          </div>
        </div>
        
        <p className="mt-8 text-center text-[10px] font-mono text-muted-foreground uppercase tracking-[0.3em] opacity-40">
          Astryx Secure Hackathon Infra v.2.6
        </p>
      </motion.div>
    </div>
  );
};

export default HackathonLogin;
