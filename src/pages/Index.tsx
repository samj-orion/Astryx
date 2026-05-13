import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { SECURE_ROUTES } from '@/utils/routeSecurity';
import { supabase } from '@/integrations/supabase/client';
import DOMPurify from 'dompurify';
import {
  Terminal,
  Cpu,
  Rocket,
  Users,
  ChevronRight,
  Github,
  Twitter,
  Instagram,
  Menu,
  X,
  Code2,
  Trophy,
  Calendar,
  MapPin,
  ArrowRight,
  MessageSquare,
  User,
  ExternalLink,
  ChevronLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Logo from '@/components/Logo';
import Footer from '@/components/Footer';

interface BlogPost {
  id: string;
  title: string;
  author_name: string;
  created_at: string;
  content: string;
  summary: string;
  cover_emoji: string;
  tags: string;
}

interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  category: string;
  register_url?: string;
}

interface HackathonSettings {
  is_live: boolean;
  event_name: string;
  registration_id_prefix: string;
  banner_url?: string;
  registration_open?: boolean;
  event_date?: string;
  event_location?: string;
  id?: string;
  max_team_size?: number;
  min_team_size?: number;
  qr_code_url?: string;
  registration_fee?: string;
}

const Index = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [isLoadingEvents, setIsLoadingEvents] = useState(true);
  const [hackathonSettings, setHackathonSettings] = useState<HackathonSettings | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const slides = [
    {
      type: 'image',
      title: "Exploring ideas at our latest Hackathon",
      caption: "Ignite 2026",
      image: "/Gallery/WhatsApp Image 2026-03-26 at 10.25.16 AM.jpeg"
    },
    {
      type: 'image',
      title: "Astryx",
      caption: "Tech",
      image: "/Gallery/IMG_2538.JPG"
    },
    {
      type: 'image',
      title: "Astryx CLub",
      caption: "Learning and growing together",
      image: "/Gallery/IMG_2612.JPG"
    },
    {
      type: 'image',
      title: "",
      caption: "",
      image: "/Gallery/IMG_3144.JPG"
    },
    {
      type: 'image',
      title: "Innovation Lab",
      caption: "Hackathon 2026",
      image: "/Gallery/IMG-20260315-WA0108.jpg.jpeg"
    },
    {
      type: 'image',
      title: "Astryx",
      caption: "SAMBHAV JAIN",
      image: "/Gallery/pic.png"
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  useEffect(() => {
    fetchPosts();
    fetchEvents();
    fetchHackathonSettings();
  }, []);

  const fetchHackathonSettings = async () => {
    try {
      const { data } = await supabase.from('hackathon_settings').select('*').eq('id', 'current_event').single();
      if (data) setHackathonSettings(data);
    } catch (e) { 
      // Silent catch for initial load
    }
  };

  const fetchPosts = async () => {
    setIsLoadingPosts(true);
    try {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPosts(data || []);
    } catch (e) {
      // Silent
    } finally {
      setIsLoadingPosts(false);
    }
  };

  const fetchEvents = async () => {
    setIsLoadingEvents(true);
    try {
      const { data, error } = await supabase
        .from('hackathon_events')
        .select('*')
        .order('event_date', { ascending: true });

      if (error) throw error;
      if (data) {
        setEvents(data.map((ev) => ({
          id: ev.id,
          title: ev.title,
          description: ev.description,
          date: ev.event_date,
          location: ev.event_location,
          category: ev.is_active ? 'ACTIVE' : 'PLANNED'
        })));
      }
    } catch (e) {
      // Silent
    } finally {
      setIsLoadingEvents(false);
    }
  };

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  return (
    <div className="min-h-screen bg-[#020202] text-foreground font-body selection:bg-primary/30 scroll-smooth overflow-x-hidden">
      {/* ── ULTIMATE MOBILE NAVIGATION SYSTEM ── */}
      <button 
        onClick={toggleMenu}
        className="lg:hidden fixed top-5 right-5 z-[1000] w-12 h-12 flex items-center justify-center rounded-xl bg-white/5 border border-white/10 text-white backdrop-blur-xl active:scale-90 transition-all"
        aria-label="Toggle Menu"
      >
        {isMenuOpen ? <X size={24} className="text-primary" /> : <Menu size={24} />}
      </button>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-0 z-[900] bg-background md:hidden flex flex-col overflow-y-auto overflow-x-hidden"
          >
            {/* Background HUD */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
              <div className="absolute inset-0 grid-bg-premium"></div>
              <div className="absolute top-0 right-0 w-[80%] aspect-square bg-primary/5 rounded-full blur-[100px]"></div>
            </div>

            <div className="relative z-10 flex flex-col min-h-full p-8 pt-24 pb-12">
              <div className="space-y-2 mb-12">
                <div className="flex items-center gap-4">
                  <div className="w-8 h-[1px] bg-primary"></div>
                  <div className="text-[10px] font-black text-primary uppercase tracking-[0.5em]">System_Navigation</div>
                </div>
              </div>

              <nav className="flex flex-col gap-8 mb-12">
                {[
                  { label: 'Intelligence // About', to: '/#about' },
                  { label: 'Operations // Events', to: '/#events' },
                  { label: 'Archives // Blog', to: '/#blog' },
                  { label: 'Visuals // Gallery', to: SECURE_ROUTES.GALLERY },
                  { label: 'Syndicate // Members', to: SECURE_ROUTES.MEMBERS },
                  { label: 'Enrollment // Join', to: SECURE_ROUTES.JOIN }
                ].map((link, i) => (
                  <motion.div
                    key={link.to}
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + (i * 0.05) }}
                  >
                    <Link 
                      to={link.to} 
                      onClick={toggleMenu}
                      className="text-4xl font-black uppercase tracking-tighter text-white hover:text-primary transition-all flex items-center gap-6 group"
                    >
                      <span className="text-primary/20 text-xs font-mono">0{i+1}</span>
                      {link.label.split(' // ')[1]}
                    </Link>
                  </motion.div>
                ))}
              </nav>

              <div className="mt-auto space-y-6 pt-8 border-t border-white/5">
                <div className="grid grid-cols-2 gap-4">
                  <Link 
                    to={SECURE_ROUTES.HACKATHON_LOGIN} 
                    onClick={toggleMenu}
                    className="flex flex-col items-center justify-center gap-2 py-6 border border-white/10 rounded-2xl bg-white/5"
                  >
                    <span className="text-[10px] font-black uppercase tracking-widest text-white">Team Login</span>
                  </Link>
                  <Link 
                    to={SECURE_ROUTES.MEMBER_LOGIN} 
                    onClick={toggleMenu}
                    className="flex flex-col items-center justify-center gap-2 py-6 bg-primary text-background rounded-2xl"
                  >
                    <span className="text-[10px] font-black uppercase tracking-widest">Member Login</span>
                  </Link>
                </div>
                <div className="text-center">
                  <span className="text-[7px] font-black text-white/10 uppercase tracking-[0.5em]">Nexus Tactical OS v.1.0</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* ── CINEMATIC 3D SPACE BACKGROUND ── */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        {/* Deep Space Base */}
        <div className="absolute inset-0 bg-[#020202]"></div>

        {/* Distant Starfield (Base Layer) */}
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage: 'radial-gradient(0.5px 0.5px at 100px 100px, white, transparent), radial-gradient(0.5px 0.5px at 500px 300px, white, transparent)',
          backgroundSize: '1200px 1200px'
        }}></div>

        {/* Parallax Star Layers */}
        <motion.div
          style={{
            x: (mousePos.x - (typeof window !== 'undefined' ? window.innerWidth : 0) / 2) * 0.03,
            y: (mousePos.y - (typeof window !== 'undefined' ? window.innerHeight : 0) / 2) * 0.03,
            rotate: (mousePos.x - (typeof window !== 'undefined' ? window.innerWidth : 0) / 2) * 0.005,
            willChange: 'transform'
          }}
          className="absolute inset-[-15%] z-0"
        >
          {/* Layer 1: Dense Base Stars */}
          <div className="absolute inset-0 opacity-40" style={{
            backgroundImage: 'radial-gradient(1px 1px at 20px 30px, white, transparent), radial-gradient(1px 1px at 150px 150px, white, transparent), radial-gradient(1px 1px at 300px 100px, white, transparent)',
            backgroundSize: '400px 400px'
          }}></div>
          {/* Layer 2: Medium Clusters */}
          <div className="absolute inset-0 opacity-60" style={{
            backgroundImage: 'radial-gradient(1.5px 1.5px at 100px 100px, white, transparent), radial-gradient(2px 2px at 350px 200px, white, transparent), radial-gradient(1.5px 1.5px at 180px 450px, white, transparent)',
            backgroundSize: '600px 600px',
            filter: 'drop-shadow(0 0 2px white)'
          }}></div>
          {/* Layer 3: Rare Bright Stars */}
          <div className="absolute inset-0 opacity-80" style={{
            backgroundImage: 'radial-gradient(2.5px 2.5px at 50px 400px, white, transparent), radial-gradient(3px 3px at 500px 500px, white, transparent)',
            backgroundSize: '1000px 1000px',
            filter: 'drop-shadow(0 0 5px white)'
          }}></div>
        </motion.div>

        {/* GALAXY CORE GLOW */}
        <motion.div
          animate={{ opacity: [0.3, 0.5, 0.3], scale: [1, 1.1, 1] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          style={{ willChange: 'transform, opacity' }}
          className="absolute top-[20%] left-[30%] w-[40%] h-[40%] bg-primary/30 rounded-[100%] blur-[120px] rotate-[35deg] z-0"
        ></motion.div>

        {/* SHOOTING STARS */}
        {[...Array(3)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ x: "-100%", y: "20%", opacity: 0 }}
            animate={{
              x: ["0%", "200%"],
              y: ["0%", "150%"],
              opacity: [0, 1, 0]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              delay: i * 4,
              ease: "easeOut"
            }}
            style={{ willChange: 'transform, opacity' }}
            className="absolute top-0 left-0 w-[150px] h-[1px] bg-gradient-to-r from-transparent via-white to-transparent rotate-[35deg] z-0"
          ></motion.div>
        ))}

        {/* GALAXY BANDS & NEBULAS */}
        <motion.div
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 300, repeat: Infinity, ease: "linear" }}
          style={{ willChange: 'transform' }}
          className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] z-0 opacity-30"
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[40%] bg-primary/20 blur-[120px] rotate-[25deg] rounded-[100%]"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[100%] h-[30%] bg-accent/20 blur-[150px] rotate-[-15deg] rounded-[100%]"></div>
        </motion.div>

        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.2, 0.1] }}
          transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
          style={{ willChange: 'transform, opacity' }}
          className="absolute top-[20%] left-[10%] w-[80%] h-[30%] bg-primary/15 rounded-full blur-[150px] rotate-[-20deg] z-0"
        ></motion.div>

        <motion.div
          animate={{ x: [-20, 20, -20], y: [-20, 20, -20] }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          style={{ willChange: 'transform' }}
          className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(195,100,50,0.05)_0%,transparent_70%)] z-0"
        ></motion.div>

        <div className="absolute inset-0 grid-bg-premium opacity-5"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#020202_90%)]"></div>
      </div>

      {/* ── MOUSE GLOW ── */}
      <div
        className="fixed inset-0 z-[1] pointer-events-none opacity-40 transition-opacity duration-1000"
        style={{
          background: `radial-gradient(circle 800px at ${mousePos.x}px ${mousePos.y}px, rgba(195, 100, 50, 0.1), transparent 80%)`
        }}
      />

      {/* ── NAVBAR ── */}
      <nav className="fixed top-0 left-0 right-0 z-[600] border-b border-white/5 bg-background/10 backdrop-blur-xl h-20 md:h-24">
        <div className="max-w-[1600px] mx-auto px-6 md:px-16 h-full flex items-center justify-between relative">
          {/* LEFT: LOGO */}
          <Link to="/" className="relative z-10">
            <Logo />
          </Link>

          {/* CENTER: NAVIGATION LINKS */}
          <div className="hidden lg:flex items-center gap-10 absolute left-1/2 -translate-x-1/2 z-10">
            {['about', 'events', 'blog', 'gallery', 'members'].map((item) => (
              <Link
                key={item}
                to={item === 'gallery' ? SECURE_ROUTES.GALLERY : item === 'members' ? SECURE_ROUTES.MEMBERS : `/#${item}`}
                className="text-[12px] font-black uppercase tracking-[0.2em] text-white/70 hover:text-primary transition-all relative group"
              >
                {item}
                <span className="absolute -bottom-1 left-0 w-0 h-[1px] bg-primary transition-all group-hover:w-full"></span>
              </Link>
            ))}
            <Link to={SECURE_ROUTES.JOIN} className="text-[12px] font-black uppercase tracking-[0.2em] text-white/70 hover:text-primary transition-colors">Join</Link>
          </div>
          {/* RIGHT: LOGIN PROTOCOLS */}
          <div className="hidden lg:flex items-center gap-4 relative z-20 ml-auto">
            <Link to={SECURE_ROUTES.HACKATHON_LOGIN} className="px-8 py-3 text-[11px] font-black uppercase tracking-[0.2em] border border-white/10 rounded-xl hover:bg-white/5 hover:border-white/30 transition-all text-white/60 hover:text-white">
              Team Login
            </Link>
            <Link to={SECURE_ROUTES.MEMBER_LOGIN} className="px-8 py-3 text-[11px] font-black uppercase tracking-[0.2em] bg-primary text-background rounded-xl shadow-[0_0_30px_rgba(195,100,50,0.3)] hover:scale-105 transition-all">
              Member Login
            </Link>
          </div>

          {/* Mobile Toggle Placeholder */}
          <div className="lg:hidden ml-auto"></div>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section id="hero" className="relative min-h-screen flex items-center justify-center text-center overflow-hidden pt-32 pb-20">
        {/* SCANNER BEAM ANIMATION */}
        <motion.div
          animate={{ y: ["0%", "100%", "0%"] }}
          transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
          className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent z-[5] blur-sm"
        ></motion.div>
        <motion.div
          animate={{ y: ["0%", "100%", "0%"] }}
          transition={{ duration: 8, repeat: Infinity, ease: "linear", delay: 4 }}
          className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-primary/20 to-transparent z-[5] blur-md"
        ></motion.div>

        <div className="relative z-10 max-w-6xl px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-3 px-5 py-2 rounded-full border border-white/10 bg-white/5 backdrop-blur-md text-[10px] font-black uppercase tracking-[0.4em] text-primary mb-12"
          >
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse-glow shadow-[0_0_10px_rgba(195,100,50,1)]"></span>
            TECHNICAL CLUB
          </motion.div>

          <motion.h1
            className="text-7xl md:text-[10rem] font-black tracking-tighter mb-8 leading-[0.9] flex flex-wrap justify-center overflow-hidden"
          >
            {["A", "S", "T", "R", "Y", "X"].map((char, i) => (
              <motion.span
                key={i}
                initial={{ y: "100%", opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{
                  delay: 0.2 + (i * 0.1),
                  duration: 0.8,
                  ease: [0.16, 1, 0.3, 1]
                }}
                className={i > 2 ? "gradient-text-premium" : "bg-clip-text text-transparent bg-gradient-to-b from-white via-white to-white/20"}
              >
                {char}
              </motion.span>
            ))}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-lg md:text-2xl text-white/50 max-w-3xl mx-auto mb-16 leading-relaxed font-light"
          >
            Where code meets creativity. We build, break, and innovate — pushing the boundaries of technology one  <span className="text-white font-medium"> project at a time.</span>.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.6 }}
            className="flex flex-wrap justify-center gap-8"
          >
            <Link to={SECURE_ROUTES.JOIN} className="group relative px-10 py-5 bg-white text-background font-black rounded-2xl overflow-hidden hover:scale-105 transition-all duration-500 shadow-[0_20px_50px_rgba(255,255,255,0.1)]">
              <div className="absolute inset-0 bg-primary translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
              <span className="relative z-10 flex items-center gap-3 uppercase tracking-widest text-[13px]">
                <Rocket size={20} />
                Join Club
                <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>

            <Link to="/#events" className="group px-10 py-5 border border-white/10 rounded-2xl hover:bg-white/5 hover:border-white/30 transition-all duration-500">
              <span className="flex items-center gap-3 uppercase tracking-widest text-[13px] text-white/70">
                Explore Events
                <ArrowRight size={20} className="opacity-0 group-hover:opacity-100 group-hover:translate-x-2 transition-all" />
              </span>
            </Link>
          </motion.div>

          {/* Floating Stats */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="mt-20 md:mt-32 grid grid-cols-3 gap-4 md:gap-12 max-w-2xl mx-auto"
          >
            {[
              { label: 'Operatives', value: '50+' },
              { label: 'Deployments', value: '5+' },
              { label: 'Prototypes', value: '2+' }
            ].map((stat, i) => (
              <div key={i} className="relative">
                <div className="text-2xl md:text-5xl font-black text-white mb-2">{stat.value}</div>
                <div className="text-[8px] md:text-[10px] text-primary font-black uppercase tracking-[0.3em] opacity-60">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Scroll Indicator */}
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute bottom-10 left-1/2 -translate-x-1/2 w-6 h-10 border-2 border-white/20 rounded-full flex justify-center p-1"
        >
          <div className="w-1 h-2 bg-primary rounded-full"></div>
        </motion.div>
      </section>

      {/* ── ABOUT ── */}
      <section id="about" className="py-32 px-6 relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-24">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              className="text-5xl md:text-7xl font-black mb-6 tracking-tighter"
            >
              What is<span className="gradient-text-premium"> Astryx?</span>
            </motion.h2>
            <p className="text-white/50 text-xl max-w-2xl mx-auto font-light">A community-driven technical club fueled by curiosity and a passion for building.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-32">
            {[
              { icon: <Code2 size={28} />, title: "Construct", desc: "Hands-on workshops and hackathons to sharpen your dev skills across web, mobile, and systems." },
              { icon: <Cpu size={28} />, title: "Ascend", desc: "Deep-dive sessions on AI/ML, cybersecurity, cloud computing, and emerging technologies." },
              { icon: <Rocket size={28} />, title: "Accelerate", desc: "Collaborative projects that solve real problems and push creative boundaries." },
              { icon: <Users size={28} />, title: "Connect", desc: "A vibrant community of developers, designers, and tech enthusiasts who lift each other up." }
            ].map((pillar, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1, duration: 0.7, ease: "easeOut" }}
                whileHover={{ y: -10, scale: 1.02 }}
                className="glass-card p-10 rounded-[2.5rem] group relative overflow-hidden transition-all duration-500"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center text-primary mb-8 group-hover:scale-110 group-hover:bg-primary group-hover:text-background transition-all duration-500">
                  {pillar.icon}
                </div>
                <h3 className="text-2xl font-black mb-4 uppercase tracking-tighter">{pillar.title}</h3>
                <p className="text-white/40 text-sm leading-relaxed font-light">{pillar.desc}</p>
              </motion.div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-20 items-center">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
            >
              <div className="flex items-center gap-4 mb-10">
                <div className="w-12 h-[1px] bg-primary"></div>
                <h3 className="text-3xl font-black uppercase tracking-[0.2em] text-white">Milestones</h3>
              </div>
              <div className="space-y-8">
                {[
                  { icon: <Trophy size={24} />, title: "IGNITE HACKATHON 2026", desc: "Secured Apex position among 500+ global intelligence units." },
                  { icon: <Users size={24} />, title: "Global Operative Network", desc: "Over 500 active members contributing to the core infrastructure." }
                ].map((item, i) => (
                  <div key={i} className="glass-card p-8 rounded-3xl flex items-center gap-8 group">
                    <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0 group-hover:bg-primary group-hover:text-background transition-all duration-500 shadow-[0_0_20px_rgba(195,100,50,0)] group-hover:shadow-[0_0_30px_rgba(195,100,50,0.4)]">
                      {item.icon}
                    </div>
                    <div>
                      <h4 className="text-xl font-black mb-1 text-white">{item.title}</h4>
                      <p className="text-white/40 text-sm font-light">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Premium Slider */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              className="relative group rounded-[3rem] border border-white/10 overflow-hidden aspect-[4/3] shadow-[0_50px_100px_rgba(0,0,0,0.5)] bg-card"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentSlide}
                  initial={{ opacity: 0, scale: 1.1 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.7 }}
                  className="absolute inset-0"
                >
                  {slides[currentSlide].type === 'image' ? (
                    <div className="relative w-full h-full group/img">
                      <img
                        src={slides[currentSlide].image}
                        alt={slides[currentSlide].title}
                        className="w-full h-full object-cover transition-all duration-1000"
                      />
                      <div className="absolute inset-0 bg-primary/20 opacity-0 group-hover/img:opacity-100 transition-opacity duration-700"></div>
                    </div>
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-background via-primary/10 to-accent/10 flex items-center justify-center">
                      <Trophy size={80} className="text-primary opacity-20" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent opacity-90"></div>
                  <div className="absolute bottom-12 left-12 right-12">
                    <div className="flex items-center gap-3 text-primary mb-4">
                      <div className="w-8 h-[1px] bg-primary"></div>
                      <span className="text-[10px] font-black uppercase tracking-[0.4em]">{slides[currentSlide].caption || "AST-DATA-LOG"}</span>
                    </div>
                    <h4 className="text-3xl font-black text-white tracking-tighter">{slides[currentSlide].title}</h4>
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="absolute bottom-6 left-12 z-30 flex gap-3">
                {slides.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentSlide(i)}
                    className={`h-1 rounded-full transition-all duration-500 ${currentSlide === i ? 'w-12 bg-primary' : 'w-4 bg-white/20 hover:bg-white/40'}`}
                  />
                ))}
              </div>

              <div className="absolute right-12 bottom-6 flex gap-4">
                <button
                  onClick={() => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length)}
                  className="w-12 h-12 rounded-full glass-panel flex items-center justify-center text-white hover:bg-white hover:text-background transition-all"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  onClick={() => setCurrentSlide((prev) => (prev + 1) % slides.length)}
                  className="w-12 h-12 rounded-full glass-panel flex items-center justify-center text-white hover:bg-white hover:text-background transition-all"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── EVENTS ── */}
      <section id="events" className="py-32 px-6 relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>

        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-24">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              className="text-5xl md:text-7xl font-black mb-6 tracking-tighter"
            >
              Upcoming <span className="gradient-text-premium">Events</span>
            </motion.h2>
            <p className="text-white/50 text-xl font-light">Level up with our workshops, hackathons, and competitions.</p>
          </div>

          <div className="grid gap-6 max-w-5xl mx-auto">
            {isLoadingEvents ? (
              <div className="py-32 text-center text-primary animate-pulse font-mono tracking-widest uppercase text-xs">Synchronizing Event Stream...</div>
            ) : events.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                className="glass-card p-12 rounded-[3rem] group relative overflow-hidden flex flex-col md:flex-row md:items-center gap-10"
              >
                {hackathonSettings?.banner_url && (
                  <div className="absolute inset-0 transition-all duration-1000 pointer-events-none overflow-hidden">
                    <img src={hackathonSettings.banner_url} alt="" className="w-full h-full object-cover opacity-10 group-hover:opacity-30 transition-all duration-1000" />
                    <div className="absolute inset-0 bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>
                  </div>
                )}
                <div className="flex-1 relative z-10">
                  <div className="flex items-center gap-4 mb-6">
                    <h3 className="text-3xl font-black tracking-tighter text-white">{hackathonSettings?.event_name || 'IGNITE 2026'}</h3>
                    <span className="px-4 py-1 text-[10px] font-black uppercase tracking-widest border border-primary bg-primary/10 text-primary rounded-full shadow-[0_0_15px_rgba(195,100,50,0.3)]">
                      {hackathonSettings?.registration_open ? 'Protocol Active' : 'Access Restricted'}
                    </span>
                  </div>
                  <p className="text-white/40 text-lg mb-8 font-light leading-relaxed">The ultimate 48-hour endurance test for builders and visionaries.</p>
                  <div className="flex flex-wrap gap-8 text-[11px] text-white/60 font-black uppercase tracking-widest">
                    <span className="flex items-center gap-2.5"><Calendar size={16} className="text-primary" /> {hackathonSettings?.event_date || 'APR 19–20, 2026'}</span>
                    <span className="flex items-center gap-2.5"><MapPin size={16} className="text-primary" /> {hackathonSettings?.event_location || 'CENTRAL HUB'}</span>
                  </div>
                </div>
                <Link to="/hackathon-register" className={`relative z-10 px-10 py-5 bg-white text-background font-black rounded-2xl hover:bg-primary transition-all duration-500 flex items-center justify-center gap-3 uppercase tracking-widest text-[13px] ${!hackathonSettings?.registration_open && hackathonSettings ? 'opacity-30 pointer-events-none' : ''}`}>
                  {hackathonSettings?.registration_open || !hackathonSettings ? 'Engage' : 'Closed'} <ArrowRight size={18} />
                </Link>
              </motion.div>
            ) : (
              events.map((ev, i) => (
                <motion.div
                  key={ev.id}
                  initial={{ opacity: 0, x: i % 2 === 0 ? -30 : 30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  className="glass-card p-10 rounded-[2.5rem] flex flex-col md:flex-row md:items-center gap-10 group"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-4 mb-4">
                      <h3 className="text-2xl font-black text-white tracking-tighter">{ev.title}</h3>
                      <span className="px-3 py-1 text-[9px] font-black uppercase tracking-widest border border-white/10 bg-white/5 text-white/60 rounded-full">{ev.category}</span>
                    </div>
                    <p className="text-white/40 text-sm mb-8 font-light leading-relaxed">{ev.description}</p>
                    <div className="flex flex-wrap gap-8 text-[10px] text-white/50 font-black uppercase tracking-widest">
                      <span className="flex items-center gap-2"><Calendar size={14} className="text-primary" /> {ev.date}</span>
                      <span className="flex items-center gap-2"><MapPin size={14} className="text-primary" /> {ev.location}</span>
                    </div>
                  </div>
                  {ev.register_url ? (
                    <a
                      href={ev.register_url}
                      target={ev.register_url.startsWith('http') ? "_blank" : "_self"}
                      rel="noreferrer"
                      className="px-10 py-5 bg-white text-background font-black rounded-2xl hover:bg-primary transition-all duration-500 flex items-center justify-center gap-3 uppercase tracking-widest text-[12px]"
                    >
                      Initialize <ArrowRight size={18} />
                    </a>
                  ) : (
                    <button className="px-10 py-5 border border-white/10 rounded-2xl text-white font-black uppercase tracking-widest text-[12px] hover:bg-white/5 transition-all">
                      Reserve
                    </button>
                  )}
                </motion.div>
              ))
            )}

            <div className="text-center py-16 text-white/20 font-black uppercase tracking-[0.4em] text-[10px] border border-dashed border-white/10 rounded-[3rem]">
              Waiting for incoming data...
            </div>
          </div>
        </div>
      </section>

      {/* ── BLOG ── */}
      <section id="blog" className="py-32 px-6 relative">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap items-end justify-between gap-10 mb-24">
            <div className="max-w-xl">
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                className="text-5xl md:text-7xl font-black mb-6 tracking-tighter"
              >
                Community <span className="gradient-text-premium">Blog</span>
              </motion.h2>
              <p className="text-white/50 text-xl font-light">Insights from the edge of innovation. Verified intelligence.</p>
            </div>
            <button onClick={fetchPosts} className="text-[10px] font-black uppercase tracking-[0.3em] text-primary hover:text-white transition-colors border-b border-primary/20 pb-1">Refresh Feed</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {isLoadingPosts ? (
              [1, 2, 3].map((i) => (
                <div key={i} className="h-[400px] bg-white/5 border border-white/10 rounded-[2.5rem] animate-pulse"></div>
              ))
            ) : posts.length === 0 ? (
              <div className="col-span-full py-32 text-center glass-card rounded-[3rem]">
                <MessageSquare size={64} className="mx-auto mb-8 opacity-10 text-primary" />
                <p className="font-black uppercase tracking-[0.4em] text-[10px] text-white/30">Archive empty. Stand by for transmission.</p>
              </div>
            ) : (
              posts.map((post, i) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  onClick={() => setSelectedPost(post)}
                  className="glass-card p-10 rounded-[2.5rem] cursor-pointer group flex flex-col hover:bg-white/[0.05] transition-all duration-700"
                >
                  <div className="flex items-center justify-between mb-10">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                        <User size={14} />
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-widest text-white/60">{post.author_name}</span>
                    </div>
                    <span className="text-[10px] text-white/30 font-mono">{new Date(post.created_at).toLocaleDateString()}</span>
                  </div>

                  <div className="text-6xl mb-8 group-hover:scale-110 group-hover:rotate-6 transition-all duration-700 origin-left">{post.cover_emoji || '📝'}</div>

                  <h3 className="text-2xl font-black mb-4 group-hover:text-primary transition-colors line-clamp-2 tracking-tighter leading-tight">{post.title}</h3>
                  <p className="text-white/40 text-sm leading-relaxed font-light line-clamp-3 mb-10 flex-1">{post.summary || 'Click to decode the full intelligence report.'}</p>

                  <div className="flex flex-wrap gap-2 mb-10">
                    {post.tags?.split(',').map((tag, i) => (
                      <span key={i} className="px-3 py-1 rounded-full bg-white/5 text-[9px] font-black uppercase tracking-widest text-white/40 border border-white/5">
                        {tag.trim()}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-3 text-primary text-[11px] font-black uppercase tracking-[0.2em] group-hover:gap-5 transition-all duration-700">
                    Read Report <ArrowRight size={16} />
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* ── POST MODAL ── */}
      <AnimatePresence>
        {selectedPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-background/90 backdrop-blur-3xl overflow-y-auto px-6 py-20 flex justify-center"
            onClick={() => setSelectedPost(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 50, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="max-w-4xl w-full bg-card border border-white/10 rounded-[3rem] p-12 md:p-20 relative shadow-[0_50px_100px_rgba(0,0,0,0.8)]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setSelectedPost(null)}
                className="absolute top-10 right-10 w-12 h-12 rounded-full glass-panel flex items-center justify-center text-white hover:bg-primary hover:text-background transition-all duration-500"
              >
                <X size={24} />
              </button>

              <div className="text-8xl mb-12 animate-float transition-all duration-1000">{selectedPost.cover_emoji || '📝'}</div>
              <h2 className="text-4xl md:text-6xl font-black mb-10 tracking-tighter leading-tight text-white">{selectedPost.title}</h2>

              <div className="flex items-center gap-10 mb-16 pb-10 border-b border-white/5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                    <User size={18} />
                  </div>
                  <span className="font-black uppercase tracking-widest text-sm text-white">{selectedPost.author_name}</span>
                </div>
                <div className="text-sm text-white/30 font-mono">{new Date(selectedPost.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
              </div>

              <div
                className="prose prose-invert max-w-none text-white/60 leading-relaxed text-xl font-light selection:bg-primary/20"
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(selectedPost.content) }}
              ></div>

              <div className="mt-20 pt-10 border-t border-white/5 flex flex-wrap gap-3">
                {selectedPost.tags?.split(',').map((tag, i) => (
                  <span key={i} className="px-5 py-2 rounded-full bg-primary/5 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest">
                    #{tag.trim()}
                  </span>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── JOIN CTA ── */}
      <section id="join" className="py-40 px-6 relative">
        <div className="absolute inset-0 grid-bg-premium opacity-20"></div>
        <div className="max-w-6xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            className="glass-panel rounded-[4rem] p-16 md:p-32 text-center relative overflow-hidden group premium-blur"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10 opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>

            <motion.div
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 10, repeat: Infinity }}
              className="w-24 h-24 bg-white/5 rounded-3xl flex items-center justify-center mx-auto mb-12 text-primary group-hover:bg-primary group-hover:text-background transition-all duration-700 shadow-[0_0_50px_rgba(195,100,50,0)] group-hover:shadow-[0_0_50px_rgba(195,100,50,0.5)]"
            >
              <Rocket size={48} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform duration-700" />
            </motion.div>

            <h2 className="text-5xl md:text-8xl font-black mb-10 tracking-tighter">Ready for <span className="gradient-text-premium">Lift-off</span>?</h2>
            <p className="text-white/40 text-xl max-w-2xl mx-auto mb-16 leading-relaxed font-light">
              The next technological epoch is being written here. Secure your place in the syndicate and start building the future.
            </p>

            <Link to="/join" className="group relative inline-flex items-center gap-4 px-16 py-6 bg-white text-background font-black rounded-3xl overflow-hidden hover:scale-105 transition-all duration-500 shadow-[0_30px_60px_rgba(255,255,255,0.1)]">
              <div className="absolute inset-0 bg-primary translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
              <span className="relative z-10 uppercase tracking-[0.2em] text-sm flex items-center gap-3">
                Join the Club <ChevronRight size={20} />
              </span>
            </Link>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Index;
