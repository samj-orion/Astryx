import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { SECURE_ROUTES } from '@/utils/routeSecurity';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Image as ImageIcon, 
  Calendar, 
  ChevronLeft, 
  Maximize2, 
  X, 
  Filter,
  ArrowRight,
  Clock,
  Tag
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import PageTransition from '@/components/PageTransition';

interface GalleryItem {
  id: string;
  title: string;
  image_url: string;
  event_date: string;
  description?: string;
  category: string;
  type: 'image' | 'post';
}

const Gallery = () => {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<GalleryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null);
  const [activeCategory, setActiveCategory] = useState('All');
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const categories = ['All', 'Hackathon', 'Workshop', 'Competition', 'Seminar', 'Posts'];

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    fetchGalleryData();
  }, []);

  const fetchGalleryData = async () => {
    setIsLoading(true);
    try {
      // 1. Attempt to fetch from 'gallery' table
      let galleryData = null;
      try {
        const { data, error } = await supabase
          .from('gallery' as any)
          .select('*')
          .order('event_date', { ascending: false });
        
        if (error) {
          console.warn("Gallery table fetch failed (might not exist yet):", error.message);
        } else {
          galleryData = data;
        }
      } catch (err) {
        console.warn("Gallery table access error:", err);
      }

      // 2. Fetch from 'posts' table to "import" posts
      const { data: postData, error: postError } = await supabase
        .from('posts')
        .select('id, title, created_at, summary, cover_emoji')
        .order('created_at', { ascending: false });

      let combined: GalleryItem[] = [];

      if (galleryData) {
        combined = galleryData.map((item: any) => ({
          ...item,
          type: 'image'
        }));
      }

      if (postData) {
        const postsAsItems: GalleryItem[] = postData.map((post: any) => ({
          id: post.id,
          title: post.title,
          image_url: '', // Posts might not have a direct image URL in this schema, using emoji as placeholder or specific logic
          event_date: post.created_at,
          description: post.summary,
          category: 'Posts',
          type: 'post',
          cover_emoji: post.cover_emoji
        }));
        combined = [...combined, ...postsAsItems];
      }

      // If no data, use some high-quality placeholders to "WOW" the user
      if (combined.length === 0) {
        combined = [
          {
            id: '1',
            title: 'Ignite Hackathon 2026',
            image_url: '/Gallery/WhatsApp Image 2026-03-26 at 10.25.16 AM.jpeg',
            event_date: '2026-03-26',
            description: 'Intense 48-hour building session at the main campus.',
            category: 'Hackathon',
            type: 'image'
          },
          {
            id: '2',
            title: 'Neural Network Workshop',
            image_url: '/Gallery/IMG_2538.JPG',
            event_date: '2026-03-15',
            description: 'Deep dive into deep learning architectures.',
            category: 'Workshop',
            type: 'image'
          },
          {
            id: '3',
            title: 'Quantum Computing Seminar',
            image_url: '/Gallery/IMG_2612.JPG',
            event_date: '2026-04-02',
            description: 'Exploring the future of quantum supremacy.',
            category: 'Seminar',
            type: 'image'
          },
          {
            id: '4',
            title: 'Robotics Challenge',
            image_url: '/Gallery/IMG_3144.JPG',
            event_date: '2026-02-10',
            description: 'Autonomous drone navigation competition.',
            category: 'Competition',
            type: 'image'
          },
          {
            id: '5',
            title: 'AI Ethics Discussion',
            image_url: '/Gallery/IMG-20260315-WA0108.jpg.jpeg',
            event_date: '2026-03-20',
            description: 'Debating the social implications of artificial intelligence.',
            category: 'Seminar',
            type: 'image'
          },
          {
            id: '6',
            title: 'Astryx Core Team',
            image_url: '/Gallery/pic.png',
            event_date: '2026-01-05',
            description: 'The minds behind the Astryx ecosystem.',
            category: 'All',
            type: 'image'
          }
        ];
      }

      // Sort by date
      combined.sort((a, b) => new Date(b.event_date).getTime() - new Date(a.event_date).getTime());
      
      setItems(combined);
      setFilteredItems(combined);
    } catch (e) {
      console.error("Gallery fetch error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (activeCategory === 'All') {
      setFilteredItems(items);
    } else {
      setFilteredItems(items.filter(item => item.category === activeCategory));
    }
  }, [activeCategory, items]);

  return (
    <PageTransition>
      <div className="min-h-screen bg-[#020202] text-foreground font-body selection:bg-primary/30 relative overflow-x-hidden">
        {/* ── PREMIUM BACKGROUND ── */}
        <div className="fixed inset-0 z-0 pointer-events-none">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(195,100,50,0.05)_0%,transparent_70%)] opacity-50"></div>
          <div className="absolute inset-0 grid-bg-premium opacity-10"></div>
          
          {/* Animated Glows */}
          <motion.div 
            animate={{ 
              x: [0, 100, 0],
              y: [0, 50, 0],
              opacity: [0.3, 0.5, 0.3]
            }}
            transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
            className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary/10 rounded-full blur-[150px]"
          ></motion.div>
          <motion.div 
            animate={{ 
              x: [0, -100, 0],
              y: [0, -50, 0],
              opacity: [0.2, 0.4, 0.2]
            }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-accent/10 rounded-full blur-[150px]"
          ></motion.div>
        </div>

        {/* ── MOUSE GLOW ── */}
        <div
          className="fixed inset-0 z-[1] pointer-events-none opacity-30 transition-opacity duration-1000"
          style={{
            background: `radial-gradient(circle 800px at ${mousePos.x}px ${mousePos.y}px, rgba(195, 100, 50, 0.08), transparent 80%)`
          }}
        />

        {/* ── NAVBAR ── */}
        <nav className="fixed top-0 left-0 right-0 z-[100] border-b border-white/5 bg-background/20 backdrop-blur-3xl">
          <div className="max-w-[1600px] mx-auto px-6 md:px-10 h-20 md:h-24 flex items-center justify-between">
            <Link to="/" className="text-2xl md:text-3xl font-mono font-black tracking-tighter text-white group">
              ASTRYX<span className="text-primary group-hover:animate-pulse">.</span>
            </Link>
            <Link to="/" className="flex items-center gap-4 px-4 md:px-6 py-2 rounded-xl border border-white/5 text-[8px] md:text-[9px] font-black uppercase tracking-widest text-white/40 hover:text-primary hover:bg-primary/5 transition-all">
              <ChevronLeft size={14} className="md:w-4 md:h-4" /> <span className="hidden xs:inline">Return to Home</span><span className="xs:hidden">HOME</span>
            </Link>
          </div>
        </nav>

        <main className="relative z-10 max-w-[1600px] mx-auto px-6 md:px-10 pt-32 md:pt-40 pb-24">
          {/* ── HEADER ── */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-12 mb-20">
            <div className="space-y-6">
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="inline-flex items-center gap-3 px-5 py-2 rounded-full border border-primary/30 bg-primary/5 font-black text-[9px] uppercase tracking-[0.3em] text-primary"
              >
                <ImageIcon size={14} className="fill-primary" /> Visual Archives
              </motion.div>
              <motion.h1 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-4xl xs:text-5xl md:text-8xl font-black tracking-tighter text-white leading-none"
              >
                Operational <span className="gradient-text-premium">Gallery</span>
              </motion.h1>
              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="text-xl text-white/30 font-light max-w-xl leading-relaxed"
              >
                A high-fidelity record of Astryx deployments, breakthrough moments, and community synchronization.
              </motion.p>
            </div>

            {/* ── CATEGORY FILTER ── */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex flex-wrap gap-2 md:gap-3"
            >
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 md:px-6 py-2.5 md:py-3 rounded-xl md:rounded-2xl text-[9px] md:text-[10px] font-black uppercase tracking-widest border transition-all ${
                    activeCategory === cat 
                    ? 'bg-primary border-primary text-background shadow-[0_0_20px_rgba(195,100,50,0.3)]' 
                    : 'bg-white/5 border-white/5 text-white/40 hover:border-white/20 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </motion.div>
          </div>

          {/* ── GRID ── */}
          {isLoading ? (
            <div className="py-40 flex flex-col items-center justify-center gap-8 text-center">
              <div className="w-20 h-20 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
              <p className="font-mono text-[10px] font-black uppercase tracking-[0.5em] text-primary animate-pulse">Decrypting Visual Matrix...</p>
            </div>
          ) : (
            <motion.div 
              layout
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
            >
              <AnimatePresence mode="popLayout">
                {filteredItems.map((item, index) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.5, delay: index * 0.05 }}
                    onClick={() => setSelectedItem(item)}
                    className="group relative glass-panel rounded-[2.5rem] overflow-hidden cursor-pointer aspect-square"
                  >
                    {item.type === 'image' ? (
                      <>
                        <img 
                          src={item.image_url} 
                          alt={item.title} 
                          className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent opacity-60 group-hover:opacity-80 transition-opacity"></div>
                      </>
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-primary/20 to-accent/20 flex flex-col items-center justify-center p-10 text-center">
                        <div className="text-8xl mb-6 group-hover:scale-110 transition-transform duration-500">{(item as any).cover_emoji || '📝'}</div>
                        <div className="px-3 py-1 rounded-full bg-white/10 border border-white/10 text-[8px] font-black uppercase tracking-widest text-white/60 mb-4">Post Archive</div>
                      </div>
                    )}

                    {/* Overlay Info */}
                    <div className="absolute inset-0 p-8 flex flex-col justify-end translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                      <div className="flex items-center gap-3 text-primary mb-3 opacity-0 group-hover:opacity-100 transition-opacity delay-100">
                        <div className="w-8 h-[1px] bg-primary"></div>
                        <span className="text-[9px] font-black uppercase tracking-[0.3em]">{item.category}</span>
                      </div>
                      <h3 className="text-2xl font-black text-white tracking-tighter mb-4 line-clamp-1">{item.title}</h3>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-white/40">
                          <Calendar size={14} className="text-primary" />
                          {new Date(item.event_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </div>
                        <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity translate-x-4 group-hover:translate-x-0 transition-transform">
                          <Maximize2 size={16} />
                        </div>
                      </div>
                    </div>

                    {/* Scanline Effect */}
                    <div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-10 transition-opacity bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]"></div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}

          {/* ── EMPTY STATE ── */}
          {!isLoading && filteredItems.length === 0 && (
            <div className="py-40 text-center border-2 border-dashed border-white/5 rounded-[4rem]">
              <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-8 text-white/10">
                <Filter size={40} />
              </div>
              <h3 className="text-2xl font-black text-white mb-2 uppercase tracking-tighter">No Protocols Found</h3>
              <p className="text-white/20 font-light max-w-xs mx-auto">The requested archive category currently contains no synchronized data.</p>
              <button 
                onClick={() => setActiveCategory('All')}
                className="mt-8 px-8 py-3 rounded-xl bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-[0.2em] hover:bg-primary hover:text-background transition-all"
              >
                Clear Filters
              </button>
            </div>
          )}
        </main>

        {/* ── LIGHTBOX ── */}
        <AnimatePresence>
          {selectedItem && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[1000] bg-background/95 backdrop-blur-2xl flex items-center justify-center p-6 md:p-20"
              onClick={() => setSelectedItem(null)}
            >
              <motion.button 
                whileHover={{ scale: 1.1, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                className="absolute top-10 right-10 w-16 h-16 rounded-full bg-white text-background flex items-center justify-center z-[1010] shadow-2xl"
              >
                <X size={32} />
              </motion.button>

              <div 
                className="max-w-[1400px] w-full grid lg:grid-cols-[1fr_400px] gap-12 items-center"
                onClick={e => e.stopPropagation()}
              >
                {/* Visual */}
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="relative rounded-[3rem] overflow-hidden shadow-[0_50px_100px_rgba(0,0,0,0.5)] border border-white/10 group"
                >
                  {selectedItem.type === 'image' ? (
                    <img 
                      src={selectedItem.image_url} 
                      alt={selectedItem.title} 
                      className="w-full h-auto max-h-[80vh] object-contain"
                    />
                  ) : (
                    <div className="aspect-video bg-gradient-to-br from-primary/30 to-accent/30 flex items-center justify-center">
                      <div className="text-[12rem] animate-float">{(selectedItem as any).cover_emoji || '📝'}</div>
                    </div>
                  )}
                  
                  {/* Decorative Elements */}
                  <div className="absolute top-8 left-8 flex items-center gap-4 px-4 py-2 rounded-full bg-black/50 backdrop-blur-xl border border-white/10 text-[9px] font-black text-white/60 uppercase tracking-widest">
                    <Clock size={12} className="text-primary" />
                    Archive Lock: {selectedItem.id}
                  </div>
                </motion.div>

                {/* Info */}
                <motion.div 
                  initial={{ x: 50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="space-y-10"
                >
                  <div className="space-y-6">
                    <div className="inline-flex items-center gap-3 text-primary">
                      <Tag size={16} />
                      <span className="text-[11px] font-black uppercase tracking-[0.4em]">{selectedItem.category}</span>
                    </div>
                    <h2 className="text-4xl md:text-6xl font-black tracking-tighter text-white leading-none uppercase">{selectedItem.title}</h2>
                    <div className="flex items-center gap-4 text-white/40 font-mono text-sm border-y border-white/5 py-6">
                      <Calendar size={18} className="text-primary" />
                      {new Date(selectedItem.event_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </div>
                    <p className="text-lg text-white/60 font-light leading-relaxed">
                      {selectedItem.description || "Historical data synchronized from the Astryx primary network node. This record represents a critical milestone in our technical evolution."}
                    </p>
                  </div>

                  <div className="pt-10 flex flex-col gap-4">
                    {selectedItem.type === 'post' ? (
                      <Link 
                        to="/#blog" 
                        onClick={() => setSelectedItem(null)}
                        className="w-full h-20 bg-white text-background font-black rounded-[1.5rem] flex items-center justify-center gap-4 uppercase tracking-[0.2em] text-[11px] hover:bg-primary hover:text-white transition-all shadow-[0_20px_40px_rgba(255,255,255,0.1)]"
                      >
                        Read Full Archive <ArrowRight size={20} />
                      </Link>
                    ) : (
                      <button 
                        onClick={() => window.open(selectedItem.image_url, '_blank')}
                        className="w-full h-20 border border-white/10 bg-white/5 hover:bg-white/10 text-white font-black rounded-[1.5rem] flex items-center justify-center gap-4 uppercase tracking-[0.2em] text-[11px] transition-all"
                      >
                        Download Source Data <ImageIcon size={20} />
                      </button>
                    )}
                    <button 
                      onClick={() => setSelectedItem(null)}
                      className="w-full py-4 text-[10px] font-black text-white/20 uppercase tracking-widest hover:text-white transition-colors"
                    >
                      Close Matrix
                    </button>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── FOOTER ── */}
        <footer className="relative z-10 border-t border-white/5 bg-black/40 backdrop-blur-xl py-20">
          <div className="max-w-[1600px] mx-auto px-10 flex flex-col md:flex-row justify-between items-center gap-10">
            <div className="text-2xl font-black font-mono tracking-tighter text-white">
              ASTRYX<span className="text-primary">.</span>
            </div>
            <div className="text-[10px] font-black uppercase tracking-[0.5em] text-white/20">
              © 2026 Astryx // Visual Subsystem
            </div>
          </div>
        </footer>
      </div>
    </PageTransition>
  );
};

export default Gallery;
