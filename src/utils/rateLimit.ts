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

// 🛡️ SECURITY: Stable Fingerprint (Hardware-based + Browser Profile)
const getFingerprint = () => {
  const { userAgent, language } = navigator;
  const { width, height, colorDepth, pixelDepth } = window.screen;
  // Use screen dimensions and basic UA to form a stable ID that survives simple reloads/resizes
  const core = `${userAgent}-${language}-${width}x${height}-${colorDepth}-${pixelDepth}`;
  let hash = 0;
  for (let i = 0; i < core.length; i++) {
    hash = ((hash << 5) - hash) + core.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(16);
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
    
    // Calculate attempts remaining before the next temporary block
    const attemptsRemaining = Math.max(0, ACCOUNT_LOCKOUT_POLICY.MAX_FAILED_ATTEMPTS - (data.attempts % ACCOUNT_LOCKOUT_POLICY.MAX_FAILED_ATTEMPTS || (data.attempts >= ACCOUNT_LOCKOUT_POLICY.MAX_FAILED_ATTEMPTS ? ACCOUNT_LOCKOUT_POLICY.MAX_FAILED_ATTEMPTS : 0)));
    
    // If they are exactly at the threshold but not yet timed out by the clock
    const isAtThreshold = data.attempts > 0 && data.attempts % ACCOUNT_LOCKOUT_POLICY.MAX_FAILED_ATTEMPTS === 0;

    if (isPermanent) {
      return { isBlocked: true, timeLeft: -1, isPermanent: true, attemptsRemaining: 0 };
    }

    if (data.blockedUntil && Date.now() < data.blockedUntil) {
      return { 
        isBlocked: true, 
        timeLeft: Math.ceil((data.blockedUntil - Date.now()) / 1000), 
        isPermanent: false,
        attemptsRemaining: 0
      };
    }

    // Return the actual remaining attempts before a block is triggered
    const realRemaining = Math.max(0, ACCOUNT_LOCKOUT_POLICY.MAX_FAILED_ATTEMPTS - (data.attempts % ACCOUNT_LOCKOUT_POLICY.MAX_FAILED_ATTEMPTS === 0 && data.attempts > 0 ? ACCOUNT_LOCKOUT_POLICY.MAX_FAILED_ATTEMPTS : data.attempts % ACCOUNT_LOCKOUT_POLICY.MAX_FAILED_ATTEMPTS));

    return { 
      isBlocked: false, 
      timeLeft: 0, 
      isPermanent: false, 
      attemptsRemaining: data.attempts >= ACCOUNT_LOCKOUT_POLICY.MAX_FAILED_ATTEMPTS ? 1 : (ACCOUNT_LOCKOUT_POLICY.MAX_FAILED_ATTEMPTS - data.attempts)
    };
  },

  recordAttempt: (key: string, success: boolean) => {
    const fingerprint = getFingerprint();
    const data = rateLimit.get(key);
    
    // 🛡️ SECURITY: If currently blocked, do not record ANY attempt (prevent success-bypass during block)
    if (data.blockedUntil && Date.now() < data.blockedUntil) {
      return;
    }

    data.lastAttempt = Date.now();

    if (success) {
      // 🛡️ SECURITY: Success resets temporary blocks, but permanent lockouts remain until manual clear
      if (data.attempts < ACCOUNT_LOCKOUT_POLICY.CRITICAL_FAILED_ATTEMPTS) {
        data.attempts = 0;
        data.blockedUntil = null;
      }
    } else {
      data.attempts += 1;
      
      if (data.attempts >= ACCOUNT_LOCKOUT_POLICY.CRITICAL_FAILED_ATTEMPTS) {
        // Permanent Administrative Lockout
        data.blockedUntil = Date.now() + ACCOUNT_LOCKOUT_POLICY.PERMANENT_LOCKOUT_MS;
      } else if (data.attempts >= ACCOUNT_LOCKOUT_POLICY.MAX_FAILED_ATTEMPTS) {
        // Temporary Progressive Lockout: 15m, 30m, 60m...
        const multiplier = Math.pow(2, Math.max(0, data.attempts - ACCOUNT_LOCKOUT_POLICY.MAX_FAILED_ATTEMPTS));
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
    } catch(e) {
      // Silent catch for traffic history
    }
    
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
  },

  /**
   * 🛡️ IDENTITY BLOCKING: Force block a specific client fingerprint
   */
  blockIdentity: (durationMs: number = 24 * 60 * 60 * 1000) => {
    const fingerprint = getFingerprint();
    const blockData = {
      blockedUntil: Date.now() + durationMs,
      reason: 'Excessive Traffic / Security Violation'
    };
    localStorage.setItem(`blocked_identity_${fingerprint}`, JSON.stringify(blockData));
  },

  isIdentityBlocked: (): { isBlocked: boolean; reason?: string; timeLeft?: number } => {
    const fingerprint = getFingerprint();
    const raw = localStorage.getItem(`blocked_identity_${fingerprint}`);
    if (!raw) return { isBlocked: false };

    try {
      const data = JSON.parse(raw);
      if (Date.now() < data.blockedUntil) {
        return { 
          isBlocked: true, 
          reason: data.reason,
          timeLeft: Math.ceil((data.blockedUntil - Date.now()) / 1000)
        };
      } else {
        localStorage.removeItem(`blocked_identity_${fingerprint}`);
        return { isBlocked: false };
      }
    } catch (e) {
      return { isBlocked: false };
    }
  }
};
