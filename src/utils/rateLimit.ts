/**
 * A robust client-side rate limiting utility.
 * Enforces a cooldown period after a certain number of failed attempts.
 */

interface RateLimitData {
  attempts: number;
  lastAttempt: number;
  blockedUntil: number | null;
}

const ATTEMPT_LIMIT = 5;
const LOCKOUT_LIMIT = 10;
const BASE_COOLDOWN = 15 * 60 * 1000; // 15 minutes

export const rateLimit = {
  get: (key: string): RateLimitData => {
    const raw = localStorage.getItem(`rate_limit_${key}`);
    if (!raw) return { attempts: 0, lastAttempt: 0, blockedUntil: null };
    try {
      const data = JSON.parse(raw);
      
      // Check if block has expired
      if (data.blockedUntil && Date.now() > data.blockedUntil) {
        // If they reached lockout limit, don't auto-unlock
        if (data.attempts < LOCKOUT_LIMIT) {
          data.blockedUntil = null;
          localStorage.setItem(`rate_limit_${key}`, JSON.stringify(data));
        }
      }
      
      return data;
    } catch (e) {
      return { attempts: 0, lastAttempt: 0, blockedUntil: null };
    }
  },

  check: (key: string): { isBlocked: boolean; timeLeft: number; isPermanent: boolean } => {
    const data = rateLimit.get(key);
    const isPermanent = data.attempts >= LOCKOUT_LIMIT;
    
    if (isPermanent) {
      return { isBlocked: true, timeLeft: -1, isPermanent: true };
    }

    if (data.blockedUntil && Date.now() < data.blockedUntil) {
      return { isBlocked: true, timeLeft: Math.ceil((data.blockedUntil - Date.now()) / 1000), isPermanent: false };
    }
    return { isBlocked: false, timeLeft: 0, isPermanent: false };
  },

  recordAttempt: (key: string, success: boolean) => {
    const data = rateLimit.get(key);
    data.lastAttempt = Date.now();

    if (success) {
      data.attempts = 0;
      data.blockedUntil = null;
    } else {
      data.attempts += 1;
      
      if (data.attempts >= LOCKOUT_LIMIT) {
        data.blockedUntil = Date.now() + (365 * 24 * 60 * 60 * 1000); // 1 year (Permanent)
      } else if (data.attempts >= ATTEMPT_LIMIT) {
        // Exponential backoff: 15m, 30m, 60m...
        const multiplier = Math.pow(2, data.attempts - ATTEMPT_LIMIT);
        data.blockedUntil = Date.now() + (BASE_COOLDOWN * multiplier);
      }
    }

    localStorage.setItem(`rate_limit_${key}`, JSON.stringify(data));
  },

  clear: (key: string) => {
    localStorage.removeItem(`rate_limit_${key}`);
  }
};
