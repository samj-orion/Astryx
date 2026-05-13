import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { secureStorage } from '@/utils/storage';
import { supabase } from '@/integrations/supabase/client';
import { SECURE_ROUTES } from '@/utils/routeSecurity';

interface SessionData {
  fingerprint?: string;
  member_id?: string;
  registration_id?: string;
}

/**
 * Hook to enforce session inactivity timeouts and verify session validity.
 * @param isAdmin Whether the session belongs to an admin (shorter timeout).
 * @param sessionKey The sessionStorage key to clear on logout.
 * @param redirectPath The path to redirect to after logout.
 * @param validationTable Optional: Table to verify the session record against.
 */
export const useSecuritySession = (
  isAdmin = false, 
  sessionKey: string = 'club_member', 
  redirectPath: string = SECURE_ROUTES.MEMBER_LOGIN,
  validationTable?: string
) => {
  const navigate = useNavigate();
  const timeoutRef = useRef<NodeJS.Timeout>();

  // Requirements: 15-30m for general, 5-10m for admin
  const TIMEOUT_MS = isAdmin ? 10 * 60 * 1000 : 30 * 60 * 1000;

  const logout = () => {
    secureStorage.removeItem(sessionKey);
    navigate(redirectPath);
    window.location.reload(); // Force full state clear
  };

  const resetTimer = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(logout, TIMEOUT_MS);
  };

  const verifySession = async () => {
    const sessionData = secureStorage.getItem(sessionKey) as SessionData | null;
    if (!sessionData) return;

    // 🛡️ SECURITY: Bind Session to User Context (Fingerprint + Session Secret)
    const sessionSecret = document.cookie.split('; ').find(row => row.startsWith('astx_sess_bind='))?.split('=')[1] || '';
    const currentFingerprint = btoa(navigator.userAgent + navigator.language + sessionSecret).slice(0, 24);
    
    if (sessionData.fingerprint && sessionData.fingerprint !== currentFingerprint) {
      console.error('CRITICAL: Session Hijacking Attempt Detected. Binding Mismatch.');
      logout();
      return;
    }

    // 🛡️ SECURITY: Verify that the session identity actually exists in DB
    if (validationTable) {
      const idField = sessionKey === 'hackathon_team' ? 'registration_id' : 'member_id';
      const idValue = sessionKey === 'hackathon_team' ? sessionData.registration_id : sessionData.member_id;

      const { data, error } = await supabase
        .from(validationTable as any)
        .select('id')
        .eq(idField, idValue)
        .maybeSingle();

      if (error || !data) {
        console.error('Session verification failed. Identity not found.');
        logout();
      }
    }
  };

  useEffect(() => {
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    
    // Add activity listeners
    events.forEach(event => {
      document.addEventListener(event, resetTimer);
    });

    // Initial checks
    resetTimer();
    verifySession();

    return () => {
      // Cleanup
      events.forEach(event => {
        document.removeEventListener(event, resetTimer);
      });
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [isAdmin, sessionKey, redirectPath, validationTable]);

  return { resetTimer };
};
