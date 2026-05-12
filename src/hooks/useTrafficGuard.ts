import { useCallback } from 'react';
import { rateLimit } from '@/utils/rateLimit';
import { useToast } from '@/hooks/use-toast';

/**
 * Hook to guard sensitive actions with rate limiting and traffic filtering.
 */
export const useTrafficGuard = () => {
  const { toast } = useToast();

  const checkTraffic = useCallback((action: string, config?: { limit: number; windowMs: number }) => {
    // 1. Check for suspicious bot patterns
    if (rateLimit.isBot()) {
      toast({
        title: "Security Alert",
        description: "Suspicious activity detected. Please use a standard browser.",
        variant: "destructive",
      });
      return false;
    }

    // 2. Enforce Traffic Volume Limiting
    if (!rateLimit.checkTraffic(action, config?.limit, config?.windowMs)) {
      toast({
        title: "Traffic Filtering",
        description: "Unusually high request volume detected. Please slow down.",
        variant: "destructive",
      });
      return false;
    }

    return true;
  }, [toast]);

  return { checkTraffic };
};
