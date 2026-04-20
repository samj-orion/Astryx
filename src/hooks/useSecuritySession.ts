import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { secureStorage } from '@/utils/storage';

/**
 * Hook to enforce session inactivity timeouts.
 * @param isAdmin Whether the session belongs to an admin (shorter timeout).
 * @param sessionKey The sessionStorage key to clear on logout.
 * @param redirectPath The path to redirect to after logout.
 */
export const useSecuritySession = (
  isAdmin = false, 
  sessionKey: string = 'club_member', 
  redirectPath: string = '/member-login'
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

  useEffect(() => {
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    
    // Add activity listeners
    events.forEach(event => {
      document.addEventListener(event, resetTimer);
    });

    // Initial start
    resetTimer();

    return () => {
      // Cleanup
      events.forEach(event => {
        document.removeEventListener(event, resetTimer);
      });
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [isAdmin, sessionKey, redirectPath]);

  return { resetTimer };
};
