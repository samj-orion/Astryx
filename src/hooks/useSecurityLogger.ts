import { supabase } from '@/integrations/supabase/client';

/**
 * Hook to log security-related events to the database.
 * Helps in monitoring suspicious activity and brute-force attempts.
 */
export const useSecurityLogger = () => {
  const logSecurityEvent = async (
    eventType: 'login_failure' | 'login_success' | 'unauthorized_access' | 'permission_denied',
    severity: 'low' | 'medium' | 'high' | 'critical',
    userId?: string,
    metadata?: any
  ) => {
    try {
      // NOTE: Ensure the 'security_logs' table exists in Supabase before enabling this.
      const { error } = await supabase.from('security_logs' as any).insert({
        event_type: eventType,
        severity,
        user_id: userId || 'anonymous',
        user_agent: navigator.userAgent,
        metadata: metadata || {},
        created_at: new Date().toISOString()
      });

      if (error) {
        // Fallback to console in dev if table doesn't exist
        console.warn("Security log failed. Check if 'security_logs' table exists.", error);
      }
    } catch (e) {
      // Silent fail to prevent breaking the application flow
    }
  };

  return { logSecurityEvent };
};
