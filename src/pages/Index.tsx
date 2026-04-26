import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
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
import heroBg from '../assets/hero-bg.jpg';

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

const Index = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [isLoadingEvents, setIsLoadingEvents] = useState(true);
  const [hackathonSettings, setHackathonSettings] = useState<any>(null);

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
    } catch (e) {}
  };

  const fetchPosts = async () => {
    setIsLoadingPosts(true);
    try {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setPosts((data as any) || []);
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
        .from('events')
        .select('*')
        .order('sort_date', { ascending: true });
      
      if (error) throw error;
      setEvents((data as any) || []);
    } catch (e) {
      // Silent
    } finally {
      setIsLoadingEvents(false);
    }
  };

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  return (
    <div className="min-h-screen bg-background text-foreground font-display selection:bg-primary/30 scroll-smooth">
      {/* ── NAVBAR ── */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="text-xl font-mono font-bold tracking-widest text-primary text-glow">
            ASTRYX
          </Link>
          
          <div className="hidden md:flex items-center gap-8">
            <a href="#about" className="text-sm font-mono text-muted-foreground hover:text-primary transition-colors">About</a>
            <a href="#events" className="text-sm font-mono text-muted-foreground hover:text-primary transition-colors">Events</a>
            <a href="#blog" className="text-sm font-mono text-muted-foreground hover:text-primary transition-colors">Blog</a>
            <Link to="/members" className="text-sm font-mono text-muted-foreground hover:text-primary transition-colors">Members</Link>
            <Link to="/gallery" className="text-sm font-mono text-muted-foreground hover:text-primary transition-colors">Gallery</Link>
            <Link to="/join" className="text-sm font-mono text-muted-foreground hover:text-primary transition-colors">Join</Link>
            <Link to="/hackathon-login" className="px-4 py-1.5 text-xs font-semibold border border-border rounded-md hover:border-primary/50 transition-colors">Team Login</Link>
            <Link to="/member-login" className="px-4 py-1.5 text-xs font-semibold bg-primary text-primary-foreground rounded-md shadow-[0_0_15px_rgba(175,85,50,0.4)] hover:shadow-[0_0_25px_rgba(175,85,50,0.6)] transition-all">Member Login</Link>
          </div>

          <button className="md:hidden text-foreground" onClick={toggleMenu}>
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden border-t border-border bg-background/95 backdrop-blur-xl overflow-hidden"
            >
              <div className="px-6 py-4 flex flex-col gap-3 font-mono text-sm uppercase">
                <a href="#about" onClick={toggleMenu} className="py-2 text-muted-foreground hover:text-primary">About</a>
                <a href="#events" onClick={toggleMenu} className="py-2 text-muted-foreground hover:text-primary">Events</a>
                <a href="#blog" onClick={toggleMenu} className="py-2 text-muted-foreground hover:text-primary">Blog</a>
                <Link to="/members" onClick={toggleMenu} className="py-2 text-muted-foreground hover:text-primary">Members</Link>
                <Link to="/gallery" onClick={toggleMenu} className="py-2 text-muted-foreground hover:text-primary">Gallery</Link>
                <Link to="/join" onClick={toggleMenu} className="py-2 text-muted-foreground hover:text-primary">Join Club</Link>
                <Link to="/hackathon-login" onClick={toggleMenu} className="mt-2 py-2 text-center border border-border rounded-md">Team Login</Link>
                <Link to="/member-login" onClick={toggleMenu} className="py-2 text-center bg-primary text-primary-foreground rounded-md shadow-lg">Member Login</Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* ── HERO ── */}
      <section id="hero" className="relative h-screen flex items-center justify-center text-center overflow-hidden pt-20">
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-[0.28]"
          style={{ backgroundImage: `url(${heroBg})` }}
        ></div>
        <div className="absolute inset-0 grid-bg opacity-30"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-background/50 via-background/80 to-background"></div>

        <div className="relative z-10 max-w-4xl px-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/5 font-mono text-xs text-primary mb-8"
          >
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
            TECHNICAL CLUB
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="text-6xl md:text-8xl font-extrabold tracking-tight mb-6 text-primary text-glow uppercase"
          >
            ASTRYX
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Where code meets creativity. We build, break, and innovate — pushing the boundaries of technology one project at a time.
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="flex flex-wrap justify-center gap-4"
          >
            <Link to="/join" className="group flex items-center gap-2 px-8 py-3.5 bg-primary text-primary-foreground font-bold rounded-md shadow-[0_0_20px_rgba(175,85,50,0.4)] hover:shadow-[0_0_30px_rgba(175,85,50,0.6)] hover:-translate-y-0.5 transition-all">
              <Rocket size={18} />
              Join the Club
              <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </Link>
            <a href="#events" className="px-8 py-3.5 border border-primary/40 text-primary font-bold rounded-md hover:bg-primary/10 transition-colors">
              Explore Events
            </a>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="mt-20 grid grid-cols-3 gap-8 max-w-md mx-auto"
          >
            <div>
              <div className="text-3xl font-mono font-bold text-primary">150+</div>
              <div className="text-xs text-muted-foreground mt-1 uppercase tracking-wider">Members</div>
            </div>
            <div>
              <div className="text-3xl font-mono font-bold text-primary">40+</div>
              <div className="text-xs text-muted-foreground mt-1 uppercase tracking-wider">Events</div>
            </div>
            <div>
              <div className="text-3xl font-mono font-bold text-primary">25+</div>
              <div className="text-xs text-muted-foreground mt-1 uppercase tracking-wider">Projects</div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── ABOUT ── */}
      <section id="about" className="py-24 px-6 border-b border-border">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              What is <span className="gradient-text">Astryx</span>?
            </h2>
            <p className="text-muted-foreground text-lg">A community-driven technical club fueled by curiosity and a passion for building.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
            {[
              { icon: <Code2 size={24} />, title: "Build", desc: "Hands-on workshops and hackathons to sharpen your dev skills across web, mobile, and systems." },
              { icon: <Cpu size={24} />, title: "Learn", desc: "Deep-dive sessions on AI/ML, cybersecurity, cloud computing, and emerging technologies." },
              { icon: <Rocket size={24} />, title: "Innovate", desc: "Collaborative projects that solve real problems and push creative boundaries." },
              { icon: <Users size={24} />, title: "Connect", desc: "A vibrant community of developers, designers, and tech enthusiasts who lift each other up." }
            ].map((pillar, i) => (
              <div key={i} className="p-8 rounded-2xl bg-card border border-border hover:border-primary/40 hover:shadow-2xl hover:shadow-primary/5 hover:-translate-y-1 transition-all group">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-6 group-hover:bg-primary/20 transition-colors">
                  {pillar.icon}
                </div>
                <h3 className="text-xl font-mono font-bold mb-3 uppercase tracking-tight">{pillar.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{pillar.desc}</p>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="flex items-center gap-3 mb-8">
                <Trophy size={32} className="text-primary" />
                <h3 className="text-2xl font-mono font-bold uppercase">Our Achievements</h3>
              </div>
              <div className="space-y-4">
                <div className="p-6 rounded-2xl bg-card border border-primary/20 hover:border-primary/40 transition-colors flex items-center gap-5">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    <Trophy size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold">IGNITE HACKATHON 2026</h4>
                    <p className="text-sm text-muted-foreground">1st place out of 500+ teams at TechFest national finals.</p>
                  </div>
                </div>
                <div className="p-6 rounded-2xl bg-card border border-primary/20 hover:border-primary/40 transition-colors flex items-center gap-5">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    <Users size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold">500+ Active Members</h4>
                    <p className="text-sm text-muted-foreground">A massive, growing community of passionate developers and builders.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Slider */}
            <div className="relative group rounded-2xl border border-border overflow-hidden aspect-[16/9] shadow-2xl bg-card">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentSlide}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5 }}
                  className="absolute inset-0"
                >
                  {slides[currentSlide].type === 'image' ? (
                    <img 
                      src={slides[currentSlide].image} 
                      alt={slides[currentSlide].title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-background via-primary/20 to-accent/20 flex items-center justify-center">
                      <Trophy size={64} className="text-primary opacity-50" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
                  <div className="absolute bottom-8 left-8 right-8">
                    <div className="flex items-center gap-2 text-primary mb-2">
                      <Terminal size={16} />
                      <span className="text-[10px] font-mono font-bold uppercase tracking-widest">{slides[currentSlide].caption}</span>
                    </div>
                    <h4 className="text-xl font-bold">{slides[currentSlide].title}</h4>
                  </div>
                </motion.div>
              </AnimatePresence>
              
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex gap-2">
                {slides.map((_, i) => (
                  <button 
                    key={i} 
                    onClick={() => setCurrentSlide(i)}
                    className={`h-1.5 rounded-full transition-all ${currentSlide === i ? 'w-8 bg-primary' : 'w-2 bg-white/40 hover:bg-white/60'}`}
                  />
                ))}
              </div>

              <button 
                onClick={() => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length)}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/20 backdrop-blur-md border border-white/10 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ChevronLeft size={20} />
              </button>
              <button 
                onClick={() => setCurrentSlide((prev) => (prev + 1) % slides.length)}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/20 backdrop-blur-md border border-white/10 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── EVENTS ── */}
      <section id="events" className="py-24 px-6 bg-card/30 border-b border-border">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Upcoming <span className="gradient-text">Events</span></h2>
            <p className="text-muted-foreground text-lg">Level up with our workshops, hackathons, and competitions.</p>
          </div>

          <div className="space-y-4 max-w-4xl mx-auto">
            {isLoadingEvents ? (
              <div className="py-20 text-center text-muted-foreground animate-pulse font-mono">Loading events...</div>
            ) : events.length === 0 ? (
              <div className="p-6 md:p-8 rounded-2xl bg-card border border-border hover:border-primary/30 transition-all flex flex-col md:flex-row md:items-center gap-6 group relative overflow-hidden">
                {hackathonSettings?.banner_url && (
                  <div className="absolute inset-0 opacity-10 pointer-events-none">
                    <img src={hackathonSettings.banner_url} alt="" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="flex-1 relative z-10">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-xl font-bold">{hackathonSettings?.event_name || 'Hackathon 2026'}</h3>
                    <span className="px-3 py-1 text-[10px] font-mono font-bold uppercase border border-primary/20 bg-primary/10 text-primary rounded-full">
                      {hackathonSettings?.registration_open ? 'Upcoming' : 'Closed'}
                    </span>
                  </div>
                  <p className="text-muted-foreground text-sm mb-4">48-hour coding sprint. Build anything. Win prizes.</p>
                  <div className="flex flex-wrap gap-4 text-xs text-muted-foreground font-mono">
                    <span className="flex items-center gap-1.5"><Calendar size={14} className="text-primary" /> {hackathonSettings?.event_date || 'Apr 19–20, 2026'}</span>
                    <span className="flex items-center gap-1.5"><MapPin size={14} className="text-primary" /> {hackathonSettings?.event_location || 'Main Auditorium'}</span>
                  </div>
                </div>
                <Link to="/hackathon-register" className={`relative z-10 px-6 py-2.5 bg-primary text-primary-foreground font-bold rounded-md hover:shadow-xl hover:shadow-primary/20 transition-all flex items-center justify-center gap-2 group ${!hackathonSettings?.registration_open && hackathonSettings ? 'opacity-50 pointer-events-none' : ''}`}>
                  {hackathonSettings?.registration_open || !hackathonSettings ? 'Register' : 'Closed'} <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            ) : (
              events.map((ev) => (
                <div key={ev.id} className="p-6 md:p-8 rounded-2xl bg-card border border-border hover:border-primary/30 transition-all flex flex-col md:flex-row md:items-center gap-6 group">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-xl font-bold">{ev.title}</h3>
                      <span className="px-3 py-1 text-[10px] font-mono font-bold uppercase border border-primary/20 bg-primary/10 text-primary rounded-full">{ev.category}</span>
                    </div>
                    <p className="text-muted-foreground text-sm mb-4">{ev.description}</p>
                    <div className="flex flex-wrap gap-4 text-xs text-muted-foreground font-mono">
                      <span className="flex items-center gap-1.5"><Calendar size={14} className="text-primary" /> {ev.date}</span>
                      <span className="flex items-center gap-1.5"><MapPin size={14} className="text-primary" /> {ev.location}</span>
                    </div>
                  </div>
                  {ev.register_url ? (
                    <a 
                      href={ev.register_url} 
                      target={ev.register_url.startsWith('http') ? "_blank" : "_self"}
                      rel="noreferrer"
                      className="px-6 py-2.5 bg-primary text-primary-foreground font-bold rounded-md hover:shadow-xl hover:shadow-primary/20 transition-all flex items-center justify-center gap-2 group"
                    >
                      Register <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                    </a>
                  ) : (
                    <button className="px-6 py-2.5 border border-primary text-primary font-bold rounded-md hover:bg-primary/10 transition-all">
                      RSVP Now
                    </button>
                  )}
                </div>
              ))
            )}
            
            <div className="text-center py-10 text-muted-foreground font-mono text-sm border-2 border-dashed border-border rounded-2xl">
              More events coming soon...
            </div>
          </div>
        </div>
      </section>

      {/* ── BLOG ── */}
      <section id="blog" className="py-24 px-6 border-b border-border">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap items-end justify-between gap-6 mb-16">
            <div className="max-w-xl">
              <h2 className="text-4xl font-bold mb-4">Community <span className="gradient-text">Blog</span></h2>
              <p className="text-muted-foreground text-lg">Read insights, tutorials, and stories from our members.</p>
            </div>
            <button onClick={fetchPosts} className="text-xs font-mono text-primary hover:underline">Refresh Feed</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {isLoadingPosts ? (
              [1, 2, 3].map((i) => (
                <div key={i} className="h-64 bg-card border border-border rounded-2xl animate-pulse"></div>
              ))
            ) : posts.length === 0 ? (
              <div className="col-span-full py-20 text-center text-muted-foreground bg-card/50 border border-dashed border-border rounded-3xl">
                <MessageSquare size={48} className="mx-auto mb-4 opacity-20" />
                <p className="font-mono text-sm uppercase">No posts yet. Check back soon!</p>
              </div>
            ) : (
              posts.map((post) => (
                <motion.div 
                  key={post.id}
                  whileHover={{ y: -5 }}
                  onClick={() => setSelectedPost(post)}
                  className="p-8 rounded-2xl bg-card border border-border hover:border-primary/40 hover:shadow-2xl hover:shadow-primary/5 transition-all cursor-pointer group flex flex-col"
                >
                  <div className="flex items-center gap-3 mb-6">
                    <div className="px-2 py-1 rounded-md bg-primary/10 border border-primary/20 text-primary text-[10px] font-mono font-bold flex items-center gap-1.5">
                      <User size={10} />
                      {post.author_name}
                    </div>
                    <span className="text-[10px] text-muted-foreground font-mono">{new Date(post.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="text-4xl mb-4 group-hover:scale-110 transition-transform origin-left">{post.cover_emoji || '📝'}</div>
                  <h3 className="text-xl font-bold mb-3 group-hover:text-primary transition-colors line-clamp-2">{post.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed line-clamp-3 mb-6 flex-1">{post.summary || 'Click to read the full post.'}</p>
                  
                  <div className="flex flex-wrap gap-2 mb-6">
                    {post.tags?.split(',').map((tag, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-full bg-secondary text-[10px] text-muted-foreground border border-border">
                        {tag.trim()}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 text-primary text-xs font-bold group-hover:gap-3 transition-all">
                    Read Post <ArrowRight size={14} />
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
            className="fixed inset-0 z-[100] bg-background/95 backdrop-blur-2xl overflow-y-auto px-6 py-20"
            onClick={() => setSelectedPost(null)}
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="max-w-3xl mx-auto bg-card border border-border rounded-3xl p-8 md:p-12 relative shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button 
                onClick={() => setSelectedPost(null)}
                className="absolute top-6 right-6 w-10 h-10 rounded-full bg-secondary border border-border flex items-center justify-center text-foreground hover:bg-primary hover:text-black transition-all"
              >
                <X size={20} />
              </button>

              <div className="text-6xl mb-6">{selectedPost.cover_emoji || '📝'}</div>
              <h2 className="text-3xl md:text-4xl font-extrabold mb-6 leading-tight">{selectedPost.title}</h2>
              
              <div className="flex items-center gap-6 mb-10 pb-10 border-b border-border text-sm text-muted-foreground font-mono">
                <div className="flex items-center gap-2">
                  <User size={16} className="text-primary" />
                  <span className="font-bold text-foreground">{selectedPost.author_name}</span>
                </div>
                <div>{new Date(selectedPost.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
              </div>

              <div 
                className="prose prose-invert max-w-none text-muted-foreground leading-relaxed text-lg"
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(selectedPost.content) }}
              ></div>

              <div className="mt-12 pt-10 border-t border-border flex flex-wrap gap-2">
                {selectedPost.tags?.split(',').map((tag, i) => (
                  <span key={i} className="px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-mono">
                    #{tag.trim()}
                  </span>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── JOIN CTA ── */}
      <section id="join" className="py-24 px-6 relative overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-10"></div>
        <div className="max-w-5xl mx-auto relative z-10">
          <div className="bg-card border border-primary/20 rounded-3xl p-10 md:p-20 text-center relative overflow-hidden group">
            <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-10 text-primary">
              <Rocket size={40} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </div>
            <h2 className="text-4xl md:text-5xl font-extrabold mb-6 tracking-tight">Ready to <span className="text-primary text-glow">hack</span>?</h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto mb-10 leading-relaxed">
              Join Astryx and become part of a community that turns ideas into reality. No experience required — just curiosity.
            </p>
            <Link to="/join" className="inline-flex items-center gap-2 px-10 py-4 bg-primary text-primary-foreground font-bold rounded-xl shadow-[0_0_30px_rgba(175,85,50,0.4)] hover:shadow-[0_0_50px_rgba(175,85,50,0.6)] hover:-translate-y-1 transition-all">
              Join Club <ChevronRight size={20} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="py-12 px-6 border-t border-border">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8">
          <span className="font-mono text-sm text-muted-foreground tracking-tight">
            <Link to="/admin" className="hover:text-primary transition-colors cursor-default">©</Link> 2026 <span className="text-primary font-bold">ASTRYX</span>. All rights reserved.
          </span>
          <div className="flex items-center gap-6">
            <a href="#" className="w-10 h-10 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary transition-all">
              <Github size={20} />
            </a>
            <a href="#" className="w-10 h-10 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary transition-all">
              <Twitter size={20} />
            </a>
            <a href="#" className="w-10 h-10 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary transition-all">
              <Instagram size={20} />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
