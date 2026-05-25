/**
 * 🛡️ Tactical Route Security Utility
 * Obfuscates sensitive paths to prevent discovery via guessing
 */

export const SECURE_ROUTES = {
  ADMIN: "/_v_adm_9x3k2m",
  MEMBER_LOGIN: "/_v_mem_auth_7p2n8v",
  MEMBER_DASHBOARD: "/_v_mem_dash_4v8n1x",
  HACKATHON_LOGIN: "/_v_hck_auth_2x9p5c",
  HACKATHON_DASHBOARD: "/_v_hck_dash_5m1k9z",
  HACKATHON_REGISTER: "/_v_hck_reg_8n4v2b",
  ATTENDANCE: "/_v_att_6k3m9n",
  MANAGE_EVENTS: "/_v_evt_3b7v2c",
  WRITE_BLOG: "/_v_blg_9n4x1z",
  MEMBERS: "/_v_mbs_2c8v5m",
  JOIN: "/_v_jon_7x2n9p",
  GALLERY: "/_v_gal_4v1m8c",
};

// Legacy fallback for any code still trying to call this
export const obfuscateRoute = (path: string): string => {
  return path;
};

