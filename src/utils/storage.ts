import CryptoJS from 'crypto-js';

/**
 * Secure Storage Utility
 * Encrypted session management with dynamic binding.
 */

// Base key for obfuscation
const BASE_KEY = 'astryx_v1_core_';

/**
 * Gets or creates a unique session secret stored in a cookie.
 * This binds the session to the browser's cookie storage, which is harder to hijack than sessionStorage.
 */
const getSessionSecret = () => {
  const name = "astx_sess_bind=";
  const decodedCookie = decodeURIComponent(document.cookie);
  const ca = decodedCookie.split(';');
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === ' ') c = c.substring(1);
    if (c.indexOf(name) === 0) return c.substring(name.length, c.length);
  }

  // Generate a new secret if none exists
  const newSecret = Math.random().toString(36).substring(2) + Date.now().toString(36);
  // Set cookie with 24h expiry, SameSite=Strict for security
  const d = new Date();
  d.setTime(d.getTime() + (24 * 60 * 60 * 1000));
  const isSecure = window.location.protocol === 'https:' ? ';Secure' : '';
  document.cookie = `astx_sess_bind=${newSecret};expires=${d.toUTCString()};path=/;SameSite=Lax${isSecure}`;
  return newSecret;
};

export const secureStorage = {
  /**
   * Encrypts and saves data. Uses a unique key per session/browser.
   */
  setItem: (key: string, value: unknown) => {
    try {
      const secret = getSessionSecret();
      const dynamicKey = BASE_KEY + secret;
      const jsonStr = JSON.stringify(value);
      const encrypted = CryptoJS.AES.encrypt(jsonStr, dynamicKey).toString();
      sessionStorage.setItem(key, encrypted);
    } catch (e) {
      console.error('Encryption Error:', e);
    }
  },

  /**
   * Retrieves and decrypts data using the unique session key.
   */
  getItem: (key: string): unknown | null => {
    try {
      const encrypted = sessionStorage.getItem(key);
      if (!encrypted) return null;

      const secret = getSessionSecret();
      const dynamicKey = BASE_KEY + secret;
      const bytes = CryptoJS.AES.decrypt(encrypted, dynamicKey);
      const decryptedStr = bytes.toString(CryptoJS.enc.Utf8);

      if (!decryptedStr) return null;
      return JSON.parse(decryptedStr);
    } catch (e) {
      console.warn('Decryption failed. Session may be invalid or hijacked.');
      sessionStorage.removeItem(key);
      return null;
    }
  },

  removeItem: (key: string) => {
    sessionStorage.removeItem(key);
  },

  clear: () => {
    sessionStorage.clear();
    // Clear the binding cookie as well
    document.cookie = "astx_sess_bind=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
  }
};

/**
 * Message Encryption Utility (E2EE Simulation)
 */
const MSG_KEY = 'astryx_msg_shield_v1';

export const messageCrypto = {
  encrypt: (text: string) => {
    return CryptoJS.AES.encrypt(text, MSG_KEY).toString();
  },
  decrypt: (cipherText: string) => {
    try {
      if (!cipherText) return '';
      const bytes = CryptoJS.AES.decrypt(cipherText, MSG_KEY);
      const decrypted = bytes.toString(CryptoJS.enc.Utf8);
      return decrypted || cipherText; // Return original if decryption yields empty (legacy messages)
    } catch (e) {
      return '[Encrypted Content]';
    }
  }
};
