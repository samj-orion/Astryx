import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SECURE_ROUTES } from '@/utils/routeSecurity';
import Logo from '@/components/Logo';
import {
  Shield,
  LogOut,
  LayoutDashboard,
  Users,
  Trophy,
  Settings,
  Bell,
  CheckCircle,
  XCircle,
  Eye,
  UserPlus,
  ClipboardCheck,
  Search,
  MoreVertical,
  ChevronRight,
  Globe,
  Loader2,
  Trash2,
  ExternalLink,
  Github,
  Linkedin,
  Zap,
  MessageSquare,
  Send,
  Check,
  CheckCheck,
  Smile,
  Paperclip,
  Info,
  ChevronLeft,
  Filter,
  ShieldAlert,
  ArrowLeft,
  QrCode,
  Image as ImageIcon,
  Upload,
  FileText,
  History,
  Plus,
  Activity,
  X,
  User,
  Lock,
  Calendar,
  MapPin,
  Download,
  Save
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import bcrypt from 'bcryptjs';
import { rateLimit } from '@/utils/rateLimit';
import { trafficController } from '@/utils/trafficController';
import { messageCrypto, secureStorage } from '@/utils/storage';

import { useSecuritySession } from '@/hooks/useSecuritySession';
import { useSecurityLogger } from '@/hooks/useSecurityLogger';

interface Application {
  id: string;
  name: string;
  email: string;
  phone: string;
  college: string;
  status: string;
  created_at: string;
  branch?: string;
  year?: string;
  experience?: string;
  interests?: string[];
  dob?: string;
  referral_source?: string;
  skills?: string[];
  why_join?: string;
  github_url?: string;
  linkedin_url?: string;
  portfolio_url?: string;
}

interface Member {
  member_id: string;
  name: string;
  role: string;
  email?: string;
  category?: string;
  image_url?: string;
  domain?: string;
  github_url?: string;
  linkedin_url?: string;
  bio?: string;
  experience?: string;
  projects?: string;
  current_project?: string;
  id?: string;
  can_write_post?: boolean;
  can_manage_events?: boolean;
  can_take_attendance?: boolean;
}

interface Team {
  id: string;
  registration_id: string;
  team_name: string;
  status: string;
  created_at: string;
  l_name: string;
  l_email: string;
  l_phone: string;
  l_college: string;
  team_size: number;
  score?: number;
  rank_number?: number;
  project_link?: string;
  problem_statement?: string;
  m2_name?: string;
  m2_email?: string;
  m2_phone?: string;
  m3_name?: string;
  m3_email?: string;
  m3_phone?: string;
  m4_name?: string;
  m4_email?: string;
  m4_phone?: string;
  l_present?: boolean;
  m2_present?: boolean;
  m3_present?: boolean;
  m4_present?: boolean;
  l_college_name?: string;
  payment_ref?: string;
  payment_slip_url?: string;
}

interface Event {
  id?: string;
  title: string;
  event_date: string;
  date?: string;
  category?: string;
  banner_url?: string;
  qr_code_url?: string;
  description?: string;
  event_location?: string;
  location?: string;
  slug?: string;
  is_active?: boolean;
  registration_fee?: string;
  form_config?: any;
  sort_date?: string;
  register_url?: string;
  created_at?: string;
}

interface Post {
  id?: string;
  title: string;
  author_name: string;
  published?: number;
  created_at: string;
  cover_emoji?: string;
  summary?: string;
  content?: string;
  tags?: string;
  updated_at?: string;
}

interface GalleryItem {
  id?: string;
  title: string;
  image_url: string;
  event_date: string;
  category?: string;
  description?: string;
}

interface Notification {
  id: string;
  title: string;
  content: string;
  created_at: string;
  target_id?: string | null;
}

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string;
  is_read?: boolean;
}

