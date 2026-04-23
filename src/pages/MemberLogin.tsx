import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Lock, 
  User, 
  ChevronLeft, 
  Loader2, 
  AlertCircle,
  LogIn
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
      navigate('/member-dashboard');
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
          ? "CRITICAL: Account permanently locked due to multiple failed authentication attempts. Contact System Administrator."
          : `SECURITY LOCKOUT: Too many failed attempts. Please try again in ${Math.ceil(isBlocked.timeLeft / 60)} minutes.`;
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
        setError('Database error: ' + sbError.message);
        return;
      }

      if (!member) {
        rateLimit.recordAttempt('member', false);
        setError('Invalid Member ID or Password.');
        return;
      }

      // Check if password matches using bcrypt
      const matchesHash = member.password_hash ? bcrypt.compareSync(trimmedPass, member.password_hash) : false;
      const matchesPass = member.password === trimmedPass; // Still checking plain text for legacy/transition

      if (!matchesHash && !matchesPass) {
        rateLimit.recordAttempt('member', false);
        setError('Invalid Member ID or Password.');
        return;
      }

      // Success!
      rateLimit.recordAttempt('member', true);
      
      // Get the session secret from cookie (it's automatically created by secureStorage if missing)
      const sessionSecret = document.cookie.split('; ').find(row => row.startsWith('astx_sess_bind='))?.split('=')[1] || '';
      const fingerprint = btoa(navigator.userAgent + navigator.language + sessionSecret).slice(0, 24);
      
      // Sanitize member object before storing
      const sanitizedMember = {
        member_id: member.member_id,
        name: member.name,
        role: member.role,
        id: member.id,
        fingerprint
      };
      
      secureStorage.setItem('club_member', sanitizedMember);
      navigate('/member-dashboard');
      return;
    } catch (err) {
      console.error('Auth Error:', err);
      setError('❌ Authentication Integrity Check Failed. System protected.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#e5e7eb] flex items-center justify-center p-6 relative overflow-hidden font-display">
      {/* Background Ambience */}
      <div className="absolute top-[-200px] right-[-200px] w-[600px] h-[600px] bg-primary/10 rounded-full blur-[150px] pointer-events-none"></div>
      <div className="absolute bottom-[-200px] left-[-200px] w-[600px] h-[600px] bg-accent/5 rounded-full blur-[150px] pointer-events-none"></div>
      <div className="absolute inset-0 grid-bg opacity-[0.15] pointer-events-none"></div>

      <div className="max-w-[420px] w-full relative z-10">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-[#71717a] hover:text-primary transition-colors mb-8 group font-mono">
          <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          Back to Home
        </Link>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#0d0d0d] border border-[#202024] rounded-[2rem] p-8 md:p-10 shadow-2xl backdrop-blur-xl relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50"></div>
          
          <div className="text-center mb-10">
            <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-primary/20 text-primary shadow-[0_0_20px_rgba(175,85,50,0.2)]">
              <LogIn size={28} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight mb-2">Member Login</h1>
            <p className="text-[#71717a] text-sm">Enter your club credentials to access your dashboard</p>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-8 p-4 bg-destructive/10 border border-destructive/20 rounded-xl flex items-center gap-3 text-destructive text-xs leading-relaxed"
              >
                <AlertCircle size={16} className="shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label htmlFor="memberId" className="text-xs font-semibold text-[#e5e7eb] ml-1">Member ID</label>
              <div className="relative group">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[#71717a] group-focus-within:text-primary transition-colors" size={18} />
                <input 
                  type="text" 
                  id="memberId"
                  placeholder="e.g. ASTX-A1B2-4536"
                  required
                  autoComplete="username"
                  className="w-full bg-[#151515] border border-[#202024] rounded-xl pl-12 pr-4 py-3.5 outline-none focus:border-primary transition-all text-sm"
                  value={memberId}
                  onChange={e => setMemberId(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="password">Password</label>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#71717a] group-focus-within:text-primary transition-colors" size={18} />
                <input 
                  type="password" 
                  id="password"
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  className="w-full bg-[#151515] border border-[#202024] rounded-xl pl-12 pr-4 py-3.5 outline-none focus:border-primary transition-all text-sm"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-primary text-primary-foreground font-bold py-4 rounded-xl shadow-[0_0_20px_rgba(175,85,50,0.3)] hover:shadow-[0_0_30px_rgba(175,85,50,0.5)] hover:-translate-y-1 active:translate-y-0 transition-all flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                'Login'
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <Link to="/join" className="text-xs font-mono text-[#71717a] hover:text-primary transition-colors uppercase tracking-widest">
              Don't have an ID? Apply Now
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default MemberLogin;
