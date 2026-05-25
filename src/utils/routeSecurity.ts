/**
 * 🛡️ Tactical Route Security Utility
 * Obfuscates sensitive paths to prevent discovery via guessing
 */

const SECRET_SALT = "ASTRYX_BEYOND_THE_VOID_2026";

/**
 * Simple obfuscation function (Base64 + Salt + Slice)
 * Not real encryption, but makes URLs non-guessable
 */
export const obfuscateRoute = (path: string): string => {
  if (path === "/" || path === "*") return path;
  
  const reversedPath = path.split("").reverse().join("");
  // Create a pseudo-hash from the reversed path and salt
  const hash = btoa(`${reversedPath}:${SECRET_SALT}`)
    .replace(/[+/=]/g, "") // Remove URL-unsafe characters
    .toLowerCase()
    .slice(0, 12); // Short, clean hash
    
  return `/_v${hash}`;
};

/**
 * Tactical Route Mapping
 * Define all sensitive paths here to be obfuscated
 */
export const SECURE_ROUTES = {
  ADMIN: obfuscateRoute("/admin"),
  MEMBER_LOGIN: obfuscateRoute("/member-login"),
  MEMBER_DASHBOARD: obfuscateRoute("/member-dashboard"),
  HACKATHON_LOGIN: obfuscateRoute("/hackathon-login"),
  HACKATHON_DASHBOARD: obfuscateRoute("/hackathon-dashboard"),
  HACKATHON_REGISTER: obfuscateRoute("/hackathon-register"),
  ATTENDANCE: obfuscateRoute("/attendance"),
  MANAGE_EVENTS: obfuscateRoute("/manage-events"),
  WRITE_BLOG: obfuscateRoute("/write-blog"),
  MEMBERS: obfuscateRoute("/members"),
  JOIN: obfuscateRoute("/join"),
  GALLERY: obfuscateRoute("/gallery"),
};
