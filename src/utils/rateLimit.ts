/**
 * Account Lockout Policy Configuration
 */

interface RateLimitData {
  attempts: number;
  lastAttempt: number;
  blockedUntil: number | null;
}

export const ACCOUNT_LOCKOUT_POLICY = {
  MAX_FAILED_ATTEMPTS: 5,        // Threshold for temporary lockout
  CRITICAL_FAILED_ATTEMPTS: 10,   // Threshold for permanent lockout
  TEMPORARY_LOCKOUT_MS: 15 * 60 * 1000, // 15 minutes
  PERMANENT_LOCKOUT_MS: 365 * 24 * 60 * 60 * 1000, // 1 year (Simulation)
};

// 🛡️ SECURITY: Fingerprint helps prevent easy bypass via localStorage clear
const getFingerprint = () => {
  const { userAgent, language, platform } = navigator;
  const { width, height, colorDepth } = window.screen;
  return btoa(`${userAgent}-${language}-${platform}-${width}x${height}-${colorDepth}`).slice(0, 16);
};

export const rateLimit = {
  get: (key: string): RateLimitData => {
    const fingerprint = getFingerprint();
    const raw = localStorage.getItem(`rl_${key}_${fingerprint}`);
    if (!raw) return { attempts: 0, lastAttempt: 0, blockedUntil: null };
    try {
      const data = JSON.parse(raw);
      
      // Check if block has expired
      if (data.blockedUntil && Date.now() > data.blockedUntil) {
        // If they reached critical lockout limit, don't auto-unlock
        if (data.attempts < ACCOUNT_LOCKOUT_POLICY.CRITICAL_FAILED_ATTEMPTS) {
          data.blockedUntil = null;
          localStorage.setItem(`rl_${key}_${fingerprint}`, JSON.stringify(data));
        }
      }
      
      return data;
    } catch (e) {
      return { attempts: 0, lastAttempt: 0, blockedUntil: null };
    }
  },

  check: (key: string): { isBlocked: boolean; timeLeft: number; isPermanent: boolean; attemptsRemaining: number } => {
    const data = rateLimit.get(key);
    const isPermanent = data.attempts >= ACCOUNT_LOCKOUT_POLICY.CRITICAL_FAILED_ATTEMPTS;
    const attemptsRemaining = Math.max(0, ACCOUNT_LOCKOUT_POLICY.MAX_FAILED_ATTEMPTS - data.attempts);
    
    if (isPermanent) {
      return { isBlocked: true, timeLeft: -1, isPermanent: true, attemptsRemaining: 0 };
    }

    if (data.blockedUntil && Date.now() < data.blockedUntil) {
      return { 
        isBlocked: true, 
        timeLeft: Math.ceil((data.blockedUntil - Date.now()) / 1000), 
        isPermanent: false,
        attemptsRemaining
      };
    }
    return { isBlocked: false, timeLeft: 0, isPermanent: false, attemptsRemaining };
  },

  recordAttempt: (key: string, success: boolean) => {
    const fingerprint = getFingerprint();
    const data = rateLimit.get(key);
    data.lastAttempt = Date.now();

    if (success) {
      data.attempts = 0;
      data.blockedUntil = null;
    } else {
      data.attempts += 1;
      
      if (data.attempts >= ACCOUNT_LOCKOUT_POLICY.CRITICAL_FAILED_ATTEMPTS) {
        // Permanent Administrative Lockout
        data.blockedUntil = Date.now() + ACCOUNT_LOCKOUT_POLICY.PERMANENT_LOCKOUT_MS;
      } else if (data.attempts >= ACCOUNT_LOCKOUT_POLICY.MAX_FAILED_ATTEMPTS) {
        // Temporary Progressive Lockout
        const multiplier = Math.pow(2, data.attempts - ACCOUNT_LOCKOUT_POLICY.MAX_FAILED_ATTEMPTS);
        data.blockedUntil = Date.now() + (ACCOUNT_LOCKOUT_POLICY.TEMPORARY_LOCKOUT_MS * multiplier);
      }
    }

    localStorage.setItem(`rl_${key}_${fingerprint}`, JSON.stringify(data));
  },

  /**
   * 🛡️ TRAFFIC FILTERING: Detect Bot Signatures
   */
  isBot: (): boolean => {
    const ua = navigator.userAgent.toLowerCase();
    const botPatterns = ['bot', 'crawler', 'spider', 'headless', 'selenium', 'puppeteer', 'phantomjs'];
    if (botPatterns.some(p => ua.includes(p))) return true;
    
    // Check for headless browser markers
    if (navigator.webdriver) return true;
    if (window.innerWidth === 0 || window.innerHeight === 0) return true;
    
    return false;
  },

  /**
   * 🛡️ TRAFFIC FILTERING: Check for suspicious rapid requests (Traffic volume)
   */
  checkTraffic: (key: string, limit: number = 20, windowMs: number = 60000): boolean => {
    const fingerprint = getFingerprint();
    const trafficKey = `traffic_${key}_${fingerprint}`;
    const raw = sessionStorage.getItem(trafficKey);
    const now = Date.now();
    
    let history: number[] = [];
    try {
      if (raw) history = JSON.parse(raw);
    } catch(e) {}
    
    // Clean old entries
    history = history.filter(ts => now - ts < windowMs);
    
    if (history.length >= limit) return false;
    
    history.push(now);
    sessionStorage.setItem(trafficKey, JSON.stringify(history));
    return true;
  },

  clear: (key: string) => {
    const fingerprint = getFingerprint();
    localStorage.removeItem(`rl_${key}_${fingerprint}`);
  }
};
