import CryptoJS from 'crypto-js';

// 🛡️ SECURITY KEY: In a real production app, this should ideally be an environment variable.
// For this client-side obfuscation, we'll use a fixed internal key.
const SECRET_KEY = 'astryx_secure_vault_2026';

/**
 * Secure Storage Utility
 * Encrypts data before storing in sessionStorage to prevent clear-text inspection.
 */
export const secureStorage = {
  /**
   * Encrypts and saves data to sessionStorage.
   */
  setItem: (key: string, value: any) => {
    try {
      const jsonStr = JSON.stringify(value);
      const encrypted = CryptoJS.AES.encrypt(jsonStr, SECRET_KEY).toString();
      sessionStorage.setItem(key, encrypted);
    } catch (e) {
      console.error('Encryption Error:', e);
    }
  },

  /**
   * Retrieves and decrypts data from sessionStorage.
   */
  getItem: (key: string): any | null => {
    try {
      const encrypted = sessionStorage.getItem(key);
      if (!encrypted) return null;

      const bytes = CryptoJS.AES.decrypt(encrypted, SECRET_KEY);
      const decryptedStr = bytes.toString(CryptoJS.enc.Utf8);
      
      if (!decryptedStr) return null;
      return JSON.parse(decryptedStr);
    } catch (e) {
      // If decryption fails (e.g. key change), clear and return null
      console.warn('Decryption failed for key:', key);
      sessionStorage.removeItem(key);
      return null;
    }
  },

  /**
   * Removes an item from sessionStorage.
   */
  removeItem: (key: string) => {
    sessionStorage.removeItem(key);
  },

  /**
   * Clears all sessionStorage.
   */
  clear: () => {
    sessionStorage.clear();
  }
};

/**
 * Message Encryption Utility (E2EE Simulation)
 */
const MSG_KEY = 'astryx_msg_shield_v1'; // In production, this should be derived from user/admin keys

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
