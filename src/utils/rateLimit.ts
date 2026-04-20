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
const COOLDOWN_DURATION = 15 * 60 * 1000; // 15 minutes in milliseconds

export const rateLimit = {
  get: (key: string): RateLimitData => {
    const raw = localStorage.getItem(`rate_limit_${key}`);
    if (!raw) return { attempts: 0, lastAttempt: 0, blockedUntil: null };
    try {
      const data = JSON.parse(raw);
      
      // Check if block has expired
      if (data.blockedUntil && Date.now() > data.blockedUntil) {
        data.blockedUntil = null;
        data.attempts = 0;
        localStorage.setItem(`rate_limit_${key}`, JSON.stringify(data));
      }
      
      return data;
    } catch (e) {
      return { attempts: 0, lastAttempt: 0, blockedUntil: null };
    }
  },

  check: (key: string): { isBlocked: boolean; timeLeft: number } => {
    const data = rateLimit.get(key);
    if (data.blockedUntil && Date.now() < data.blockedUntil) {
      return { isBlocked: true, timeLeft: Math.ceil((data.blockedUntil - Date.now()) / 1000) };
    }
    return { isBlocked: false, timeLeft: 0 };
  },

  recordAttempt: (key: string, success: boolean) => {
    const data = rateLimit.get(key);
    data.lastAttempt = Date.now();

    if (success) {
      // Reset on success
      data.attempts = 0;
      data.blockedUntil = null;
    } else {
      data.attempts += 1;
      if (data.attempts >= ATTEMPT_LIMIT) {
        data.blockedUntil = Date.now() + COOLDOWN_DURATION;
      }
    }

    localStorage.setItem(`rate_limit_${key}`, JSON.stringify(data));
  },

  clear: (key: string) => {
    localStorage.removeItem(`rate_limit_${key}`);
  }
};