const Admin = () => {
  const navigate = useNavigate();
  useSecuritySession(true, 'sb-hoaczwxlinmwlylncfur-auth-token', SECURE_ROUTES.ADMIN);
  const { logSecurityEvent } = useSecurityLogger();
  const [isAuthenticated, setIsAuthenticated] = useState(() => !!secureStorage.getItem('sb-hoaczwxlinmwlylncfur-auth-token'));
  const [activeTab, setActiveTab] = useState<string>('apps');
  const [isLoading, setIsLoading] = useState(false);
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [applications, setApplications] = useState<Application[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [hackathonTeams, setHackathonTeams] = useState<Team[]>([]);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [isEditingTeam, setIsEditingTeam] = useState(false);
  const [editedTeam, setEditedTeam] = useState<Team | null>(null);
  const [configError, setConfigError] = useState(false);
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isEditingEvent, setIsEditingEvent] = useState(false);
  const [editedEvent, setEditedEvent] = useState<Event | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [isEditingPost, setIsEditingPost] = useState(false);
  const [editedPost, setEditedPost] = useState<Post | null>(null);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [isGalleryModalOpen, setIsGalleryModalOpen] = useState(false);
  const [isEditingGallery, setIsEditingGallery] = useState(false);
  const [editedGalleryItem, setEditedGalleryItem] = useState<GalleryItem | null>(null);
  const [galleryFile, setGalleryFile] = useState<File | null>(null);

  const [rosterMembers, setRosterMembers] = useState<Member[]>([]);
  const [isRosterModalOpen, setIsRosterModalOpen] = useState(false);
  const [isEditingRoster, setIsEditingRoster] = useState(false);
  const [editedRoster, setEditedRoster] = useState<Member | null>(null);
  const [rosterFile, setRosterFile] = useState<File | null>(null);

  const [hackathonSettings, setHackathonSettings] = useState<any>({
    event_name: 'Astryx Hackathon 2026',
    event_date: 'April 19–20, 2026',
    event_location: 'Main Auditorium',
    min_team_size: 2,
    max_team_size: 4,
    registration_fee: '₹200',
    qr_code_url: '',
    banner_url: '',
    registration_open: true
  });

  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [qrFile, setQrFile] = useState<File | null>(null);

  // Messaging States
  const [messages, setMessages] = useState<Message[]>([]);
  const [adminChatActive, setAdminChatActive] = useState<string | null>(null);
  const [adminReply, setAdminReply] = useState('');
  const [isAdminSending, setIsAdminSending] = useState(false);
  const [adminSearchQuery, setAdminSearchQuery] = useState('');
  const [appSearchQuery, setAppSearchQuery] = useState('');
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const [adminChatTarget, setAdminChatTarget] = useState<string | null>(null);
  const [msgFilter, setMsgFilter] = useState('all');
  const [showProfile, setShowProfile] = useState(true);
  const [eventBannerFile, setEventBannerFile] = useState<File | null>(null);
  const [eventQrFile, setEventQrFile] = useState<File | null>(null);
  const [hackathonSearchQuery, setHackathonSearchQuery] = useState('');
  
  const [scrollPositions, setScrollPositions] = useState<{ [key: string]: number }>({});
  const [isMobileView, setIsMobileView] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const switchTab = (tab: string) => {
    setActiveTab(tab);
    fetchData(tab);
  };

  const handleScroll = () => {
    if (chatContainerRef.current && adminChatActive) {
      setScrollPositions(prev => ({ ...prev, [adminChatActive]: chatContainerRef.current?.scrollTop || 0 }));
    }
  };

  const scrollToBottom = (force = false) => {
    if (!chatContainerRef.current) return;
    const { scrollHeight, scrollTop, clientHeight } = chatContainerRef.current;
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 150;
    if (force || isAtBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: force ? "auto" : "smooth" });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (chatContainerRef.current && adminChatActive && scrollPositions[adminChatActive] !== undefined) {
      chatContainerRef.current.scrollTop = scrollPositions[adminChatActive];
    } else if (adminChatActive) {
      scrollToBottom(true);
    }
  }, [adminChatActive]);

  const rotateSession = () => {
    const sessionKey = 'sb-hoaczwxlinmwlylncfur-auth-token';
    const current = secureStorage.getItem(sessionKey);
    if (current) {
      // Add rotation entropy
      const rotated = { ...(current as any), rotated_at: Date.now(), entropy: Math.random().toString(36) };
      secureStorage.setItem(sessionKey, rotated);
    }
  };

  // Helper: Group messages by date
  const groupMessages = (msgs: any[]) => {
    const groups: { [key: string]: any[] } = {};
    msgs.forEach(msg => {
      const date = new Date(msg.created_at).toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      const today = new Date().toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      const yesterday = new Date(Date.now() - 86400000).toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

      let label = date;
      if (date === today) label = 'Today';
      else if (date === yesterday) label = 'Yesterday';

      if (!groups[label]) groups[label] = [];
      groups[label].push(msg);
    });
    return groups;
  };

  const fetchData = useCallback(async (tab: string) => {
    // 🛡️ LOAD BALANCER: Check cache first
    const cached = trafficController.getCachedData<any[]>(`admin_${tab}`);
    if (cached) {
      if (tab === 'apps') setApplications(cached);
      else if (tab === 'members') setMembers(cached);
      else if (tab === 'hackathon') setHackathonTeams(cached);
      else if (tab === 'notifications') setNotifications(cached);
      else if (tab === 'messages') setMessages(cached);
      else if (tab === 'events') setEvents(cached);
      else if (tab === 'posts') setPosts(cached);
      else if (tab === 'gallery') setGalleryItems(cached);
    }

    setIsLoading(true);
    // 🛡️ LOAD BALANCER: Queue the request if traffic is high
    await trafficController.executeSecureAction(`fetch_${tab}`, async () => {
      try {
        if (tab === 'apps') {
          const { data } = await supabase.from('applications').select('*').order('created_at', { ascending: false });
          if (data) {
            setApplications(data);
            trafficController.setCachedData('admin_apps', data);
          }
        } else if (tab === 'members') {
          const { data } = await supabase.from('club_members').select('*').order('created_at', { ascending: false });
          if (data) {
            setMembers(data);
            trafficController.setCachedData('admin_members', data);
          }
        } else if (tab === 'hackathon') {
          const { data } = await supabase.from('hackathon_registrations').select('*').order('created_at', { ascending: false });
          if (data) {
            setHackathonTeams(data);
            trafficController.setCachedData('admin_hackathon', data);
          }
        } else if (tab === 'notifications') {
          const { data } = await supabase.from('notifications').select('*').order('created_at', { ascending: false });
          if (data) {
            setNotifications(data);
            trafficController.setCachedData('admin_notifications', data);
          }
        } else if (tab === 'messages') {
          const { data: msgData } = await supabase.from('messages').select('*').order('created_at', { ascending: true });
          if (msgData) {
            setMessages(msgData);
            trafficController.setCachedData('admin_messages', msgData);
          }
          const { data: memData } = await supabase.from('club_members').select('*').order('name');
          if (memData) setMembers(memData);
        } else if (tab === 'settings') {
          const { data, error } = await supabase.from('hackathon_settings').select('*').eq('id', 'current_event').single();
          if (error && error.code !== 'PGRST116') throw error;
          if (data) setHackathonSettings(data);
        } else if (tab === 'events') {
          const { data, error } = await supabase.from('hackathon_events').select('*').order('created_at', { ascending: false });
          if (error) throw error;
          if (data) {
            setEvents(data);
            trafficController.setCachedData('admin_events', data);
          }
        } else if (tab === 'posts') {
          const { data, error } = await supabase.from('posts').select('*').order('created_at', { ascending: false });
          if (error) throw error;
          if (data) {
            setPosts(data);
            trafficController.setCachedData('admin_posts', data);
          }
        } else if (tab === 'gallery') {
          try {
            const { data, error } = await supabase.from('gallery' as any).select('*').order('event_date', { ascending: false });
            if (!error && data) {
              setGalleryItems(data);
              trafficController.setCachedData('admin_gallery', data);
            }
          } catch (err) {
            setGalleryItems([]);
          }
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        console.error('System Access Violation Detected:', message);
      } finally {
        setIsLoading(false);
      }
    });
  }, []);

  useEffect(() => {
    // Verify Supabase Config
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

    if (!url || url.includes('placeholder') || !key || key.includes('your-anon-key')) {
      setConfigError(true);
      return;
    }

    const checkSession = async () => {
      // 1. Check Supabase Auth Session
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data: roles } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', session.user.id)
          .eq('role', 'admin')
          .single();

        if (roles) {
          setIsAuthenticated(true);
          fetchData('apps');
          fetchData('posts');
          return;
        }
      }

      // 2. 🛡️ Check Secure Vault (Bypass Session)
      const bypassSession = secureStorage.getItem('sb-hoaczwxlinmwlylncfur-auth-token') as any;
      if (bypassSession) {
        // Verify Fingerprint Integrity
        const fingerprint = btoa(navigator.userAgent + navigator.language).slice(0, 16);
        if (bypassSession.fingerprint === fingerprint) {
          setIsAuthenticated(true);
          fetchData('apps');
          fetchData('posts');
        } else {
          secureStorage.removeItem('sb-hoaczwxlinmwlylncfur-auth-token');
        }
      }
    };
    checkSession();

    // ⚡ REAL-TIME: Global listener for hackathon attendance and status updates
    const channel = supabase
      .channel('admin-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        () => {
          fetchData('messages');
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchData]);

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notifTarget, setNotifTarget] = useState('all');
  const [notifContent, setNotifContent] = useState('');

  const handleAcceptApplication = async (app: any) => {
    if (!confirm(`Are you sure you want to accept ${app.name}?`)) return;

    try {
      setIsLoading(true);
      const memberId = app.id;
      const tempPassword = Math.random().toString(36).slice(-8).toUpperCase();

      // 1. Update application status
      const { error: appError } = await supabase
        .from('applications')
        .update({ status: 'accepted' })
        .eq('id', app.id);

      if (appError) throw appError;

      // 2. Add to club_members
      const hashedPassword = bcrypt.hashSync(tempPassword, 10);
      const { error: memberError } = await supabase
        .from('club_members')
        .insert({
          member_id: memberId,
          name: app.name,
          role: 'Member',
          category: 'Member',
          password_hash: hashedPassword,
          github_url: app.github_url || '',
          linkedin_url: app.linkedin_url || '',
          bio: app.portfolio_url || '',
          experience: app.experience || '',
          domain: Array.isArray(app.interests) ? app.interests.join(', ') : ''
        });

      if (memberError) throw memberError;

      alert(`✅ Application Accepted!\n\nMember ID: ${memberId}\nTemporary Password: ${tempPassword}\n\nPlease provide these credentials to the new member.`);
      fetchData('apps');
      setIsModalOpen(false);
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRejectApplication = async (appId: string) => {
    if (!confirm('Are you sure you want to reject this application?')) return;
    try {
      setIsLoading(true);
      const { error } = await supabase
        .from('applications')
        .update({ status: 'rejected' })
        .eq('id', appId);
      if (error) throw error;
      alert('Application rejected.');
      fetchData('apps');
      setIsModalOpen(false);
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateRole = async (memberId: string, currentRole: string) => {
    const newRole = prompt(`Update role for ${memberId}:`, currentRole);
    if (newRole === null || newRole === currentRole) return;
    try {
      const { error } = await supabase.from('club_members').update({ role: newRole }).eq('member_id', memberId);
      if (error) throw error;
      fetchData('members');
    } catch (err: any) {
      alert('Error updating role: ' + err.message);
    }
  };

  const toggleAccess = async (memberId: string, field: 'can_write_post' | 'can_manage_events' | 'can_take_attendance', currentState: boolean) => {
    try {
      const updateData: any = { [field]: !currentState };
      const { error } = await supabase.from('club_members').update(updateData).eq('member_id', memberId);
      if (error) throw error;
      fetchData('members');
    } catch (err: any) {
      alert('Error updating permissions: ' + err.message);
    }
  };

  const handleDeleteMember = async (memberId: string) => {
    if (!confirm(`Permanently delete member ${memberId}?`)) return;
    try {
      setIsLoading(true);
      const { error } = await supabase.from('club_members').delete().eq('member_id', memberId);
      if (error) throw error;
      fetchData('members');
    } catch (err: any) {
      alert('Error deleting member: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (memberId: string) => {
    const newPassword = Math.random().toString(36).slice(-8).toUpperCase();
    if (!confirm(`Are you sure you want to reset password for ${memberId}?\nNew password will be: ${newPassword}`)) return;

    try {
      setIsLoading(true);
      const hashedPassword = bcrypt.hashSync(newPassword, 10);
      const { error } = await supabase
        .from('club_members')
        .update({ password_hash: hashedPassword })
        .eq('member_id', memberId);

      if (error) throw error;
      alert(`✅ Password reset successfully!\n\nNew Password: ${newPassword}\n\nNOTE: Password has been securely hashed.`);
    } catch (err: any) {
      alert('Error resetting password: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const sendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifContent) return;
    try {
      setIsLoading(true);
      const { error } = await supabase.from('notifications').insert({
        target_id: notifTarget === 'all' ? null : notifTarget,
        content: notifContent
      });
      if (error) throw error;
      setNotifContent('');
      fetchData('notifications');
    } catch (err: any) {
      alert('Error sending notification: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteNotif = async (id: string) => {
    if (!confirm('Delete notification?')) return;
    try {
      const { error } = await supabase.from('notifications').delete().eq('id', id);
      if (error) throw error;
      fetchData('notifications');
    } catch (err: any) {
      alert('Error deleting notification: ' + err.message);
    }
  };

  const handleDeleteTeam = async (id: string, teamName: string) => {
    if (!confirm(`Are you sure you want to delete team "${teamName}"? This action cannot be undone.`)) return;
    try {
      setIsLoading(true);
      const { error } = await supabase.from('hackathon_registrations').delete().eq('id', id);
      if (error) throw error;
      fetchData('hackathon');
    } catch (err: any) {
      alert('Error deleting team: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const broadcastToHackathon = async () => {
    const message = prompt('Enter message to broadcast to all hackathon teams:');
    if (message === null) return; // User cancelled

    if (message.trim() === '') {
      if (!confirm('You are about to clear the broadcast message for all teams. Continue?')) return;
    } else {
      if (!confirm(`Are you sure you want to broadcast this message to all ${hackathonTeams.length} teams?`)) return;
    }

    setIsLoading(true);
    try {
      // 🛡️ SECURITY: Update all rows in hackathon_registrations
      const { error } = await supabase
        .from('hackathon_registrations' as any)
        .update({ notification: message.trim() || null })
        .not('id', 'is', null);

      if (error) throw error;
      alert(message.trim() ? '✅ Broadcast sent successfully to all teams!' : '✅ Broadcast cleared for all teams!');
      fetchData('hackathon');
    } catch (err: any) {
      alert('Error broadcasting message: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const sendAdminReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminReply.trim() || !adminChatActive) return;

    setIsAdminSending(true);
    try {
      const { error } = await supabase.from('messages').insert({
        sender_id: 'admin',
        receiver_id: adminChatActive,
        content: messageCrypto.encrypt(adminReply.trim()),
        is_read: false
      });

      if (error) throw error;
      setAdminReply('');
      fetchData('messages');
    } catch (err: any) {
      alert('Failed to send reply: ' + err.message);
    } finally {
      setIsAdminSending(false);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    if (!confirm('Delete this event form? Registrations will remain but the form will be inaccessible.')) return;
    try {
      setIsLoading(true);
      const { error } = await supabase.from('hackathon_events').delete().eq('id', id);
      if (error) throw error;
      fetchData('events');
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      let finalBannerUrl = editedEvent.banner_url;
      let finalQrUrl = editedEvent.qr_code_url;

      // Upload Banner if selected
      if (eventBannerFile) {
        const fileExt = eventBannerFile.name.split('.').pop();
        const fileName = `event-banner-${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('DATA_Astryx')
          .upload(fileName, eventBannerFile);

        if (uploadError) {
          console.error("Banner upload error:", uploadError);
          throw new Error(`Failed to upload banner: ${uploadError.message}`);
        }

        const { data: { publicUrl } } = supabase.storage
          .from('DATA_Astryx')
          .getPublicUrl(fileName);
        finalBannerUrl = publicUrl;
      }

      // Upload QR if selected
      if (eventQrFile) {
        const fileExt = eventQrFile.name.split('.').pop();
        const fileName = `event-qr-${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('DATA_Astryx')
          .upload(fileName, eventQrFile);

        if (uploadError) {
          console.error("QR upload error:", uploadError);
          throw new Error(`Failed to upload QR code: ${uploadError.message}`);
        }

        const { data: { publicUrl } } = supabase.storage
          .from('DATA_Astryx')
          .getPublicUrl(fileName);
        finalQrUrl = publicUrl;
      }

      const updatedEvent = {
        ...editedEvent,
        banner_url: finalBannerUrl,
        qr_code_url: finalQrUrl
      };

      if (isEditingEvent) {
        const { error } = await supabase.from('hackathon_events').update(updatedEvent).eq('id', editedEvent.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('hackathon_events').insert([updatedEvent]);
        if (error) throw error;
      }
      setIsEventModalOpen(false);
      setEventBannerFile(null);
      setEventQrFile(null);
      fetchData('events');
      alert('✅ Event saved!');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      alert('Error: ' + message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeletePost = async (id: string) => {
    if (!confirm('Delete this archive entry?')) return;
    try {
      setIsLoading(true);
      const { error } = await supabase.from('posts').delete().eq('id', id);
      if (error) throw error;
      fetchData('posts');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      alert('Error: ' + message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (isEditingPost) {
        const { error } = await supabase.from('posts').update(editedPost).eq('id', editedPost.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('posts').insert([editedPost]);
        if (error) throw error;
      }
      setIsPostModalOpen(false);
      fetchData('posts');
      alert('✅ Archive updated!');
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveGalleryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      let finalImageUrl = editedGalleryItem.image_url;

      if (galleryFile) {
        const fileExt = galleryFile.name.split('.').pop();
        const fileName = `gallery-${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('DATA_Astryx')
          .upload(fileName, galleryFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('DATA_Astryx')
          .getPublicUrl(fileName);
        finalImageUrl = publicUrl;
      }

      const itemData = {
        ...editedGalleryItem,
        image_url: finalImageUrl
      };

      if (isEditingGallery) {
        const { error } = await supabase.from('gallery' as any).update(itemData).eq('id', editedGalleryItem.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('gallery' as any).insert([itemData]);
        if (error) throw error;
      }

      setIsGalleryModalOpen(false);
      setGalleryFile(null);
      fetchData('gallery');
      alert('✅ Gallery item saved!');
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteGalleryItem = async (id: string) => {
    if (!confirm('Delete this gallery item?')) return;
    try {
      setIsLoading(true);
      const { error } = await supabase.from('gallery' as any).delete().eq('id', id);
      if (error) throw error;
      fetchData('gallery');
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteRoster = async (id: string) => {
    if (!confirm('Delete this operative from the club?')) return;
    try {
      setIsLoading(true);
      const { error } = await supabase.from('club_members').delete().eq('member_id', id);
      if (error) throw error;
      fetchData('members');
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveRoster = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      let finalImageUrl = editedRoster.image_url;

      if (rosterFile) {
        const fileExt = rosterFile.name.split('.').pop();
        const fileName = `roster-${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('DATA_Astryx')
          .upload(fileName, rosterFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('DATA_Astryx')
          .getPublicUrl(fileName);
        finalImageUrl = publicUrl;
      }

      const itemData = {
        name: editedRoster.name,
        role: editedRoster.role,
        category: editedRoster.category,
        domain: editedRoster.domain,
        github_url: editedRoster.github_url,
        linkedin_url: editedRoster.linkedin_url,
        bio: editedRoster.bio,
        experience: editedRoster.experience,
        projects: editedRoster.projects,
        current_project: editedRoster.current_project,
        image_url: finalImageUrl
      };

      if (isEditingRoster) {
        const { error } = await supabase.from('club_members').update(itemData).eq('member_id', editedRoster.member_id);
        if (error) throw error;
      }

      setIsRosterModalOpen(false);
      setRosterFile(null);
      fetchData('members');
      alert('✅ Profile saved to club members!');
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const importPostToGallery = (post: any) => {
    setEditedGalleryItem({
      title: post.title,
      description: post.summary,
      event_date: post.created_at.split('T')[0],
      category: 'Posts',
      image_url: ''
    });
    setIsEditingGallery(false);
    setIsGalleryModalOpen(true);
  };

  const exportHackathonData = () => {
    try {
      if (hackathonTeams.length === 0) {
        alert('No data available for export.');
        return;
      }

      // 🛡️ Data Sanitization for CSV
      const headers = [
        'Registration ID', 'Team Name', 'Status', 'Lead Name', 'Lead Email', 
        'Lead Phone', 'Lead College', 'Team Size', 'Score', 'Rank', 
        'Project Link', 'Problem Statement', 
        'M2 Name', 'M2 Email', 'M2 Phone',
        'M3 Name', 'M3 Email', 'M3 Phone',
        'M4 Name', 'M4 Email', 'M4 Phone'
      ];

      const csvRows = [
        headers.join(','), // Header row
        ...hackathonTeams.map(t => {
          const row = [
            t.registration_id,
            `"${t.team_name.replace(/"/g, '""')}"`,
            t.status,
            `"${t.l_name.replace(/"/g, '""')}"`,
            t.l_email,
            `'${t.l_phone}`, // Prefix with ' to force Excel to treat as text
            `"${t.l_college.replace(/"/g, '""')}"`,
            t.team_size,
            t.score || 0,
            t.rank_number || 'N/A',
            t.project_link || '',
            `"${(t.problem_statement || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`,
            `"${(t.m2_name || '').replace(/"/g, '""')}"`,
            `"${(t.m2_email || '').replace(/"/g, '""')}"`,
            `'${(t.m2_phone || '')}`, // Prefix with '
            `"${(t.m3_name || '').replace(/"/g, '""')}"`,
            `"${(t.m3_email || '').replace(/"/g, '""')}"`,
            `'${(t.m3_phone || '')}`, // Prefix with '
            `"${(t.m4_name || '').replace(/"/g, '""')}"`,
            `"${(t.m4_email || '').replace(/"/g, '""')}"`,
            `'${(t.m4_phone || '')}` // Prefix with '
          ];
          return row.join(',');
        })
      ];

      const csvContent = csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `Astryx_Hackathon_Manifest_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      alert('✅ Tactical manifest exported successfully!');
    } catch (err: any) {
      alert('Export failed: ' + err.message);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsLoading(true);
    try {
      const isBlocked = rateLimit.check('admin');
      if (isBlocked.isBlocked) {
        const message = isBlocked.isPermanent
          ? "Account permanently locked due to multiple failed attempts. Contact system administrator."
          : `Too many failed attempts. Please try again in ${Math.ceil(isBlocked.timeLeft / 60)} minutes.`;
        setLoginError(message);
        setIsLoading(false);
        return;
      }

      // 1. Sign in with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: loginData.username,
        password: loginData.password
      });

      if (authError) {
        rateLimit.recordAttempt('admin', false);
        await logSecurityEvent('login_failure', 'medium', loginData.username, { error: authError.message });
        setLoginError(authError.message);
        return;
      }

      // 2. Verify Admin Role
      if (authData.user) {
        const { data: roleData, error: roleError } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', authData.user.id)
          .eq('role', 'admin')
          .single();

        if (roleError || !roleData) {
          rateLimit.recordAttempt('admin', false);
          await supabase.auth.signOut();
          setLoginError("Access Denied: You do not have administrator privileges.");
        } else {
          rateLimit.recordAttempt('admin', true);
          const sessionSecret = document.cookie.split('; ').find(row => row.startsWith('astx_sess_bind='))?.split('=')[1] || '';
          const fingerprint = btoa(navigator.userAgent + navigator.language + sessionSecret).slice(0, 24);
          setIsAuthenticated(true);
          secureStorage.setItem('sb-hoaczwxlinmwlylncfur-auth-token', {
            id: authData.user.id,
            type: 'auth',
            fingerprint
          });
          fetchData('apps');
        }
      }
    } catch (e) {
      setLoginError("SECURITY ALERT: Authentication service temporarily unavailable. System protected.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setIsAuthenticated(false);
    secureStorage.clear(); // 🛡️ SECURITY: Full vault wipe on logout
    window.location.replace(SECURE_ROUTES.ADMIN); // 🛡️ SECURITY: Wipe history state
  };

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      let finalBannerUrl = hackathonSettings.banner_url;
      let finalQrUrl = hackathonSettings.qr_code_url;

      // Upload Banner if selected
      if (bannerFile) {
        const fileExt = bannerFile.name.split('.').pop();
        const fileName = `banner-${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('DATA_Astryx')
          .upload(fileName, bannerFile);

        if (uploadError) {
          console.error("Banner upload error:", uploadError);
          throw new Error(`Failed to upload banner: ${uploadError.message}`);
        }

        const { data: { publicUrl } } = supabase.storage
          .from('DATA_Astryx')
          .getPublicUrl(fileName);
        finalBannerUrl = publicUrl;
      }

      // Upload QR if selected
      if (qrFile) {
        const fileExt = qrFile.name.split('.').pop();
        const fileName = `qr-${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('DATA_Astryx')
          .upload(fileName, qrFile);

        if (uploadError) {
          console.error("QR upload error:", uploadError);
          throw new Error(`Failed to upload QR code: ${uploadError.message}`);
        }

        const { data: { publicUrl } } = supabase.storage
          .from('DATA_Astryx')
          .getPublicUrl(fileName);
        finalQrUrl = publicUrl;
      }

      const { error } = await supabase
        .from('hackathon_settings')
        .upsert({
          ...hackathonSettings,
          id: 'current_event',
          banner_url: finalBannerUrl,
          qr_code_url: finalQrUrl,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;
      rotateSession(); // 🛡️ SECURITY: Session Rotation
      alert('✅ Settings updated successfully!');
      setBannerFile(null);
      setQrFile(null);
      fetchData('settings');
    } catch (err: any) {
      console.error("Configuration update failure:", err.message);
      alert('❌ Update Intercepted: System configuration could not be finalized. Please check permissions.');
    } finally {
      setIsLoading(false);
    }
  };

  if (configError) {
    return (
      <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center p-8 relative overflow-hidden">
        {/* Cinematic Background Artifacts */}
        <div className="fixed inset-0 z-0">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.05)_0%,transparent_70%)]"></div>
          <div className="absolute inset-0 grid-bg-premium opacity-10"></div>
          <motion.div 
            animate={{ opacity: [0.1, 0.2, 0.1] }}
            transition={{ duration: 4, repeat: Infinity }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-destructive/10 rounded-full blur-[120px]"
          ></motion.div>
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 glass-panel max-w-2xl w-full p-16 rounded-[4rem] border-destructive/20 text-center shadow-[0_40px_100px_rgba(0,0,0,0.8)]"
        >
          <div className="relative mb-12">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              className="w-32 h-32 border-2 border-dashed border-destructive/30 rounded-full mx-auto"
            ></motion.div>
            <div className="absolute inset-0 flex items-center justify-center">
              <ShieldAlert size={56} className="text-destructive animate-pulse" />
            </div>
          </div>

          <h2 className="text-4xl font-black tracking-tighter uppercase mb-6 flex items-center justify-center gap-4">
            <span className="text-destructive">SYSTEM</span> ANOMALY
          </h2>
          
          <div className="space-y-6 mb-12">
            <div className="p-6 rounded-2xl bg-destructive/5 border border-destructive/10">
              <p className="text-[10px] font-black text-destructive uppercase tracking-[0.4em] mb-4">Integrity Check Failed</p>
              <p className="text-[11px] font-black text-white/40 uppercase tracking-widest leading-relaxed">
                Critical configuration environment variables (VITE_SUPABASE_URL / ANON_KEY) are missing or corrupted. 
                Platform stabilization impossible in current state.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 3, repeat: Infinity }}
                  className="h-full bg-destructive shadow-[0_0_15px_rgba(255,0,0,0.5)]"
                ></motion.div>
              </div>
              <p className="text-[9px] font-black text-white/20 uppercase tracking-[0.5em]">Attempting automated recovery sequence...</p>
            </div>
          </div>

          <div className="flex gap-4">
            <button 
              onClick={() => window.location.reload()}
              className="flex-1 py-5 bg-destructive text-white font-black rounded-2xl hover:scale-105 active:scale-95 transition-all text-[11px] uppercase tracking-[0.3em] shadow-xl shadow-destructive/20"
            >
              RE-INITIALIZE CORE
            </button>
            <a 
              href="https://vercel.com" 
              target="_blank"
              className="flex-1 py-5 bg-white/5 text-white/40 border border-white/10 font-black rounded-2xl hover:bg-white/10 transition-all text-[11px] uppercase tracking-[0.3em]"
            >
              DEPLOYMENT LOGS
            </a>
          </div>

          <p className="mt-12 text-[9px] font-black text-white/10 uppercase tracking-[0.6em]">
            ASTRYX-SYSTEM-ERROR-L0 // STATUS: CRITICAL
          </p>
        </motion.div>
      </div>
    );
  }

  if (!isAuthenticated) {
    const isCredentialsError = loginError ? (loginError.toLowerCase().includes('credentials') || loginError.toLowerCase().includes('invalid')) : false;
    const isLockoutError = loginError ? (loginError.toLowerCase().includes('locked') || loginError.toLowerCase().includes('failed attempts')) : false;
    const isAccessDenied = loginError ? (loginError.toLowerCase().includes('privileges') || loginError.toLowerCase().includes('access denied')) : false;

    let errorTitle = "Security Violation";
    let ErrorIcon = ShieldAlert;

    if (isCredentialsError) {
      errorTitle = "Invalid Credentials";
      ErrorIcon = XCircle;
    } else if (isLockoutError) {
      errorTitle = "Security Lockout";
      ErrorIcon = ShieldAlert;
    } else if (isAccessDenied) {
      errorTitle = "Access Denied";
      ErrorIcon = ShieldAlert;
    } else if (loginError && (loginError.toLowerCase().includes('unavailable') || loginError.toLowerCase().includes('security alert'))) {
      errorTitle = "Security Alert";
      ErrorIcon = ShieldAlert;
    }

    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6 relative overflow-hidden font-body">
        {/* ── BACKGROUND VISUALS ── */}
        <div className="fixed inset-0 z-0">
          <div className="absolute inset-0 grid-bg-premium opacity-30"></div>
          <div className="absolute inset-0 mesh-gradient opacity-40"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[1000px] bg-primary/10 rounded-full blur-[150px] animate-pulse-glow"></div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="w-full max-w-[520px] relative z-10"
        >
          <div className="glass-panel rounded-[4rem] p-12 md:p-20 shadow-[0_50px_100px_rgba(0,0,0,0.8)] premium-blur relative overflow-hidden group">
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent"></div>
            
            <div className="text-center mb-16">
              <motion.div 
                animate={{ rotate: [0, 90, 180, 270, 360] }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className="w-24 h-24 bg-primary/10 text-primary rounded-[2rem] flex items-center justify-center mx-auto mb-10 border border-primary/20 shadow-[0_0_50px_rgba(195,100,50,0.3)] group-hover:scale-110 transition-transform duration-700"
              >
                <Shield size={40} className="fill-primary/20" />
              </motion.div>
              <h2 className="text-4xl md:text-5xl font-black font-mono tracking-tighter text-white uppercase leading-none">
                System <span className="gradient-text-premium">Core</span>
              </h2>
              <p className="text-primary text-[10px] font-black uppercase tracking-[0.6em] mt-4 opacity-60">Nexus Administrative Gateway</p>
            </div>

            {loginError && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-6 rounded-[2rem] bg-destructive/5 border border-destructive/20 text-destructive text-[11px] font-bold leading-relaxed mb-10 text-center"
              >
                <div className="flex items-center justify-center gap-3 mb-2">
                  <ErrorIcon size={18} />
                  <span className="font-black uppercase tracking-[0.2em]">{errorTitle}</span>
                </div>
                {loginError}
                {loginError.includes("locked") && (
                  <button
                    type="button"
                    onClick={() => {
                      rateLimit.clear('admin');
                      setLoginError('');
                      window.location.reload();
                    }}
                    className="mt-6 w-full py-3 bg-destructive/10 border border-destructive/30 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-destructive hover:text-white transition-all"
                  >
                    Reset Security Lockout
                  </button>
                )}
              </motion.div>
            )}

            <form onSubmit={handleLogin} className="space-y-10">
              <div className="space-y-4">
                <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-6">Administrator Identity</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-7 flex items-center pointer-events-none text-white/20 group-focus-within:text-primary transition-colors">
                    <User size={20} />
                  </div>
                  <input
                    type="email"
                    placeholder="Enter email..."
                    className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] pl-16 pr-8 py-6 outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all duration-500 text-[13px] font-black tracking-widest text-white placeholder:text-white/10 normal-case"
                    value={loginData.username}
                    onChange={e => setLoginData({ ...loginData, username: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-[10px] font-black uppercase tracking-[0.4em] text-white/20 ml-6">Secure Access Key</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-7 flex items-center pointer-events-none text-white/20 group-focus-within:text-primary transition-colors">
                    <Lock size={20} />
                  </div>
                  <input
                    type="password"
                    placeholder="Enter password..."
                    className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] pl-16 pr-8 py-6 outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all duration-500 text-[13px] font-black tracking-widest text-white placeholder:text-white/10 normal-case"
                    value={loginData.password}
                    onChange={e => setLoginData({ ...loginData, password: e.target.value })}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="group relative w-full h-20 bg-white text-background font-black rounded-[1.5rem] shadow-[0_30px_60px_rgba(255,255,255,0.1)] hover:bg-primary hover:text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-500 flex items-center justify-center gap-4 overflow-hidden"
              >
                <div className="absolute inset-0 bg-primary translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
                <div className="relative z-10 flex items-center gap-4 uppercase tracking-[0.4em] text-[11px]">
                  {isLoading ? <Loader2 size={24} className="animate-spin" /> : <Zap size={24} className="fill-current" />}
                  {isLoading ? 'Verifying Integrity...' : 'Initiate Session'}
                </div>
              </button>
            </form>
          </div>
          
          <p className="mt-12 text-center text-[9px] font-black text-white/10 uppercase tracking-[0.8em] select-none">
            ASTRYX-SYSTEM-CORE-V.2.6 // CLASSIFIED
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-body relative overflow-x-hidden">
      {/* ── BACKGROUND VISUALS ── */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 grid-bg-premium opacity-20"></div>
        <div className="absolute top-[-400px] right-[-400px] w-[1000px] h-[1000px] bg-primary/5 rounded-full blur-[200px] animate-pulse-glow"></div>
        <div className="absolute bottom-[-400px] left-[-400px] w-[1000px] h-[1000px] bg-accent/5 rounded-full blur-[200px] animate-float"></div>
      </div>

      <nav className="fixed top-0 left-0 right-0 z-[100] border-b border-white/5 bg-background/60 backdrop-blur-2xl">
        <div className="max-w-[1600px] mx-auto px-10 h-24 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-4">
            <Logo size={48} showText={false} />
            <div className="flex flex-col">
              <span className="text-2xl font-black tracking-tighter text-white uppercase">ASTRYX<span className="text-primary italic">.</span></span>
              <span className="text-[10px] font-black tracking-[0.5em] text-white/20 uppercase">Admin Hub</span>
            </div>
          </Link>
          <div className="flex items-center gap-8">
            <div className="hidden md:flex items-center gap-4 px-6 py-2 rounded-xl bg-white/5 border border-white/10">
              <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-[0_0_10px_rgba(195,100,50,1)]"></div>
              <span className="text-[10px] font-black uppercase tracking-widest text-white/40">Nexus Connection Stable</span>
            </div>
            <button
              onClick={handleLogout}
              className="text-[9px] font-black px-6 py-3 bg-destructive/5 text-destructive border border-destructive/20 rounded-xl hover:bg-destructive hover:text-white hover:scale-105 transition-all flex items-center gap-3 uppercase tracking-widest"
            >
              <LogOut size={16} /> Terminate
            </button>
          </div>
        </div>
      </nav>

      <main className="relative z-10 max-w-[1600px] mx-auto px-10 pt-40 pb-20">
        <div className="flex flex-wrap gap-4 mb-20 p-2 bg-white/[0.02] border border-white/5 rounded-[2rem] backdrop-blur-2xl overflow-x-auto no-scrollbar">
          {[
            { id: 'apps', name: 'Applicants', icon: <UserPlus size={18} /> },
            { id: 'members', name: 'Club Members', icon: <Users size={18} /> },
            { id: 'hackathon', name: 'Hack Teams', icon: <Trophy size={18} /> },
            { id: 'events', name: 'Global Events', icon: <Globe size={18} /> },
            { id: 'posts', name: 'Protocol Archive', icon: <FileText size={18} /> },
            { id: 'gallery', name: 'Visual Gallery', icon: <ImageIcon size={18} /> },
            { id: 'notifications', name: 'Transmissions', icon: <Bell size={18} /> },
            { id: 'messages', name: 'Intelligence', icon: <MessageSquare size={18} /> },
            { id: 'settings', name: 'Core Config', icon: <Settings size={18} /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => switchTab(tab.id)}
              className={`flex items-center gap-3 px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] transition-all rounded-[1.5rem] whitespace-nowrap ${activeTab === tab.id ? 'bg-primary text-background shadow-xl shadow-primary/20 scale-105' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
            >
              {tab.icon}
              {tab.name}
            </button>
          ))}
        </div>

        <section className="animate-in fade-in slide-in-from-bottom-10 duration-1000">

          {/* Stats Bar */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-10 mb-20">
            {[
              { label: 'Intelligence Intake', value: applications.length, sub: 'PENDING REVIEWS' },
              { label: 'Verified Operatives', value: members.length, sub: 'ACTIVE SYNDICATE' },
              { label: 'Tactical Units', value: hackathonTeams.length, sub: 'HACKATHON TEAMS' },
              { label: 'Visual Records', value: galleryItems.length, sub: 'GALLERY ITEMS' }
            ].map((stat, i) => (
              <div key={i} className="glass-panel p-10 rounded-[3rem] group relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-primary/30 to-transparent"></div>
                <div className="text-[10px] font-black text-primary uppercase tracking-[0.4em] mb-4 opacity-60 group-hover:opacity-100 transition-opacity">{stat.label}</div>
                <div className="text-5xl font-black tracking-tighter text-white mb-4 group-hover:scale-105 transition-transform duration-700">{stat.value}</div>
                <div className="text-[9px] font-black uppercase tracking-[0.5em] text-white/10 group-hover:text-primary transition-colors">{stat.sub}</div>
              </div>
            ))}
          </div>

          {/* APPLICATIONS TAB */}
          {activeTab === 'apps' && (
            <div className="glass-panel rounded-[3rem] overflow-hidden premium-blur">
              <div className="p-10 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                    <UserPlus size={20} />
                  </div>
                  <h2 className="text-xl font-black text-white tracking-tighter uppercase tracking-[0.2em]">Join Requests</h2>
                </div>
                <div className="relative group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-primary transition-colors" size={16} />
                  <input
                    type="text"
                    placeholder="SEARCH_APPLICANT..."
                    className="bg-white/5 border border-white/10 rounded-xl pl-12 pr-6 py-3 text-[10px] font-black uppercase tracking-widest text-white outline-none focus:border-primary/30 focus:bg-white/[0.08] transition-all w-64 lg:w-80"
                    value={appSearchQuery}
                    onChange={(e) => setAppSearchQuery(e.target.value)}
                  />
                </div>
              </div>
              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead>
                    <tr className="bg-white/[0.02]">
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.3em] text-white/30">Applicant</th>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.3em] text-white/30">Background</th>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.3em] text-white/30">Intelligence</th>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.3em] text-white/30">Status</th>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.3em] text-white/30 text-right">Protocol</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {applications
                      .filter(app => 
                        app.name?.toLowerCase().includes(appSearchQuery.toLowerCase()) || 
                        app.college?.toLowerCase().includes(appSearchQuery.toLowerCase()) ||
                        app.id?.toLowerCase().includes(appSearchQuery.toLowerCase())
                      )
                      .map((app) => (
                      <tr key={app.id} className="hover:bg-white/[0.02] transition-colors group">
                        <td className="px-10 py-8">
                          <div className="font-black text-[13px] text-white uppercase tracking-widest mb-1 group-hover:text-primary transition-colors">{app.name}</div>
                          <div className="text-[9px] font-mono text-white/20 uppercase tracking-widest">{app.id}</div>
                        </td>
                        <td className="px-10 py-8">
                          <div className="text-[11px] font-black text-white/60 uppercase tracking-widest mb-1">{app.college}</div>
                          <div className="text-[9px] text-white/20 font-black uppercase tracking-widest">{app.branch} // P{app.year}</div>
                        </td>
                        <td className="px-10 py-8">
                          <div className="text-[11px] text-primary font-black uppercase tracking-widest mb-1">{app.experience}</div>
                          <div className="text-[9px] text-white/20 font-black uppercase tracking-widest line-clamp-1 max-w-[200px]">{app.interests?.join(' / ')}</div>
                        </td>
                        <td className="px-10 py-8">
                          <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${app.status === 'accepted' ? 'bg-primary/10 border-primary text-primary shadow-[0_0_15px_rgba(195,100,50,0.3)]' : 'bg-white/5 border-white/10 text-white/40'}`}>
                            {app.status}
                          </span>
                        </td>
                        <td className="px-10 py-8 text-right">
                          <div className="flex items-center justify-end gap-4">
                            <button className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 border border-white/10 text-white/40 hover:text-white hover:bg-white/10 transition-all" onClick={() => { setSelectedApp(app); setIsModalOpen(true); }}>
                              <Eye size={16} />
                            </button>
                            {app.status === 'pending' && (
                              <button
                                onClick={() => handleAcceptApplication(app)}
                                disabled={isLoading}
                                className="px-6 py-2.5 bg-primary text-background rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-all shadow-[0_0_20px_rgba(195,100,50,0.3)] disabled:opacity-50"
                              >
                                {isLoading ? 'SYNC...' : 'Authorize'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* MEMBERS TAB */}
          {activeTab === 'members' && (
            <div className="glass-panel rounded-[3rem] overflow-hidden premium-blur">
              <div className="p-10 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent border border-accent/20">
                    <Users size={20} />
                  </div>
                  <h2 className="text-xl font-black text-white tracking-tighter uppercase tracking-[0.2em]">Syndicate Directory</h2>
                </div>
                <div className="relative group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-accent transition-colors" size={16} />
                  <input
                    type="text"
                    placeholder="SEARCH_MEMBER..."
                    className="bg-white/5 border border-white/10 rounded-xl pl-12 pr-6 py-3 text-[10px] font-black uppercase tracking-widest text-white outline-none focus:border-accent/30 focus:bg-white/[0.08] transition-all w-64 lg:w-80"
                    value={memberSearchQuery}
                    onChange={(e) => setMemberSearchQuery(e.target.value)}
                  />
                </div>
              </div>
              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-collapse min-w-[1000px]">
                  <thead>
                    <tr className="bg-white/[0.02]">
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.3em] text-white/30">Operative</th>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.3em] text-white/30">Designation</th>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.3em] text-white/30">Capabilities</th>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.3em] text-white/30 text-right">Security Protocol</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {members
                      .filter(m => 
                        m.name?.toLowerCase().includes(memberSearchQuery.toLowerCase()) || 
                        m.member_id?.toLowerCase().includes(memberSearchQuery.toLowerCase()) ||
                        m.role?.toLowerCase().includes(memberSearchQuery.toLowerCase())
                      )
                      .map((m) => (
                      <tr key={m.id} className="hover:bg-white/[0.02] transition-colors group">
                        <td className="px-10 py-8">
                          <div className="font-mono text-primary text-[10px] font-black uppercase tracking-widest mb-1">{m.member_id}</div>
                          <div className="font-black text-[13px] text-white uppercase tracking-widest group-hover:text-primary transition-colors">{m.name}</div>
                        </td>
                        <td className="px-10 py-8">
                          <button onClick={() => handleUpdateRole(m.member_id, m.role)} className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black text-white/60 uppercase tracking-widest hover:border-primary/50 hover:text-primary transition-all">
                            {m.role}
                          </button>
                        </td>
                        <td className="px-10 py-8">
                          <div className="flex gap-4">
                            {[
                              { key: 'can_write_post', icon: <MessageSquare size={14} />, color: 'primary', label: 'Archive' },
                              { key: 'can_manage_events', icon: <Globe size={14} />, color: 'accent', label: 'Tactical' },
                              { key: 'can_take_attendance', icon: <Bell size={14} />, color: 'purple-400', label: 'Comms' }
                            ].map((cap) => (
                              <div key={cap.key} className={`flex items-center gap-2 text-[9px] font-black uppercase tracking-widest ${m[cap.key] ? `text-${cap.color}` : 'text-white/10'}`}>
                                {cap.icon}
                                {m[cap.key] ? cap.label : 'Disabled'}
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="px-10 py-8 text-right">
                          <div className="flex items-center justify-end gap-3">
                            <button
                              onClick={() => { setEditedRoster(m); setIsEditingRoster(true); setIsRosterModalOpen(true); }}
                              className="w-10 h-10 flex items-center justify-center rounded-xl bg-accent/10 border border-accent/20 text-accent hover:bg-accent hover:text-background transition-all"
                              title="Edit Public Profile"
                            >
                              <User size={16} />
                            </button>
                            <button
                              onClick={() => toggleAccess(m.member_id, 'can_write_post', m.can_write_post)}
                              className={`w-10 h-10 flex items-center justify-center rounded-xl border transition-all ${m.can_write_post ? 'bg-primary/10 border-primary text-primary shadow-[0_0_15px_rgba(195,100,50,0.3)]' : 'bg-white/5 border-white/10 text-white/20 hover:border-primary/50'}`}
                              title="Blog Access"
                            >
                              <MessageSquare size={16} />
                            </button>
                            <button
                              onClick={() => toggleAccess(m.member_id, 'can_manage_events', m.can_manage_events)}
                              className={`w-10 h-10 flex items-center justify-center rounded-xl border transition-all ${m.can_manage_events ? 'bg-accent/10 border-accent text-accent shadow-[0_0_15px_rgba(0,180,255,0.3)]' : 'bg-white/5 border-white/10 text-white/20 hover:border-accent/50'}`}
                              title="Event Access"
                            >
                              <Globe size={16} />
                            </button>
                            <button
                              onClick={() => toggleAccess(m.member_id, 'can_take_attendance', m.can_take_attendance)}
                              className={`w-10 h-10 flex items-center justify-center rounded-xl border transition-all ${m.can_take_attendance ? 'bg-purple-400/10 border-purple-400 text-purple-400 shadow-[0_0_15px_rgba(192,132,252,0.3)]' : 'bg-white/5 border-white/10 text-white/20 hover:border-purple-400/50'}`}
                              title="Attendance Access"
                            >
                              <Bell size={16} />
                            </button>
                            <button
                              onClick={() => handleResetPassword(m.member_id)}
                              className="px-4 py-2 border border-destructive/20 rounded-xl text-[9px] font-black uppercase tracking-widest text-destructive hover:bg-destructive hover:text-white transition-all"
                            >
                              Reset
                            </button>
                            <button
                              onClick={() => handleDeleteMember(m.member_id)}
                              className="w-10 h-10 flex items-center justify-center border border-destructive/20 rounded-xl text-destructive hover:bg-destructive hover:text-white transition-all"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* HACKATHON TAB */}
          {activeTab === 'hackathon' && (
            <div className="glass-panel rounded-[3rem] overflow-hidden premium-blur">
              <div className="p-10 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                    <Trophy size={20} />
                  </div>
                  <h2 className="text-xl font-black text-white tracking-tighter uppercase tracking-[0.2em]">Tactical Units</h2>
                </div>
                <div className="flex items-center gap-6">
                  <div className="relative group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-primary transition-colors" size={16} />
                    <input
                      type="text"
                      placeholder="SEARCH_TEAM_ID_OR_NAME..."
                      className="bg-white/5 border border-white/10 rounded-xl pl-12 pr-6 py-3 text-[10px] font-black uppercase tracking-widest text-white outline-none focus:border-primary/30 focus:bg-white/[0.08] transition-all w-64 lg:w-80"
                      value={hackathonSearchQuery}
                      onChange={(e) => setHackathonSearchQuery(e.target.value)}
                    />
                  </div>
                  <button
                    onClick={exportHackathonData}
                    className="px-8 py-3 bg-white/5 border border-white/10 text-white/60 text-[10px] font-black rounded-xl hover:bg-white/10 hover:text-white transition-all flex items-center gap-3 uppercase tracking-widest"
                  >
                    <Download size={16} /> Export Manifest
                  </button>
                  <button
                    onClick={broadcastToHackathon}
                    className="px-8 py-3 bg-primary text-background text-[10px] font-black rounded-xl hover:scale-105 transition-all flex items-center gap-3 uppercase tracking-widest shadow-[0_0_20px_rgba(195,100,50,0.3)]"
                  >
                    <Bell size={16} /> Broadcast Protocol
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-collapse min-w-[1000px]">
                  <thead>
                    <tr className="bg-white/[0.02]">
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.3em] text-white/30">Team Identity</th>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.3em] text-white/30">Leader Operative</th>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.3em] text-white/30">Operational Status</th>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.3em] text-white/30">Metrics</th>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.3em] text-white/30 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {hackathonTeams
                      .filter(t => 
                        t.team_name.toLowerCase().includes(hackathonSearchQuery.toLowerCase()) || 
                        t.registration_id.toLowerCase().includes(hackathonSearchQuery.toLowerCase())
                      )
                      .map((t) => {
                      const present = [t.l_present, t.m2_present, t.m3_present, t.m4_present].filter(Boolean).length;
                      const total = t.team_size;
                      const isAllPresent = present === total;
                      return (
                        <tr key={t.id} className="hover:bg-white/[0.02] transition-colors group">
                          <td className="px-10 py-8">
                            <div className="font-mono text-primary text-[10px] font-black uppercase tracking-widest mb-1">{t.registration_id}</div>
                            <div className="font-black text-[13px] text-white uppercase tracking-wide flex items-center gap-3 group-hover:text-primary transition-colors">
                              {t.team_name}
                              {t.project_link && (
                                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgba(34,197,94,1)]" title="Project Submitted" />
                              )}
                            </div>
                          </td>
                          <td className="px-10 py-8">
                            <div className="text-[11px] font-black text-white/60 uppercase tracking-wide mb-1">{t.l_name}</div>
                            <div className="text-[10px] font-black text-primary uppercase tracking-widest mb-1">{t.l_phone}</div>
                            <div className="text-[9px] text-white/20 font-black uppercase tracking-widest">{t.team_size} Unit(s)</div>
                          </td>
                          <td className="px-10 py-8">
                            <div className="flex flex-col gap-3">
                              <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border self-start ${t.status === 'confirmed' || t.status === 'verified' ? 'bg-primary/10 border-primary text-primary' : 'bg-white/5 border-white/10 text-white/40'}`}>
                                {t.status}
                              </span>
                              <div className="flex items-center gap-3">
                                <div className={`text-[9px] font-black uppercase tracking-widest ${isAllPresent ? 'text-green-500' : present > 0 ? 'text-yellow-500' : 'text-white/20'}`}>
                                  {present}/{total} Presence
                                </div>
                                <div className="flex gap-1.5">
                                  {[t.l_present, t.m2_present, t.m3_present, t.m4_present].slice(0, t.team_size).map((p, idx) => (
                                    <div key={idx} className={`w-1.5 h-1.5 rounded-full ${p ? 'bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.5)]' : 'bg-white/5'}`} />
                                  ))}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-10 py-8">
                            <div className="flex flex-col gap-2">
                              <div className="text-[10px] font-black text-white/20 uppercase tracking-widest">Tactical Score: <span className="text-primary">{t.score || '0'}</span></div>
                              <div className="text-[10px] font-black text-white/20 uppercase tracking-widest">Global Rank: <span className="text-accent">{t.rank_number || 'N/A'}</span></div>
                            </div>
                          </td>
                          <td className="px-10 py-8 text-right">
                            <div className="flex items-center justify-end gap-3">
                              <button
                                onClick={async () => {
                                  const currentStatus = (t.status || 'pending').toLowerCase();
                                  const statuses = ['pending', 'verified', 'confirmed'];
                                  let currentIndex = statuses.indexOf(currentStatus);
                                  if (currentIndex === -1) currentIndex = 0;
                                  const nextStatus = statuses[(currentIndex + 1) % statuses.length];
                                  const { error } = await supabase.from('hackathon_registrations').update({ status: nextStatus }).eq('id', t.id);
                                  if (error) alert('Update failed: ' + error.message); else fetchData('hackathon');
                                }}
                                className={`w-10 h-10 flex items-center justify-center rounded-xl border transition-all ${t.status === 'confirmed' ? 'bg-primary/10 border-primary text-primary' : t.status === 'verified' ? 'bg-accent/10 border-accent text-accent' : 'bg-white/5 border-white/10 text-white/20'}`}
                                title="Cycle Status"
                              >
                                <CheckCircle size={16} />
                              </button>
                              <button
                                onClick={async () => {
                                  const newScore = prompt('Update Score:', (t.score || 0).toString());
                                  if (newScore !== null) {
                                    const parsed = parseInt(newScore);
                                    if (!isNaN(parsed)) {
                                      setHackathonTeams(prev => prev.map(team => team.id === t.id ? { ...team, score: parsed } : team));
                                      const { error } = await supabase.from('hackathon_registrations').update({ score: parsed }).eq('id', t.id);
                                      if (error) {
                                        alert('Error: ' + error.message);
                                      }
                                      fetchData('hackathon');
                                    } else {
                                      alert('Invalid score');
                                    }
                                  }
                                }}
                                className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 border border-white/10 text-white/20 hover:text-primary hover:border-primary transition-all"
                                title="Update Score"
                              >
                                <Zap size={16} />
                              </button>
                              <button
                                onClick={async () => {
                                  const newRank = prompt('Update Rank:', (t.rank_number || 0).toString());
                                  if (newRank !== null) {
                                    const parsed = parseInt(newRank);
                                    if (!isNaN(parsed)) {
                                      setHackathonTeams(prev => prev.map(team => team.id === t.id ? { ...team, rank_number: parsed } : team));
                                      const { error } = await supabase.from('hackathon_registrations').update({ rank_number: parsed }).eq('id', t.id);
                                      if (error) {
                                        alert('Error: ' + error.message);
                                      }
                                      fetchData('hackathon');
                                    } else {
                                      alert('Invalid rank');
                                    }
                                  }
                                }}
                                className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 border border-white/10 text-white/20 hover:text-accent hover:border-accent transition-all"
                                title="Update Rank"
                              >
                                <Trophy size={16} />
                              </button>
                              <button
                                onClick={() => { setSelectedTeam(t); setIsTeamModalOpen(true); }}
                                className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 border border-white/10 text-white/20 hover:text-white transition-all"
                                title="View Details"
                              >
                                <Eye size={16} />
                              </button>
                              <button
                                onClick={() => handleDeleteTeam(t.id, t.team_name)}
                                className="w-10 h-10 flex items-center justify-center border border-destructive/20 rounded-xl text-destructive hover:bg-destructive hover:text-white transition-all"
                                title="Terminate Unit"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* EVENTS TAB */}
          {activeTab === 'events' && (
            <div className="glass-panel rounded-[3rem] overflow-hidden premium-blur">
              <div className="p-10 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent border border-accent/20">
                    <Globe size={20} />
                  </div>
                  <h2 className="text-xl font-black text-white tracking-tighter uppercase tracking-[0.2em]">Global Operations</h2>
                </div>
                <button
                  onClick={() => navigate('/manage-events')}
                  className="px-8 py-3 bg-accent text-background text-[10px] font-black rounded-xl hover:scale-105 transition-all flex items-center gap-3 uppercase tracking-widest shadow-[0_0_20px_rgba(0,180,255,0.3)]"
                >
                  <Calendar size={16} /> Deploy Operation
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 p-10">
                {events.map((ev) => (
                  <div key={ev.id} className="glass-card p-8 rounded-[2.5rem] group hover:border-primary/50 transition-all duration-500">
                    <div className="flex items-center justify-between mb-6">
                      <span className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-[9px] font-black text-white/40 uppercase tracking-widest">
                        {ev.category || 'OPERATION'}
                      </span>
                      <div className="flex gap-2">
                        <button className="text-white/20 hover:text-primary transition-colors"><Settings size={16} /></button>
                        <button className="text-white/20 hover:text-destructive transition-colors"><Trash2 size={16} /></button>
                      </div>
                    </div>
                    <h3 className="text-2xl font-black text-white uppercase tracking-tighter mb-4 group-hover:text-primary transition-colors leading-tight">{ev.title}</h3>
                    <p className="text-[11px] text-white/40 font-black uppercase tracking-widest leading-relaxed mb-8 line-clamp-2">{ev.description}</p>
                    <div className="flex flex-col gap-4 pt-6 border-t border-white/5">
                      <div className="flex items-center gap-3 text-[10px] font-black text-white/20 uppercase tracking-widest">
                        <Calendar size={14} className="text-primary" /> {ev.event_date || ev.date}
                      </div>
                      <div className="flex items-center gap-3 text-[10px] font-black text-white/20 uppercase tracking-widest">
                        <MapPin size={14} className="text-accent" /> {ev.event_location || ev.location}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}


          {/* POSTS TAB */}
          {activeTab === 'posts' && (
            <div className="glass-panel rounded-[3rem] overflow-hidden premium-blur">
              <div className="p-10 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                    <FileText size={20} />
                  </div>
                  <h2 className="text-xl font-black text-white tracking-tighter uppercase tracking-[0.2em]">Protocol Archives</h2>
                </div>
                <Link to="/write-blog" className="px-8 py-3 bg-primary text-background text-[10px] font-black rounded-xl hover:scale-105 transition-all flex items-center gap-3 uppercase tracking-widest shadow-[0_0_20px_rgba(195,100,50,0.3)]">
                  <Plus size={16} /> New Entry
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 p-10">
                {posts.map((post) => (
                  <div key={post.id} className="glass-card p-8 rounded-[2.5rem] group hover:border-primary/50 transition-all duration-500 flex flex-col h-full">
                    <div className="flex items-center justify-between mb-6">
                      <div className="text-4xl group-hover:scale-110 transition-transform">{post.cover_emoji || '📝'}</div>
                      <div className="flex gap-2">
                        <button onClick={() => importPostToGallery(post)} className="text-white/20 hover:text-accent transition-colors" title="Import to Gallery"><ImageIcon size={16} /></button>
                        <button onClick={() => handleDeletePost(post.id)} className="text-white/20 hover:text-destructive transition-colors"><Trash2 size={16} /></button>
                      </div>
                    </div>
                    <h3 className="text-xl font-black text-white uppercase tracking-tighter mb-4 group-hover:text-primary transition-colors leading-tight line-clamp-2">{post.title}</h3>
                    <p className="text-[10px] text-white/40 font-black uppercase tracking-widest leading-relaxed mb-8 line-clamp-3 flex-1">{post.summary}</p>
                    <div className="flex items-center justify-between pt-6 border-t border-white/5">
                      <div className="text-[9px] font-black text-white/20 uppercase tracking-widest">{new Date(post.created_at).toLocaleDateString()}</div>
                      <Link to="/write-blog" className="text-[9px] font-black text-primary uppercase tracking-widest hover:text-white transition-colors">Edit Source</Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* GALLERY TAB */}
          {activeTab === 'gallery' && (
            <div className="glass-panel rounded-[3rem] overflow-hidden premium-blur">
              <div className="p-10 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                    <ImageIcon size={20} />
                  </div>
                  <h2 className="text-xl font-black text-white tracking-tighter uppercase tracking-[0.2em]">Visual Repository</h2>
                </div>
                <button
                  onClick={() => {
                    setEditedGalleryItem({
                      title: '',
                      description: '',
                      event_date: new Date().toISOString().split('T')[0],
                      category: 'Hackathon',
                      image_url: ''
                    });
                    setIsEditingGallery(false);
                    setIsGalleryModalOpen(true);
                  }}
                  className="px-8 py-3 bg-primary text-background text-[10px] font-black rounded-xl hover:scale-105 transition-all flex items-center gap-3 uppercase tracking-widest shadow-[0_0_20px_rgba(195,100,50,0.3)]"
                >
                  <Plus size={16} /> New Asset
                </button>
              </div>
              
              {galleryItems.length === 0 ? (
                <div className="py-32 text-center max-w-2xl mx-auto">
                  <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-8 text-primary border border-primary/20">
                    <ShieldAlert size={40} />
                  </div>
                  <h3 className="text-2xl font-black text-white mb-4 uppercase tracking-tighter">Database Synchronization Required</h3>
                  <p className="text-[11px] font-black uppercase tracking-widest text-white/40 leading-relaxed mb-10">
                    The visual archive subsystem requires a dedicated 'gallery' table in the Supabase schema to persist operational assets. 
                  </p>
                  <div className="p-8 bg-black/40 border border-white/5 rounded-3xl text-left font-mono text-[10px] space-y-4 mb-10">
                    <p className="text-primary tracking-widest uppercase mb-2">// Execute in Supabase SQL Editor:</p>
                    <pre className="text-white/60 whitespace-pre-wrap">
{`create table gallery (
  id uuid default uuid_generate_v4() primary key,
  title text not null,
  image_url text not null,
  event_date date not null,
  description text,
  category text not null,
  created_at timestamp with time zone default now()
);

alter table gallery enable row level security;
create policy "Public Read" on gallery for select using (true);
create policy "Admin All" on gallery for all using (true);`}
                    </pre>
                  </div>
                  <button 
                    onClick={() => fetchData('gallery')}
                    className="px-10 py-4 bg-white text-background rounded-2xl font-black text-[11px] uppercase tracking-[0.3em] hover:bg-primary hover:text-white transition-all shadow-2xl"
                  >
                    Refresh Connection
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 p-10">
                  {galleryItems.map((item) => (
                    <div key={item.id} className="glass-card rounded-[2.5rem] overflow-hidden group hover:border-primary/50 transition-all duration-500 flex flex-col h-full">
                      <div className="aspect-square relative overflow-hidden">
                        <img src={item.image_url} alt={item.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" />
                        <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        <div className="absolute bottom-4 left-4 flex gap-2 translate-y-10 group-hover:translate-y-0 transition-transform">
                          <button 
                            onClick={() => { setEditedGalleryItem(item); setIsEditingGallery(true); setIsGalleryModalOpen(true); }}
                            className="w-10 h-10 rounded-xl bg-white text-background flex items-center justify-center hover:bg-primary hover:text-white transition-all shadow-xl"
                          >
                            <Settings size={16} />
                          </button>
                          <button 
                            onClick={() => handleDeleteGalleryItem(item.id)}
                            className="w-10 h-10 rounded-xl bg-destructive text-white flex items-center justify-center hover:scale-110 transition-all shadow-xl"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                      <div className="p-8 flex flex-col flex-1">
                        <div className="flex items-center gap-3 mb-4">
                          <span className="px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-[8px] font-black text-primary uppercase tracking-widest">{item.category}</span>
                          <span className="text-[8px] font-black text-white/20 uppercase tracking-widest">{new Date(item.event_date).toLocaleDateString()}</span>
                        </div>
                        <h3 className="text-lg font-black text-white uppercase tracking-tighter mb-4 line-clamp-1">{item.title}</h3>
                        <p className="text-[9px] text-white/40 font-black uppercase tracking-widest leading-relaxed line-clamp-2">{item.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {activeTab === 'messages' && (
            <div className="flex glass-panel rounded-[3rem] overflow-hidden premium-blur h-[75vh]">
              {/* Sidebar */}
              <div className={`${isMobileView && adminChatActive ? 'hidden' : 'flex'} w-full md:w-96 border-r border-white/5 bg-white/[0.02] flex-col shrink-0`}>
                <div className="p-8 border-b border-white/5 space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-black text-white uppercase tracking-tighter">Intelligence</h3>
                    <div className="px-3 py-1 bg-primary/10 border border-primary/20 text-primary text-[9px] font-black uppercase tracking-widest rounded-lg">Tactical Link</div>
                  </div>
                  <div className="relative group">
                    <Search size={16} className="absolute left-5 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-primary transition-colors" />
                    <input
                      type="text"
                      value={adminSearchQuery}
                      onChange={(e) => setAdminSearchQuery(e.target.value)}
                      placeholder="SCAN OPERATIVES…"
                      className="w-full bg-white/5 border border-white/10 rounded-xl pl-12 pr-6 py-4 text-[10px] font-black uppercase tracking-widest outline-none focus:border-primary/50 transition-all text-white placeholder:text-white/10"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto no-scrollbar overscroll-contain p-4 space-y-2">
                  {Array.from(new Set(messages.map(m => m.sender_id === 'admin' ? m.receiver_id : m.sender_id)))
                    .filter(id => id !== 'admin')
                    .filter(id => {
                      const name = members.find(m => m.member_id === id)?.name || id;
                      return name.toLowerCase().includes(adminSearchQuery.toLowerCase()) || id.toLowerCase().includes(adminSearchQuery.toLowerCase());
                    })
                    .map((id) => {
                      const name = members.find(m => m.member_id === id)?.name || id;
                      const unreadCount = messages.filter(m => m.sender_id === id && !m.is_read).length;
                      return (
                        <button
                          key={id}
                          onClick={() => { setAdminChatTarget(id); setAdminChatActive(id); }}
                          className={`w-full p-6 rounded-2xl flex items-center gap-4 transition-all ${adminChatActive === id ? 'bg-primary text-background shadow-lg shadow-primary/20' : 'bg-white/5 border border-white/10 text-white/40 hover:bg-white/[0.08] hover:text-white'}`}
                        >
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black uppercase tracking-widest ${adminChatActive === id ? 'bg-background/20' : 'bg-primary/10 text-primary'}`}>
                            {name.charAt(0)}
                          </div>
                          <div className="flex-1 text-left overflow-hidden">
                            <div className="font-black text-[12px] uppercase tracking-widest truncate">{name}</div>
                            <div className="text-[9px] font-black opacity-40 uppercase tracking-widest truncate mt-1">{id}</div>
                          </div>
                          {unreadCount > 0 && (
                            <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center text-background text-[9px] font-black shadow-[0_0_10px_rgba(195,100,50,0.5)]">
                              {unreadCount}
                            </div>
                          )}
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Chat View */}
              <div className={`${isMobileView && !adminChatActive ? 'hidden' : 'flex'} flex-1 flex-col bg-background/20 backdrop-blur-3xl`}>
                {adminChatActive ? (
                  <>
                    <div className="p-8 border-b border-white/5 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        {isMobileView && (
                          <button onClick={() => setAdminChatActive(null)} className="p-3 bg-white/5 rounded-xl text-white/40"><ChevronLeft size={20} /></button>
                        )}
                        <div>
                          <h3 className="text-xl font-black text-white uppercase tracking-tighter">{members.find(m => m.member_id === adminChatActive)?.name || adminChatActive}</h3>
                          <p className="text-[9px] font-black text-white/20 uppercase tracking-[0.3em] mt-1">Encrypted Intelligence Link Active</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button onClick={() => setShowProfile(!showProfile)} className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all ${showProfile ? 'bg-primary text-background' : 'bg-white/5 text-white/40 hover:text-white'}`}>
                          <Info size={18} />
                        </button>
                      </div>
                    </div>
                    <div className="flex-1 overflow-y-auto no-scrollbar p-10 space-y-6 flex flex-col-reverse">
                      {messages
                        .filter(m => (m.sender_id === adminChatActive && m.receiver_id === 'admin') || (m.sender_id === 'admin' && m.receiver_id === adminChatActive))
                        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                        .map((m) => {
                          const isOwn = m.sender_id === 'admin';
                          return (
                            <div key={m.id} className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
                              <div className={`max-w-[70%] p-6 rounded-[2rem] text-[11px] font-black uppercase tracking-widest leading-relaxed ${isOwn ? 'bg-primary text-background rounded-tr-none shadow-xl shadow-primary/10' : 'bg-white/5 border border-white/10 text-white rounded-tl-none'}`}>
                                {messageCrypto.decrypt(m.content)}
                              </div>
                              <div className="flex items-center gap-2 mt-2 px-2">
                                <span className="text-[8px] font-black text-white/20 uppercase tracking-widest">{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                {isOwn && (m.is_read ? <CheckCheck size={10} className="text-primary" /> : <Check size={10} className="text-white/20" />)}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                    <form onSubmit={sendAdminReply} className="p-8 border-t border-white/5">
                      <div className="flex gap-4">
                        <input
                          type="text"
                          value={adminReply}
                          onChange={(e) => setAdminReply(e.target.value)}
                          placeholder="TRANSMIT INTELLIGENCE…"
                          className="flex-1 bg-white/5 border border-white/10 rounded-[1.5rem] px-8 py-5 text-[11px] font-black uppercase tracking-widest outline-none focus:border-primary/50 transition-all text-white placeholder:text-white/10"
                        />
                        <button type="submit" disabled={isAdminSending || !adminReply.trim()} className="w-16 h-16 bg-primary text-background rounded-[1.5rem] flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-lg shadow-primary/20 disabled:opacity-50">
                          {isAdminSending ? <Loader2 size={24} className="animate-spin" /> : <Send size={24} />}
                        </button>
                      </div>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-10 text-center opacity-20">
                    <MessageSquare size={80} className="mb-8" />
                    <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Intelligence Hub</h3>
                    <p className="text-[10px] font-black text-white uppercase tracking-[0.4em] mt-4">Select an operative to initialize encryption</p>
                  </div>
                )}
              </div>

              {/* Profile Sidebar */}
              <AnimatePresence>
                {showProfile && adminChatActive && (
                  <motion.div
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: 320, opacity: 1 }}
                    exit={{ width: 0, opacity: 0 }}
                    className="hidden xl:flex border-l border-white/5 bg-white/[0.01] flex-col shrink-0 overflow-hidden"
                  >
                    <div className="p-10 flex flex-col items-center text-center">
                      <div className="w-32 h-32 rounded-[2.5rem] bg-primary/10 flex items-center justify-center text-4xl font-black text-primary border-2 border-primary/20 shadow-2xl relative mb-8 uppercase">
                        {(members.find(m => m.member_id === adminChatActive)?.name || adminChatActive).charAt(0)}
                        <div className="absolute bottom-2 right-2 w-6 h-6 bg-green-500 border-4 border-background rounded-full" />
                      </div>
                      <h3 className="text-xl font-black text-white uppercase tracking-tighter">{members.find(m => m.member_id === adminChatActive)?.name || 'Unknown'}</h3>
                      <p className="text-[10px] font-black text-primary uppercase tracking-[0.3em] mt-2">{members.find(m => m.member_id === adminChatActive)?.role || 'Operative'}</p>

                      <div className="w-full mt-12 space-y-4">
                        <div className="p-6 rounded-2xl bg-white/5 border border-white/10 text-left">
                          <p className="text-[9px] font-black text-white/20 uppercase tracking-widest mb-2">ID_FINGERPRINT</p>
                          <p className="text-[10px] font-mono text-white/60 truncate">{adminChatActive}</p>
                        </div>
                        <div className="p-6 rounded-2xl bg-white/5 border border-white/10 text-left">
                          <p className="text-[9px] font-black text-white/20 uppercase tracking-widest mb-2">SECURITY_CLEARANCE</p>
                          <div className="flex items-center gap-2 text-primary">
                            <Shield size={14} />
                            <span className="text-[10px] font-black uppercase tracking-widest">Active Operative</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
          {/* SETTINGS TAB */}
          {activeTab === 'settings' && (
            <div className="glass-panel rounded-[3rem] overflow-hidden premium-blur p-10 lg:p-20">
              <div className="max-w-4xl mx-auto">
                <div className="flex items-center gap-6 mb-16">
                  <div className="w-16 h-16 bg-primary/10 rounded-[1.5rem] flex items-center justify-center text-primary border border-primary/20 shadow-xl shadow-primary/10">
                    <Settings size={32} />
                  </div>
                  <div>
                    <h2 className="text-3xl font-black text-white tracking-tighter uppercase">Core Config</h2>
                    <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.4em] mt-2">Administrative parameters & environmental variables</p>
                  </div>
                </div>

                <form onSubmit={handleUpdateSettings} className="space-y-16">
                  <div className="grid md:grid-cols-2 gap-16">
                    {/* Section 1 */}
                    <div className="space-y-10">
                      <div className="flex items-center gap-4 border-b border-white/5 pb-4">
                        <span className="text-primary font-black font-mono text-sm">01</span>
                        <h3 className="text-[11px] font-black text-white uppercase tracking-[0.3em]">Temporal Identity</h3>
                      </div>
                      <div className="space-y-8">
                        <div className="space-y-3">
                          <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Codename</label>
                          <input
                            type="text"
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[11px] font-black uppercase tracking-widest text-white outline-none focus:border-primary/50 transition-all"
                            value={hackathonSettings.event_name}
                            onChange={e => setHackathonSettings({ ...hackathonSettings, event_name: e.target.value })}
                            required
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Deployment Window</label>
                          <input
                            type="text"
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[11px] font-black uppercase tracking-widest text-white outline-none focus:border-primary/50 transition-all"
                            value={hackathonSettings.event_date}
                            onChange={e => setHackathonSettings({ ...hackathonSettings, event_date: e.target.value })}
                            required
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Tactical HQ</label>
                          <input
                            type="text"
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[11px] font-black uppercase tracking-widest text-white outline-none focus:border-primary/50 transition-all"
                            value={hackathonSettings.event_location}
                            onChange={e => setHackathonSettings({ ...hackathonSettings, event_location: e.target.value })}
                            required
                          />
                        </div>
                      </div>
                    </div>

                    {/* Section 2 */}
                    <div className="space-y-10">
                      <div className="flex items-center gap-4 border-b border-white/5 pb-4">
                        <span className="text-accent font-black font-mono text-sm">02</span>
                        <h3 className="text-[11px] font-black text-white uppercase tracking-[0.3em]">Operational Rules</h3>
                      </div>
                      <div className="space-y-8">
                        <div className="grid grid-cols-2 gap-6">
                          <div className="space-y-3">
                            <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Min Units</label>
                            <input
                              type="number"
                              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[11px] font-black uppercase tracking-widest text-white outline-none focus:border-primary/50 transition-all"
                              value={hackathonSettings.min_team_size}
                              onChange={e => setHackathonSettings({ ...hackathonSettings, min_team_size: parseInt(e.target.value) })}
                              required
                            />
                          </div>
                          <div className="space-y-3">
                            <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Max Units</label>
                            <input
                              type="number"
                              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[11px] font-black uppercase tracking-widest text-white outline-none focus:border-primary/50 transition-all"
                              value={hackathonSettings.max_team_size}
                              onChange={e => setHackathonSettings({ ...hackathonSettings, max_team_size: parseInt(e.target.value) })}
                              required
                            />
                          </div>
                        </div>
                        <div className="space-y-3">
                          <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Registration Asset</label>
                          <input
                            type="text"
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[11px] font-black uppercase tracking-widest text-primary outline-none focus:border-primary/50 transition-all"
                            value={hackathonSettings.registration_fee}
                            onChange={e => setHackathonSettings({ ...hackathonSettings, registration_fee: e.target.value })}
                            required
                          />
                        </div>
                        <div className="flex items-center justify-between p-6 bg-white/[0.02] rounded-2xl border border-white/5">
                          <div className="flex items-center gap-3">
                            <div className={`w-2 h-2 rounded-full ${hackathonSettings.registration_open ? 'bg-primary shadow-[0_0_10px_rgba(195,100,50,0.5)]' : 'bg-white/10'}`} />
                            <span className="text-[10px] font-black text-white uppercase tracking-widest">Intake Status</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setHackathonSettings({ ...hackathonSettings, registration_open: !hackathonSettings.registration_open })}
                            className={`px-6 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${hackathonSettings.registration_open ? 'bg-primary text-background' : 'bg-destructive/20 text-destructive border border-destructive/20'}`}
                          >
                            {hackathonSettings.registration_open ? 'ACTIVE' : 'LOCKED'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-10 border-t border-white/5 flex justify-end">
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="px-12 py-5 bg-primary text-background font-black rounded-2xl shadow-[0_20px_40px_rgba(195,100,50,0.2)] hover:scale-105 active:scale-95 transition-all flex items-center gap-4 uppercase text-[11px] tracking-[0.3em]"
                    >
                      {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Shield size={20} />}
                      Commit Parameters
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* TRANSMISSIONS (Notifications) TAB */}
          {activeTab === 'notifications' && (
            <div className="grid lg:grid-cols-2 gap-12">
              <div className="glass-panel rounded-[3rem] overflow-hidden premium-blur p-10 lg:p-12">
                <div className="flex items-center gap-4 mb-10">
                  <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary border border-primary/20">
                    <Bell size={24} />
                  </div>
                  <h3 className="text-xl font-black text-white uppercase tracking-tighter">Broadcast Protocol</h3>
                </div>
                <form onSubmit={sendNotification} className="space-y-8">
                  <div className="space-y-3">
                    <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Target Audience</label>
                    <select
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[10px] font-black uppercase tracking-widest text-white outline-none focus:border-primary/50 transition-all appearance-none"
                      value={notifTarget}
                      onChange={e => setNotifTarget(e.target.value)}
                    >
                      <option value="all" className="bg-background">BROADCAST TO ALL OPERATIVES</option>
                      {members.map(m => (
                        <option key={m.member_id} value={m.member_id} className="bg-background">{m.name} ({m.member_id})</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-3">
                    <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Intelligence Payload</label>
                    <textarea
                      rows={6}
                      placeholder="ENTER TRANSMISSION CONTENT…"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[10px] font-black uppercase tracking-widest text-white outline-none focus:border-primary/50 transition-all placeholder:text-white/10"
                      value={notifContent}
                      onChange={e => setNotifContent(e.target.value)}
                    />
                  </div>
                  <button className="w-full py-5 bg-primary text-background font-black rounded-2xl shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-4 uppercase text-[11px] tracking-[0.3em]">
                    <Send size={18} /> INITIATE BROADCAST
                  </button>
                </form>
              </div>

              <div className="glass-panel rounded-[3rem] overflow-hidden premium-blur p-10 lg:p-12">
                <div className="flex items-center gap-4 mb-10">
                  <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center text-white/40 border border-white/10">
                    <History size={24} />
                  </div>
                  <h3 className="text-xl font-black text-white uppercase tracking-tighter">Transmission Logs</h3>
                </div>
                <div className="space-y-4 max-h-[600px] overflow-y-auto no-scrollbar pr-2">
                  {notifications.map((n) => (
                    <div key={n.id} className="p-6 rounded-3xl bg-white/5 border border-white/10 relative group hover:bg-white/[0.08] transition-all">
                      <div className="flex justify-between items-start mb-4">
                        <span className="text-[9px] font-black text-primary uppercase tracking-widest">{n.target_id === 'all' ? 'GLOBAL BROADCAST' : n.target_id}</span>
                        <span className="text-[8px] text-white/20 font-black uppercase tracking-widest">{new Date(n.created_at).toLocaleString()}</span>
                      </div>
                      <p className="text-[10px] text-white/60 font-black uppercase tracking-widest leading-relaxed pr-8">{n.content}</p>
                      <button onClick={() => deleteNotif(n.id)} className="absolute top-6 right-6 text-destructive opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                  {notifications.length === 0 && (
                    <div className="py-20 text-center opacity-20">
                      <Activity size={48} className="mx-auto mb-6" />
                      <h3 className="text-sm font-black text-white uppercase tracking-[0.3em]">No Transmission Records</h3>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* EVENT MANAGER TAB */}
          {activeTab === 'events' && (
            <div className="space-y-12">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                  <h2 className="text-3xl font-black text-white tracking-tighter uppercase">Form Architect</h2>
                  <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.4em] mt-2">Manage multiple intake streams & operational nodes</p>
                </div>
                <button
                  onClick={() => {
                    setEditedEvent({
                      slug: '', title: '', description: '48 hours. No rules. Just build.',
                      event_date: 'April 19–20, 2026', event_location: 'Main Auditorium',
                      banner_url: '', qr_code_url: '', registration_fee: '₹0',
                      form_config: { team_based: true, min_size: 1, max_size: 4 }, is_active: true
                    });
                    setIsEditingEvent(false); setIsEventModalOpen(true);
                  }}
                  className="px-8 py-4 bg-primary text-background font-black rounded-2xl shadow-xl shadow-primary/20 hover:scale-105 transition-all flex items-center gap-3 text-[11px] uppercase tracking-widest"
                >
                  <Plus size={20} /> INITIALIZE NEW STREAM
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {events.map((event) => (
                  <div key={event.id} className="glass-panel rounded-[2.5rem] overflow-hidden premium-blur group hover:border-primary/50 transition-all">
                    <div className="h-40 overflow-hidden relative">
                      {event.banner_url ? (
                        <img src={event.banner_url} alt={event.title} className="w-full h-full object-cover group-hover:scale-110 transition-all duration-700" />
                      ) : (
                        <div className="w-full h-full bg-white/5 flex items-center justify-center text-white/10"><Globe size={48} /></div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
                      <div className="absolute bottom-6 left-6 right-6 flex justify-between items-end">
                        <div className={`px-4 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest border ${event.is_active ? 'bg-primary text-background border-primary' : 'bg-white/10 text-white/40 border-white/20'}`}>
                          {event.is_active ? 'ACTIVE_STREAM' : 'DRAFT_NODE'}
                        </div>
                        <div className="text-[9px] font-black text-white/40 uppercase tracking-widest bg-black/40 backdrop-blur-md px-3 py-1 rounded-lg border border-white/10">{event.slug}</div>
                      </div>
                    </div>
                    <div className="p-8">
                      <h3 className="text-xl font-black text-white uppercase tracking-tighter mb-2">{event.title}</h3>
                      <p className="text-[10px] text-white/40 font-black uppercase tracking-widest line-clamp-2 mb-8 h-10 leading-relaxed">{event.description}</p>

                      <div className="flex items-center justify-between pt-6 border-t border-white/5">
                        <div className="text-xs font-black text-primary tracking-widest">{event.registration_fee}</div>
                        <div className="flex gap-2">
                          <button onClick={() => { setEditedEvent(event); setIsEditingEvent(true); setIsEventModalOpen(true); }} className="w-10 h-10 flex items-center justify-center bg-white/5 rounded-xl text-white/40 hover:text-primary transition-all"><Settings size={16} /></button>
                          <a href={`/hackathon-register?event=${event.slug}`} target="_blank" rel="noreferrer" className="w-10 h-10 flex items-center justify-center bg-white/5 rounded-xl text-white/40 hover:text-accent transition-all"><ExternalLink size={16} /></a>
                          <button onClick={() => handleDeleteEvent(event.id)} className="w-10 h-10 flex items-center justify-center bg-white/5 rounded-xl text-white/40 hover:text-destructive transition-all"><Trash2 size={16} /></button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                {events.length === 0 && (
                  <div className="col-span-full py-32 text-center border-4 border-dashed border-white/5 rounded-[3rem] opacity-20">
                    <Activity size={80} className="mx-auto mb-8" />
                    <h3 className="text-xl font-black text-white uppercase tracking-[0.4em]">No Intake Streams Initialized</h3>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PROTOCOL ARCHIVE (Blog) TAB */}
          {activeTab === 'posts' && (
            <div className="glass-panel rounded-[3rem] overflow-hidden premium-blur">
              <div className="p-10 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                    <FileText size={20} />
                  </div>
                  <h2 className="text-xl font-black text-white tracking-tighter uppercase tracking-[0.2em]">Protocol Archive</h2>
                </div>
                <button
                  onClick={() => {
                    setEditedPost({
                      title: '', summary: '', content: '', author_name: 'COMMANDER', 
                      cover_emoji: '🚀', tags: 'TECHNOLOGY', created_at: new Date().toISOString()
                    });
                    setIsEditingPost(false); setIsPostModalOpen(true);
                  }}
                  className="px-8 py-3 bg-primary text-background text-[10px] font-black rounded-xl hover:scale-105 transition-all flex items-center gap-3 uppercase tracking-widest shadow-[0_0_20px_rgba(195,100,50,0.3)]"
                >
                  <Plus size={16} /> New Entry
                </button>
              </div>
              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-collapse min-w-[1000px]">
                  <thead>
                    <tr className="bg-white/[0.02]">
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.3em] text-white/30">Entry Identity</th>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.3em] text-white/30">Author / Tag</th>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.3em] text-white/30">Timeline</th>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.3em] text-white/30 text-right">Protocol</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {posts.map((post) => (
                      <tr key={post.id} className="hover:bg-white/[0.02] transition-colors group">
                        <td className="px-10 py-8">
                          <div className="flex items-center gap-4">
                            <div className="text-3xl">{post.cover_emoji}</div>
                            <div>
                              <div className="font-black text-[13px] text-white uppercase tracking-widest group-hover:text-primary transition-colors">{post.title}</div>
                              <div className="text-[9px] font-black text-white/20 uppercase tracking-widest mt-1 line-clamp-1 max-w-[400px]">{post.summary}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-10 py-8">
                          <div className="text-[11px] font-black text-white/60 uppercase tracking-widest mb-1">{post.author_name}</div>
                          <div className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-[8px] font-black text-primary uppercase tracking-widest inline-block">{post.tags}</div>
                        </td>
                        <td className="px-10 py-8">
                          <div className="text-[10px] font-black text-white/30 uppercase tracking-widest">{new Date(post.created_at).toLocaleDateString()}</div>
                        </td>
                        <td className="px-10 py-8 text-right">
                          <div className="flex items-center justify-end gap-3">
                            <button onClick={() => { setEditedPost(post); setIsEditingPost(true); setIsPostModalOpen(true); }} className="w-10 h-10 flex items-center justify-center bg-white/5 rounded-xl text-white/40 hover:text-primary transition-all"><Settings size={16} /></button>
                            <button onClick={() => handleDeletePost(post.id)} className="w-10 h-10 flex items-center justify-center bg-white/5 rounded-xl text-white/40 hover:text-destructive transition-all"><Trash2 size={16} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {posts.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-32 text-center opacity-20">
                          <FileText size={64} className="mx-auto mb-6" />
                          <p className="text-[10px] font-black uppercase tracking-[0.4em]">No Archive Data Synchronized</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* APPLICANT DETAIL MODAL */}
          <AnimatePresence>
            {isModalOpen && selectedApp && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-background/90 backdrop-blur-2xl">
                <motion.div
                  initial={{ scale: 0.9, opacity: 0, y: 20 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.9, opacity: 0, y: 20 }}
                  className="glass-panel rounded-[3rem] premium-blur p-10 lg:p-16 max-w-4xl w-full shadow-[0_40px_80px_rgba(0,0,0,0.5)] max-h-[90vh] overflow-y-auto no-scrollbar border-primary/20"
                >
                  <div className="flex flex-col md:flex-row justify-between items-start gap-8 mb-16">
                    <div className="flex items-center gap-8">
                      <div className="w-24 h-24 rounded-[2rem] bg-primary/10 flex items-center justify-center text-4xl font-black text-primary border-2 border-primary/20 shadow-2xl uppercase">
                        {selectedApp.name.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-3xl font-black text-white uppercase tracking-tighter">{selectedApp.name}</h3>
                        <p className="text-[10px] font-black text-primary uppercase tracking-[0.4em] mt-2">OPERATIVE_CANDIDATE</p>
                      </div>
                    </div>
                    <div className="px-6 py-2 rounded-xl bg-primary/10 border border-primary/30 text-primary text-[10px] font-black uppercase tracking-[0.2em] shadow-lg shadow-primary/10">
                      {selectedApp.status}
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-16 mb-16">
                    <div className="space-y-12">
                      <div className="space-y-6">
                        <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-white border-b border-white/5 pb-4">Identification</h4>
                        <div className="space-y-4">
                          <div className="flex justify-between items-center py-2 border-b border-white/5">
                            <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">Email</span>
                            <span className="text-[11px] font-black text-white uppercase truncate ml-4">{selectedApp.email}</span>
                          </div>
                          <div className="flex justify-between items-center py-2 border-b border-white/5">
                            <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">Phone</span>
                            <span className="text-[11px] font-black text-white uppercase">{selectedApp.phone || 'UNKNOWN'}</span>
                          </div>
                          <div className="flex justify-between items-center py-2 border-b border-white/5">
                            <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">Birth Timeline</span>
                            <span className="text-[11px] font-black text-white uppercase">{selectedApp.dob || 'UNKNOWN'}</span>
                          </div>
                          <div className="flex justify-between items-center py-2 border-b border-white/5">
                            <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">Source Protocol</span>
                            <span className="text-[11px] font-black text-primary uppercase">{selectedApp.referral_source || 'DIRECT'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-6">
                        <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-white border-b border-white/5 pb-4">Technical Arsenal</h4>
                        <div className="flex flex-wrap gap-2">
                          {selectedApp.skills?.map((skill: string, i: number) => (
                            <span key={i} className="px-3 py-1 bg-white/5 border border-white/10 text-white/40 text-[8px] font-black rounded-lg uppercase tracking-widest">
                              {skill}
                            </span>
                          ))}
                          {(!selectedApp.skills || selectedApp.skills.length === 0) && <span className="text-[9px] font-black text-white/10 uppercase tracking-widest">No Technical Data Synchronized</span>}
                        </div>
                      </div>

                      <div className="space-y-6">
                        <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-white border-b border-white/5 pb-4">Academic Node</h4>
                        <div className="p-6 rounded-3xl bg-white/5 border border-white/10">
                          <div className="text-[11px] font-black text-white uppercase tracking-tighter">{selectedApp.college}</div>
                          <div className="text-[9px] font-black text-primary uppercase tracking-widest mt-2">{selectedApp.branch} · Year {selectedApp.year}</div>
                        </div>
                      </div>

                      <div className="flex gap-4">
                        {selectedApp.github_url && <a href={selectedApp.github_url} target="_blank" className="p-4 bg-white/5 rounded-2xl text-white/40 hover:text-white transition-all"><Github size={20} /></a>}
                        {selectedApp.linkedin_url && <a href={selectedApp.linkedin_url} target="_blank" className="p-4 bg-white/5 rounded-2xl text-white/40 hover:text-white transition-all"><Linkedin size={20} /></a>}
                      </div>
                    </div>

                    <div className="space-y-12">
                      <div className="space-y-6">
                        <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-white border-b border-white/5 pb-4">Tactical Specialization</h4>
                        <div className="flex flex-wrap gap-3">
                          {selectedApp.interests?.map((interest: string, i: number) => (
                            <span key={i} className="px-4 py-2 bg-primary/5 border border-primary/20 text-primary text-[9px] font-black rounded-xl uppercase tracking-widest">
                              {interest}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-6">
                        <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-white border-b border-white/5 pb-4">Mission Statement</h4>
                        <div className="space-y-6">
                          <div className="p-6 rounded-3xl bg-white/5 border border-white/10">
                            <p className="text-[9px] font-black text-white/20 uppercase tracking-widest mb-4">Background</p>
                            <p className="text-[10px] font-black text-white/60 leading-relaxed uppercase tracking-widest">{selectedApp.experience}</p>
                          </div>
                          <div className="p-6 rounded-3xl bg-white/5 border border-white/10">
                            <p className="text-[9px] font-black text-white/20 uppercase tracking-widest mb-4">Motivation</p>
                            <p className="text-[10px] font-black text-primary leading-relaxed uppercase tracking-widest">{selectedApp.why_join}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4 pt-10 border-t border-white/5">
                    <button onClick={() => setIsModalOpen(false)} className="flex-1 py-5 bg-white/5 text-white/40 font-black rounded-2xl hover:bg-white/10 transition-all text-[11px] uppercase tracking-[0.3em]">DE-INITIALIZE</button>
                    {selectedApp.status === 'pending' && (
                      <div className="flex-[2] flex gap-4">
                        <button onClick={() => handleRejectApplication(selectedApp.id)} className="flex-1 py-5 bg-destructive/10 text-destructive border border-destructive/20 font-black rounded-2xl hover:bg-destructive hover:text-white transition-all text-[11px] uppercase tracking-[0.3em]">TERMINATE</button>
                        <button onClick={() => handleAcceptApplication(selectedApp)} className="flex-[2] py-5 bg-primary text-background font-black rounded-2xl shadow-xl shadow-primary/20 hover:scale-105 transition-all text-[11px] uppercase tracking-[0.3em]">AUTHORIZE OPERATIVE</button>
                      </div>
                    )}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* TEAM DETAIL MODAL */}
          <AnimatePresence>
            {isTeamModalOpen && selectedTeam && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-background/90 backdrop-blur-2xl">
                <motion.div
                  initial={{ scale: 0.9, opacity: 0, y: 20 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.9, opacity: 0, y: 20 }}
                  className="glass-panel rounded-[3rem] premium-blur p-10 lg:p-16 max-w-5xl w-full shadow-[0_40px_80px_rgba(0,0,0,0.5)] max-h-[90vh] overflow-y-auto no-scrollbar border-accent/20"
                >
                  <div className="flex flex-col md:flex-row justify-between items-start gap-8 mb-16">
                    <div className="flex-1">
                      {isEditingTeam ? (
                        <div className="space-y-4 max-w-md">
                          <label className="text-[9px] font-black text-white/20 uppercase tracking-[0.4em] ml-4">Codename</label>
                          <input
                            type="text"
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-5 text-2xl font-black text-white uppercase outline-none focus:border-accent/50 transition-all"
                            value={editedTeam.team_name}
                            onChange={e => setEditedTeam({ ...editedTeam, team_name: e.target.value })}
                          />
                        </div>
                      ) : (
                        <>
                          <h3 className="text-4xl font-black text-white uppercase tracking-tighter">{selectedTeam.team_name}</h3>
                          <p className="text-[10px] font-mono text-accent uppercase tracking-[0.4em] mt-3 bg-accent/10 px-4 py-1.5 rounded-lg inline-block">{selectedTeam.registration_id}</p>
                        </>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-4">
                      <div className={`px-6 py-2 rounded-xl border text-[10px] font-black uppercase tracking-[0.2em] shadow-lg ${selectedTeam.status === 'confirmed' ? 'bg-primary/10 border-primary/30 text-primary shadow-primary/10' : 'bg-accent/10 border-accent/30 text-accent shadow-accent/10'}`}>
                        {selectedTeam.status}
                      </div>
                      {isEditingTeam && (
                        <select
                          className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-[10px] font-black uppercase tracking-widest text-white outline-none focus:border-accent"
                          value={editedTeam.status}
                          onChange={e => setEditedTeam({ ...editedTeam, status: e.target.value })}
                        >
                          <option value="pending" className="bg-background">PENDING</option>
                          <option value="confirmed" className="bg-background">CONFIRMED</option>
                        </select>
                      )}
                    </div>
                  </div>

                  <div className="grid lg:grid-cols-3 gap-12 mb-16">
                    <div className="lg:col-span-1 space-y-12">
                      <div className="space-y-6">
                        <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-white border-b border-white/5 pb-4">Lead Operative</h4>
                        <div className="p-8 rounded-[2rem] bg-white/5 border border-white/10 space-y-4">
                          {isEditingTeam ? (
                            <div className="space-y-4">
                              <input type="text" placeholder="NAME" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-[10px] font-black uppercase tracking-widest text-white" value={editedTeam.l_name} onChange={e => setEditedTeam({ ...editedTeam, l_name: e.target.value })} />
                              <input type="email" placeholder="EMAIL" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-[10px] font-black uppercase tracking-widest text-white" value={editedTeam.l_email} onChange={e => setEditedTeam({ ...editedTeam, l_email: e.target.value })} />
                              <input type="tel" placeholder="PHONE" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-[10px] font-black uppercase tracking-widest text-white" value={editedTeam.l_phone} onChange={e => setEditedTeam({ ...editedTeam, l_phone: e.target.value })} />
                              
                              <div className="pt-4 mt-4 border-t border-white/10 space-y-4">
                                <h4 className="text-[9px] font-black text-white/40 uppercase tracking-widest">Tactical Assessment</h4>
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="space-y-2">
                                    <label className="text-[8px] font-black text-white/20 uppercase tracking-widest">Score</label>
                                    <input type="number" placeholder="SCORE" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-[10px] font-black uppercase tracking-widest text-primary" value={editedTeam.score || ''} onChange={e => setEditedTeam({ ...editedTeam, score: parseInt(e.target.value) || 0 })} />
                                  </div>
                                  <div className="space-y-2">
                                    <label className="text-[8px] font-black text-white/20 uppercase tracking-widest">Rank</label>
                                    <input type="number" placeholder="RANK" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-[10px] font-black uppercase tracking-widest text-accent" value={editedTeam.rank_number || ''} onChange={e => setEditedTeam({ ...editedTeam, rank_number: parseInt(e.target.value) || 0 })} />
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="space-y-1">
                                <div className="text-2xl font-black text-white uppercase tracking-tight leading-none mb-3">{selectedTeam.l_name}</div>
                                <div className="flex flex-col gap-2 opacity-60">
                                  <div className="text-[10px] font-black text-white uppercase tracking-widest break-all">{selectedTeam.l_email}</div>
                                  <div className="text-[10px] font-black text-primary uppercase tracking-widest">{selectedTeam.l_phone}</div>
                                </div>
                              </div>
                              <div className="text-[9px] font-black text-accent mt-6 uppercase tracking-[0.2em] bg-accent/5 p-4 rounded-xl border border-accent/20">{selectedTeam.l_college}</div>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="space-y-6">
                        <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-white border-b border-white/5 pb-4">Verification Artifact</h4>
                        <div className="space-y-4">
                          <div className="p-6 rounded-[2rem] bg-white/5 border border-white/10">
                            <p className="text-[9px] font-black text-white/20 uppercase tracking-widest mb-3">TX_REF_FINGERPRINT</p>
                            <div className="text-[10px] font-mono font-black text-accent bg-accent/5 p-4 rounded-xl border border-accent/10 break-all select-all">
                              {selectedTeam.payment_ref || 'MISSING_DATA'}
                            </div>
                          </div>
                          {selectedTeam.payment_slip_url && (
                            <div className="relative group rounded-[2rem] overflow-hidden border border-white/10 shadow-2xl">
                              <img src={selectedTeam.payment_slip_url} alt="Payment" className="w-full h-auto object-cover group-hover:scale-110 transition-all duration-700" />
                              <a href={selectedTeam.payment_slip_url} target="_blank" className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center text-[10px] font-black uppercase tracking-[0.4em] text-white">SCAN_FULL_IMAGE</a>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-2 space-y-12">
                      <div className="space-y-6">
                        <div className="flex justify-between items-center border-b border-white/5 pb-4">
                          <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-white">Tactical Unit</h4>
                          {isEditingTeam && (
                            <div className="flex items-center gap-4 bg-white/5 px-4 py-2 rounded-xl">
                              <span className="text-[9px] font-black uppercase tracking-widest text-white/40">SIZE</span>
                              <input type="number" min="1" max="4" className="w-12 bg-white/10 border border-white/20 rounded-lg px-2 py-1 text-[11px] font-black text-white text-center" value={editedTeam.team_size} onChange={e => setEditedTeam({ ...editedTeam, team_size: parseInt(e.target.value) })} />
                            </div>
                          )}
                        </div>
                        <div className="grid md:grid-cols-3 gap-6">
                          {[2, 3, 4].map(num => {
                            const name = isEditingTeam ? editedTeam[`m${num}_name`] : selectedTeam[`m${num}_name`];
                            if (!isEditingTeam && (!name || num > selectedTeam.team_size)) return null;
                            if (isEditingTeam && num > editedTeam.team_size) return null;
                            return (
                              <div key={num} className="p-6 rounded-[2rem] bg-white/5 border border-white/10 space-y-3">
                                <p className="text-[9px] font-black text-primary uppercase tracking-widest">UNIT_{num}</p>
                                {isEditingTeam ? (
                                  <div className="space-y-2">
                                    <input type="text" placeholder="NAME" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-[9px] font-black text-white uppercase" value={editedTeam[`m${num}_name`] || ''} onChange={e => setEditedTeam({ ...editedTeam, [`m${num}_name`]: e.target.value })} />
                                    <input type="email" placeholder="EMAIL" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-[9px] font-black text-white uppercase" value={editedTeam[`m${num}_email`] || ''} onChange={e => setEditedTeam({ ...editedTeam, [`m${num}_email`]: e.target.value })} />
                                    <input type="tel" placeholder="PHONE" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-[9px] font-black text-primary uppercase" value={editedTeam[`m${num}_phone`] || ''} onChange={e => setEditedTeam({ ...editedTeam, [`m${num}_phone`]: e.target.value })} />
                                    <input type="text" placeholder="COLLEGE" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-[9px] font-black text-white/40 uppercase" value={editedTeam[`m${num}_college`] || ''} onChange={e => setEditedTeam({ ...editedTeam, [`m${num}_college`]: e.target.value })} />
                                  </div>
                                ) : (
                                  <>
                                    <div className="space-y-1">
                                      <div className="text-[14px] font-black text-white uppercase tracking-tight leading-none mb-2">{name}</div>
                                      <div className="flex flex-col gap-1 opacity-60">
                                        <div className="text-[9px] font-black text-white uppercase tracking-widest break-all">{selectedTeam[`m${num}_email`] || 'NO_EMAIL'}</div>
                                        <div className="text-[9px] font-black text-primary uppercase tracking-widest">{selectedTeam[`m${num}_phone`] || 'NO_PHONE'}</div>
                                        <div className="text-[9px] font-black text-white/30 uppercase tracking-widest line-clamp-1">{selectedTeam[`m${num}_college`] || 'SAME_INSTITUTE'}</div>
                                      </div>
                                    </div>
                                  </>
                                )}
                              </div>
                            );
                          })}
                          {selectedTeam.team_size === 1 && !isEditingTeam && (
                            <div className="col-span-full py-12 text-center border-2 border-dashed border-white/5 rounded-[2rem] opacity-20">
                              <User size={32} className="mx-auto mb-4" />
                              <p className="text-[10px] font-black uppercase tracking-[0.4em]">SOLO_OPERATIVE_LINK</p>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="space-y-12">
                        <div className="space-y-6">
                          <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-white border-b border-white/5 pb-4">Mission Objective</h4>
                          <div className="p-8 rounded-[2rem] bg-white/5 border border-white/10">
                            {isEditingTeam ? (
                              <textarea className="w-full bg-white/5 border border-white/10 rounded-2xl p-6 text-[11px] font-black uppercase tracking-widest text-white min-h-[150px] outline-none focus:border-accent" value={editedTeam.problem_statement || ''} onChange={e => setEditedTeam({ ...editedTeam, problem_statement: e.target.value })} />
                            ) : (
                              <p className="text-[11px] font-black text-white/60 leading-relaxed uppercase tracking-widest">{selectedTeam.problem_statement || 'NO_OBJECTIVE_DECLARED'}</p>
                            )}
                          </div>
                        </div>
                        {selectedTeam.project_link && (
                          <div className="space-y-6">
                            <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-white border-b border-white/5 pb-4">Neural Repository</h4>
                            <a href={selectedTeam.project_link} target="_blank" className="flex items-center justify-between p-6 rounded-[2rem] bg-accent/5 border border-accent/20 text-accent hover:bg-accent/10 transition-all">
                              <span className="text-[11px] font-black uppercase tracking-widest truncate max-w-[80%]">{selectedTeam.project_link}</span>
                              <ExternalLink size={20} />
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4 pt-10 border-t border-white/5">
                    {isEditingTeam ? (
                      <>
                        <button onClick={async () => {
                          setIsLoading(true);
                          try {
                            const dataToUpdate = { ...editedTeam };
                            for (let i = editedTeam.team_size + 1; i <= 4; i++) {
                              dataToUpdate[`m${i}_name`] = null; dataToUpdate[`m${i}_email`] = null;
                            }
                            const { error } = await supabase.from('hackathon_registrations').update(dataToUpdate).eq('id', selectedTeam.id);
                            if (error) throw error;
                            setIsEditingTeam(false); setIsTeamModalOpen(false); fetchData('hackathon');
                          } catch (err: any) { alert(err.message); } finally { setIsLoading(false); }
                        }} className="flex-[2] py-5 bg-accent text-background font-black rounded-2xl shadow-xl shadow-accent/20 hover:scale-[1.02] transition-all text-[11px] uppercase tracking-[0.3em]">COMMIT_CHANGES</button>
                        <button onClick={() => setIsEditingTeam(false)} className="flex-1 py-5 bg-white/5 text-white/40 font-black rounded-2xl hover:bg-white/10 transition-all text-[11px] uppercase tracking-[0.3em]">ABORT</button>
                      </>
                    ) : (
                      <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4">
                        <button onClick={() => { { setEditedTeam({ ...selectedTeam }); setIsEditingTeam(true); } }} className="py-4 bg-white/5 border border-white/10 text-white/60 font-black rounded-2xl hover:text-accent hover:border-accent/30 transition-all text-[10px] uppercase tracking-widest">EDIT_DATA</button>
                        <button onClick={async () => { 
                          const s = prompt('SCORE:', (selectedTeam.score || 0).toString()); 
                          if (s !== null) { 
                            const parsed = parseInt(s); 
                            if (!isNaN(parsed)) {
                              setSelectedTeam(prev => prev ? { ...prev, score: parsed } : null);
                              setHackathonTeams(prev => prev.map(team => team.id === selectedTeam.id ? { ...team, score: parsed } : team));
                              const { error } = await supabase.from('hackathon_registrations').update({score: parsed}).eq('id', selectedTeam.id);
                              if (error) {
                                alert(error.message);
                              }
                              fetchData('hackathon');
                            } else {
                              alert('Invalid score');
                            }
                          } 
                        }} className="py-4 bg-white/5 border border-white/10 text-white/60 font-black rounded-2xl hover:text-primary transition-all text-[10px] uppercase tracking-widest">SET_SCORE</button>
                        
                        <button onClick={async () => { 
                          const r = prompt('RANK:', (selectedTeam.rank_number || 0).toString()); 
                          if (r !== null) { 
                            const parsed = parseInt(r); 
                            if (!isNaN(parsed)) {
                              setSelectedTeam(prev => prev ? { ...prev, rank_number: parsed } : null);
                              setHackathonTeams(prev => prev.map(team => team.id === selectedTeam.id ? { ...team, rank_number: parsed } : team));
                              const { error } = await supabase.from('hackathon_registrations').update({rank_number: parsed}).eq('id', selectedTeam.id);
                              if (error) {
                                alert(error.message);
                              }
                              fetchData('hackathon');
                            } else {
                              alert('Invalid rank');
                            }
                          } 
                        }} className="py-4 bg-white/5 border border-white/10 text-white/60 font-black rounded-2xl hover:text-accent transition-all text-[10px] uppercase tracking-widest">SET_RANK</button>
                        <button onClick={() => setIsTeamModalOpen(false)} className="py-4 bg-primary text-background font-black rounded-2xl shadow-xl shadow-primary/20 hover:scale-[1.02] transition-all text-[10px] uppercase tracking-widest">CLOSE_INTEL</button>
                      </div>
                    )}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* EVENT FORM CREATOR MODAL */}
          <AnimatePresence>
            {isEventModalOpen && editedEvent && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-background/90 backdrop-blur-2xl">
                <motion.div
                  initial={{ scale: 0.9, opacity: 0, y: 20 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.9, opacity: 0, y: 20 }}
                  className="glass-panel rounded-[3rem] premium-blur p-10 lg:p-16 max-w-4xl w-full shadow-[0_40px_80px_rgba(0,0,0,0.5)] max-h-[90vh] overflow-y-auto no-scrollbar border-primary/20"
                >
                  <div className="flex justify-between items-start mb-16">
                    <div>
                      <h3 className="text-3xl font-black text-white uppercase tracking-tighter">{isEditingEvent ? 'Modify Node' : 'Initialize Node'}</h3>
                      <p className="text-[10px] font-black text-primary uppercase tracking-[0.4em] mt-2">Form Logic Configuration</p>
                    </div>
                    <button onClick={() => setIsEventModalOpen(false)} className="w-12 h-12 flex items-center justify-center bg-white/5 rounded-2xl text-white/20 hover:text-white transition-all"><X size={24} /></button>
                  </div>

                  <form onSubmit={handleSaveEvent} className="space-y-12">
                    <div className="grid md:grid-cols-2 gap-12">
                      <div className="space-y-8">
                        <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-white border-b border-white/5 pb-4">Stream Identity</h4>
                        <div className="space-y-6">
                          <div className="space-y-3">
                            <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Codename</label>
                            <input type="text" required className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[11px] font-black uppercase tracking-widest text-white outline-none focus:border-primary/50 transition-all" value={editedEvent.title} onChange={e => setEditedEvent({ ...editedEvent, title: e.target.value })} />
                          </div>
                          <div className="space-y-3">
                            <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Slug ID</label>
                            <input type="text" required className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[11px] font-mono font-black uppercase tracking-widest text-primary outline-none focus:border-primary/50 transition-all" value={editedEvent.slug} onChange={e => setEditedEvent({ ...editedEvent, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })} />
                          </div>
                          <div className="grid grid-cols-2 gap-6">
                            <div className="space-y-3">
                              <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Deployment</label>
                              <input type="text" required className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[10px] font-black uppercase tracking-widest text-white outline-none focus:border-primary/50 transition-all" value={editedEvent.event_date} onChange={e => setEditedEvent({ ...editedEvent, event_date: e.target.value })} />
                            </div>
                            <div className="space-y-3">
                              <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Location</label>
                              <input type="text" required className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[10px] font-black uppercase tracking-widest text-white outline-none focus:border-primary/50 transition-all" value={editedEvent.event_location} onChange={e => setEditedEvent({ ...editedEvent, event_location: e.target.value })} />
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-8">
                        <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-white border-b border-white/5 pb-4">Operational Logic</h4>
                        <div className="space-y-6">
                          <div className="flex items-center justify-between p-6 bg-white/[0.02] rounded-2xl border border-white/5">
                            <span className="text-[10px] font-black text-white uppercase tracking-widest">Team Protocol</span>
                            <button type="button" onClick={() => setEditedEvent({ ...editedEvent, form_config: { ...editedEvent.form_config, team_based: !editedEvent.form_config.team_based } })} className={`px-6 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${editedEvent.form_config.team_based ? 'bg-primary text-background' : 'bg-white/10 text-white/40'}`}>{editedEvent.form_config.team_based ? 'ENABLED' : 'DISABLED'}</button>
                          </div>
                          <div className="grid grid-cols-2 gap-6">
                            <div className="space-y-3">
                              <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Min Units</label>
                              <input type="number" required className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[11px] font-black text-white outline-none focus:border-primary/50 transition-all" value={editedEvent.form_config.min_size} onChange={e => setEditedEvent({ ...editedEvent, form_config: { ...editedEvent.form_config, min_size: parseInt(e.target.value) } })} />
                            </div>
                            <div className="space-y-3">
                              <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Max Units</label>
                              <input type="number" required className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[11px] font-black text-white outline-none focus:border-primary/50 transition-all" value={editedEvent.form_config.max_size} onChange={e => setEditedEvent({ ...editedEvent, form_config: { ...editedEvent.form_config, max_size: parseInt(e.target.value) } })} />
                            </div>
                          </div>
                          <div className="flex items-center justify-between p-6 bg-white/[0.02] rounded-2xl border border-white/5">
                            <span className="text-[10px] font-black text-white uppercase tracking-widest">Intake Status</span>
                            <button type="button" onClick={() => setEditedEvent({ ...editedEvent, is_active: !editedEvent.is_active })} className={`px-6 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${editedEvent.is_active ? 'bg-primary text-background' : 'bg-destructive/20 text-destructive border border-destructive/20'}`}>{editedEvent.is_active ? 'ACTIVE' : 'DRAFT'}</button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4 pt-10 border-t border-white/5">
                      <button type="submit" disabled={isLoading} className="flex-[2] py-5 bg-primary text-background font-black rounded-2xl shadow-xl shadow-primary/20 hover:scale-[1.02] transition-all text-[11px] uppercase tracking-[0.3em]">{isLoading ? 'PROCESSING…' : (isEditingEvent ? 'COMMIT_NODE' : 'INITIALIZE_NODE')}</button>
                      <button type="button" onClick={() => setIsEventModalOpen(false)} className="flex-1 py-5 bg-white/5 text-white/40 font-black rounded-2xl hover:bg-white/10 transition-all text-[11px] uppercase tracking-[0.3em]">ABORT</button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* PROTOCOL ARCHIVE (Blog) MODAL */}
          <AnimatePresence>
            {isPostModalOpen && editedPost && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-background/90 backdrop-blur-2xl">
                <motion.div
                  initial={{ scale: 0.9, opacity: 0, y: 20 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.9, opacity: 0, y: 20 }}
                  className="glass-panel rounded-[3rem] premium-blur p-10 lg:p-16 max-w-5xl w-full shadow-[0_40px_80px_rgba(0,0,0,0.5)] max-h-[90vh] overflow-y-auto no-scrollbar border-primary/20"
                >
                  <div className="flex justify-between items-start mb-16">
                    <div>
                      <h3 className="text-3xl font-black text-white uppercase tracking-tighter">{isEditingPost ? 'Refine Archive' : 'New Transmission'}</h3>
                      <p className="text-[10px] font-black text-primary uppercase tracking-[0.4em] mt-2">Information Synchronization</p>
                    </div>
                    <button onClick={() => setIsPostModalOpen(false)} className="w-12 h-12 flex items-center justify-center bg-white/5 rounded-2xl text-white/20 hover:text-white transition-all"><X size={24} /></button>
                  </div>

                  <form onSubmit={handleSavePost} className="space-y-12">
                    <div className="grid md:grid-cols-3 gap-12">
                      <div className="md:col-span-2 space-y-12">
                        <div className="space-y-8">
                          <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-white border-b border-white/5 pb-4">Core Intelligence</h4>
                          <div className="space-y-6">
                            <div className="space-y-3">
                              <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Codename (Title)</label>
                              <input type="text" required className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[13px] font-black uppercase tracking-widest text-white outline-none focus:border-primary/50 transition-all" value={editedPost.title} onChange={e => setEditedPost({ ...editedPost, title: e.target.value })} />
                            </div>
                            <div className="space-y-3">
                              <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Briefing (Summary)</label>
                              <input type="text" required className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[11px] font-black uppercase tracking-widest text-white/60 outline-none focus:border-primary/50 transition-all" value={editedPost.summary} onChange={e => setEditedPost({ ...editedPost, summary: e.target.value })} />
                            </div>
                            <div className="space-y-3">
                              <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Payload (Content)</label>
                              <textarea rows={10} required className="w-full bg-white/5 border border-white/10 rounded-3xl px-8 py-6 text-[12px] font-black uppercase tracking-widest text-white outline-none focus:border-primary/50 transition-all leading-relaxed" value={editedPost.content} onChange={e => setEditedPost({ ...editedPost, content: e.target.value })} />
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-12">
                        <div className="space-y-8">
                          <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-white border-b border-white/5 pb-4">Metadata</h4>
                          <div className="space-y-6">
                            <div className="grid grid-cols-2 gap-6">
                              <div className="space-y-3">
                                <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Visual ID</label>
                                <input type="text" placeholder="🚀" className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-center text-2xl outline-none focus:border-primary/50 transition-all" value={editedPost.cover_emoji} onChange={e => setEditedPost({ ...editedPost, cover_emoji: e.target.value })} />
                              </div>
                              <div className="space-y-3">
                                <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Tag</label>
                                <input type="text" required className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[10px] font-black text-primary text-center uppercase outline-none focus:border-primary/50 transition-all" value={editedPost.tags} onChange={e => setEditedPost({ ...editedPost, tags: e.target.value })} />
                              </div>
                            </div>
                            <div className="space-y-3">
                              <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Origin (Author)</label>
                              <input type="text" required className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[11px] font-black uppercase tracking-widest text-white outline-none focus:border-primary/50 transition-all" value={editedPost.author_name} onChange={e => setEditedPost({ ...editedPost, author_name: e.target.value })} />
                            </div>
                            <div className="space-y-3">
                              <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Timeline (Date)</label>
                              <input type="datetime-local" required className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[10px] font-black text-white/40 uppercase outline-none focus:border-primary/50 transition-all" value={new Date(editedPost.created_at).toISOString().slice(0, 16)} onChange={e => setEditedPost({ ...editedPost, created_at: new Date(e.target.value).toISOString() })} />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4 pt-10 border-t border-white/5">
                      <button type="submit" disabled={isLoading} className="flex-[2] py-5 bg-primary text-background font-black rounded-2xl shadow-xl shadow-primary/20 hover:scale-[1.02] transition-all text-[11px] uppercase tracking-[0.3em]">{isLoading ? 'TRANSMITTING…' : (isEditingPost ? 'UPDATE_ARCHIVE' : 'COMMIT_TRANSMISSION')}</button>
                      <button type="button" onClick={() => setIsPostModalOpen(false)} className="flex-1 py-5 bg-white/5 text-white/40 font-black rounded-2xl hover:bg-white/10 transition-all text-[11px] uppercase tracking-[0.3em]">ABORT</button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
          {/* GALLERY ITEM MODAL */}
          <AnimatePresence>
            {isGalleryModalOpen && editedGalleryItem && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-background/90 backdrop-blur-2xl">
                <motion.div
                  initial={{ scale: 0.9, opacity: 0, y: 20 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.9, opacity: 0, y: 20 }}
                  className="glass-panel rounded-[3rem] premium-blur p-10 lg:p-16 max-w-4xl w-full shadow-[0_40px_80px_rgba(0,0,0,0.5)] max-h-[90vh] overflow-y-auto no-scrollbar border-primary/20"
                >
                  <div className="flex justify-between items-start mb-16">
                    <div>
                      <h3 className="text-3xl font-black text-white uppercase tracking-tighter">{isEditingGallery ? 'Modify Visual Asset' : 'Initialize Visual Asset'}</h3>
                      <p className="text-[10px] font-black text-primary uppercase tracking-[0.4em] mt-2">Gallery Metadata Synchronizer</p>
                    </div>
                    <button onClick={() => setIsGalleryModalOpen(false)} className="w-12 h-12 flex items-center justify-center bg-white/5 rounded-2xl text-white/20 hover:text-white transition-all"><X size={24} /></button>
                  </div>

                  <form onSubmit={handleSaveGalleryItem} className="space-y-12">
                    <div className="grid md:grid-cols-2 gap-12">
                      <div className="space-y-8">
                        <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-white border-b border-white/5 pb-4">Asset Identity</h4>
                        <div className="space-y-6">
                          <div className="space-y-3">
                            <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Title</label>
                            <input type="text" required className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[11px] font-black uppercase tracking-widest text-white outline-none focus:border-primary/50 transition-all" value={editedGalleryItem.title} onChange={e => setEditedGalleryItem({ ...editedGalleryItem, title: e.target.value })} />
                          </div>
                          <div className="space-y-3">
                            <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Category</label>
                            <select className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[11px] font-black uppercase tracking-widest text-white outline-none focus:border-primary/50 transition-all" value={editedGalleryItem.category} onChange={e => setEditedGalleryItem({ ...editedGalleryItem, category: e.target.value })}>
                              {['Hackathon', 'Workshop', 'Competition', 'Seminar', 'Posts', 'All'].map(cat => (
                                <option key={cat} value={cat} className="bg-background">{cat}</option>
                              ))}
                            </select>
                          </div>
                          <div className="space-y-3">
                            <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Event Date</label>
                            <input type="date" required className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[11px] font-black text-white outline-none focus:border-primary/50 transition-all" value={editedGalleryItem.event_date} onChange={e => setEditedGalleryItem({ ...editedGalleryItem, event_date: e.target.value })} />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-8">
                        <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-white border-b border-white/5 pb-4">Visual Data</h4>
                        <div className="space-y-6">
                          <div className="space-y-3">
                            <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Asset Preview</label>
                            <div className="aspect-video relative rounded-2xl overflow-hidden border border-white/10 bg-white/5 flex items-center justify-center group">
                              {(galleryFile || editedGalleryItem.image_url) ? (
                                <img 
                                  src={galleryFile ? URL.createObjectURL(galleryFile) : editedGalleryItem.image_url} 
                                  className="w-full h-full object-cover" 
                                  alt="Preview" 
                                />
                              ) : (
                                <ImageIcon size={48} className="text-white/10" />
                              )}
                              <label className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-all flex flex-col items-center justify-center cursor-pointer">
                                <Upload size={24} className="text-primary mb-2" />
                                <span className="text-[9px] font-black uppercase tracking-widest text-white">Upload Segment</span>
                                <input type="file" className="hidden" accept="image/*" onChange={e => setGalleryFile(e.target.files?.[0] || null)} />
                              </label>
                            </div>
                          </div>
                          <div className="space-y-3">
                            <label className="text-[9px] font-black uppercase tracking-[0.4em] text-white/20 ml-4">Description</label>
                            <textarea className="w-full bg-white/5 border border-white/10 rounded-2xl p-6 text-[10px] font-black uppercase tracking-widest text-white min-h-[100px] outline-none focus:border-primary/50 transition-all" value={editedGalleryItem.description || ''} onChange={e => setEditedGalleryItem({ ...editedGalleryItem, description: e.target.value })} />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4 pt-10 border-t border-white/5">
                      <button type="button" onClick={() => setIsGalleryModalOpen(false)} className="flex-1 py-5 bg-white/5 text-white/40 font-black rounded-2xl hover:bg-white/10 transition-all text-[11px] uppercase tracking-[0.3em]">ABORT_SYNC</button>
                      <button type="submit" disabled={isLoading} className="flex-[2] py-5 bg-primary text-background font-black rounded-2xl shadow-xl shadow-primary/20 hover:scale-[1.02] transition-all text-[11px] uppercase tracking-[0.3em] flex items-center justify-center gap-3">
                        {isLoading ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle size={18} />}
                        {isEditingGallery ? 'COMMIT_UPDATE' : 'INITIALIZE_ASSET'}
                      </button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Roster Modal */}
          <AnimatePresence>
            {isRosterModalOpen && (
              <div className="fixed inset-0 z-[200] flex items-center justify-center px-4">
                <div className="absolute inset-0 bg-background/90 backdrop-blur-3xl" onClick={() => setIsRosterModalOpen(false)}></div>
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="w-full max-w-2xl relative z-10"
                >
                  <form onSubmit={handleSaveRoster} className="glass-panel p-8 md:p-12 rounded-[3rem] shadow-[0_50px_100px_rgba(0,0,0,0.8)] border border-white/10 max-h-[90vh] overflow-y-auto no-scrollbar">
                    <div className="flex items-center justify-between mb-10 pb-6 border-b border-white/5">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center text-accent">
                          <Users size={24} />
                        </div>
                        <div>
                          <h3 className="text-2xl font-black text-white uppercase tracking-tighter">{isEditingRoster ? 'Edit Operative' : 'New Operative'}</h3>
                          <p className="text-[10px] text-accent uppercase tracking-widest font-bold">Public Roster Control</p>
                        </div>
                      </div>
                      <button type="button" onClick={() => setIsRosterModalOpen(false)} className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-white/40 hover:text-white transition-colors">
                        <X size={20} />
                      </button>
                    </div>

                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-white/40 ml-4">Full Name</label>
                          <input type="text" className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm font-bold text-white outline-none focus:border-accent/50" value={editedRoster?.name || ''} onChange={e => setEditedRoster({ ...editedRoster, name: e.target.value })} required />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-white/40 ml-4">Designation (Role)</label>
                          <select 
                            className="w-full bg-[#050505] border border-white/10 rounded-2xl px-6 py-4 text-sm font-bold text-white outline-none focus:border-accent/50 appearance-none cursor-pointer" 
                            value={editedRoster?.role || ''} 
                            onChange={e => setEditedRoster({ ...editedRoster, role: e.target.value })}
                            required
                          >
                            <option value="">Select Designation</option>
                            <optgroup label="Technical Division">
                              <option value="Tech Lead">Tech Lead</option>
                              <option value="Fullstack Developer">Fullstack Developer</option>
                              <option value="Frontend Developer">Frontend Developer</option>
                              <option value="Backend Developer">Backend Developer</option>
                              <option value="AI / ML Engineer">AI / ML Engineer</option>
                              <option value="Cyber Security Analyst">Cyber Security Analyst</option>
                            </optgroup>
                            <optgroup label="Creative Division">
                              <option value="Graphics Designer">Graphics Designer</option>
                              <option value="UI / UX Designer">UI / UX Designer</option>
                              <option value="Video Editor">Video Editor</option>
                              <option value="Content Creator">Content Creator</option>
                            </optgroup>
                            <optgroup label="Management & Operations">
                              <option value="Management Head">Management Head</option>
                              <option value="Marketing Lead">Marketing Lead</option>
                              <option value="Operations Manager">Operations Manager</option>
                              <option value="Community Manager">Community Manager</option>
                              <option value="Event Coordinator">Event Coordinator</option>
                              <option value="PR Lead">PR Lead</option>
                            </optgroup>
                            <optgroup label="General">
                              <option value="Member">Member</option>
                              <option value="Contributor">Contributor</option>
                              <option value="Alumni">Alumni</option>
                            </optgroup>
                          </select>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-white/40 ml-4">Category</label>
                          <select className="w-full bg-[#050505] border border-white/10 rounded-2xl px-6 py-4 text-sm font-bold text-white outline-none focus:border-accent/50" value={editedRoster?.category || 'Member'} onChange={e => setEditedRoster({ ...editedRoster, category: e.target.value })}>
                            <option value="Core Member">Core Member</option>
                            <option value="Team Leader">Team Leader</option>
                            <option value="Member">Member</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-white/40 ml-4">Domain (Expertise)</label>
                          <select 
                            className="w-full bg-[#050505] border border-white/10 rounded-2xl px-6 py-4 text-sm font-bold text-white outline-none focus:border-accent/50 appearance-none cursor-pointer" 
                            value={editedRoster?.domain || ''} 
                            onChange={e => setEditedRoster({ ...editedRoster, domain: e.target.value })}
                          >
                            <option value="">Select Domain</option>
                            <option value="Web Development">Web Development</option>
                            <option value="AI / Machine Learning">AI / Machine Learning</option>
                            <option value="Cyber Security">Cyber Security</option>
                            <option value="Mobile Development">Mobile Development</option>
                            <option value="Cloud / DevOps">Cloud / DevOps</option>
                            <option value="UI / UX Design">UI / UX Design</option>
                            <option value="Robotics">Robotics</option>
                            <option value="Game Development">Game Development</option>
                            <option value="Blockchain">Blockchain</option>
                            <option value="IoT / Hardware">IoT / Hardware</option>
                            <option value="Data Science">Data Science</option>
                            <option value="Graphics Design">Graphics Design</option>
                            <option value="Technical Writing">Technical Writing</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-white/40 ml-4">GitHub URL</label>
                          <input type="url" className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm font-bold text-white outline-none focus:border-accent/50" value={editedRoster?.github_url || ''} onChange={e => setEditedRoster({ ...editedRoster, github_url: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-white/40 ml-4">LinkedIn URL</label>
                          <input type="url" className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm font-bold text-white outline-none focus:border-accent/50" value={editedRoster?.linkedin_url || ''} onChange={e => setEditedRoster({ ...editedRoster, linkedin_url: e.target.value })} />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-white/40 ml-4">Portfolio / Website</label>
                        <input type="url" className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm font-bold text-white outline-none focus:border-accent/50" value={editedRoster?.bio || ''} onChange={e => setEditedRoster({ ...editedRoster, bio: e.target.value })} />
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-white/40 ml-4">Experience (Years/Level)</label>
                          <input type="text" placeholder="e.g. 2 Years, Senior" className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm font-bold text-white outline-none focus:border-accent/50" value={editedRoster?.experience || ''} onChange={e => setEditedRoster({ ...editedRoster, experience: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-white/40 ml-4">Current Working Project (Archive)</label>
                          <select 
                            className="w-full bg-[#050505] border border-white/10 rounded-2xl px-6 py-4 text-sm font-bold text-white outline-none focus:border-accent/50 appearance-none cursor-pointer" 
                            value={editedRoster?.current_project || ''} 
                            onChange={e => setEditedRoster({ ...editedRoster, current_project: e.target.value })}
                          >
                            <option value="">No Active Project</option>
                            {posts.map(post => (
                              <option key={post.id} value={post.title}>{post.title}</option>
                            ))}
                            <option value="Research & Development">Research & Development</option>
                            <option value="Other Protocol">Other Protocol</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-white/40 ml-4">Past Projects (Protocol Summary)</label>
                        <input type="text" placeholder="e.g. Project Alpha, Web Dashboard" className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm font-bold text-white outline-none focus:border-accent/50" value={editedRoster?.projects || ''} onChange={e => setEditedRoster({ ...editedRoster, projects: e.target.value })} />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-white/40 ml-4">Profile Image</label>
                        <input type="file" accept="image/*" onChange={(e) => { if (e.target.files && e.target.files[0]) setRosterFile(e.target.files[0]); }} className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-[11px] font-bold text-white/60 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-[9px] file:font-black file:uppercase file:tracking-widest file:bg-white/10 file:text-white hover:file:bg-white/20" />
                        {editedRoster?.image_url && <img src={editedRoster.image_url} alt="Preview" className="h-16 rounded-xl mt-2" />}
                      </div>

                      <button type="submit" disabled={isLoading} className="w-full h-16 bg-accent text-background rounded-2xl font-black uppercase tracking-widest text-[11px] hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 mt-6">
                        {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />} {isLoading ? 'Saving...' : 'Save Operative'}
                      </button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </section>
      </main>
    </div>
  );
};

export default Admin;
