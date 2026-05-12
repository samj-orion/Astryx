import React, { useState, useEffect } from 'react';
import { motion, Variants } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { Github, Linkedin, ChevronLeft, Globe, Briefcase } from 'lucide-react';
import { Link } from 'react-router-dom';
import Logo from '@/components/Logo';

interface Member {
  member_id: string;
  name: string;
  role: string;
  category: string;
  domain?: string;
  experience?: string;
  current_project?: string;
  projects?: string;
  image_url?: string;
  github_url?: string;
  linkedin_url?: string;
  bio?: string;
  created_at?: string;
}

export default function Members() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async () => {
    try {
      const { data, error } = await supabase.from('club_members').select('*').order('created_at', { ascending: true });
      if (error) throw error;
      setMembers((data as any) || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const coreMembers = members.filter(m => m.category === 'Core Member');
  const teamLeaders = members.filter(m => m.category === 'Team Leader');
  const regularMembers = members.filter(m => m.category === 'Member' || !m.category);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  } as Variants;

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 30 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
  };

  const MemberCard = ({ member }: { member: Member }) => (
    <motion.div variants={itemVariants} className="glass-panel p-8 rounded-[2rem] relative overflow-hidden group hover:border-primary/50 transition-all duration-500">
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary/30 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-500"></div>
      
      <div className="flex flex-col items-center text-center h-full">
        <div className="w-28 h-28 rounded-full bg-white/5 border border-white/10 mb-6 overflow-hidden relative shadow-[0_0_30px_rgba(255,255,255,0.05)]">
          {member.image_url ? (
            <img src={member.image_url} alt={member.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-3xl font-black text-white/20 uppercase bg-white/5">
              {member.name.charAt(0)}
            </div>
          )}
          <div className="absolute inset-0 bg-primary/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
        </div>
        
        <h3 className="text-xl font-black text-white tracking-tighter uppercase mb-1">{member.name}</h3>
        <p className="text-[10px] font-black uppercase tracking-widest text-primary mb-4">{member.role}</p>
        
        {member.domain && (
          <div className="flex items-center gap-2 text-[9px] font-bold text-white/40 uppercase tracking-widest mb-4">
            <Briefcase size={12} /> {member.domain}
          </div>
        )}

        <div className="w-full space-y-2 mb-6">
          {member.experience && (
            <div className="flex items-center justify-between px-4 py-2 bg-white/[0.02] border border-white/5 rounded-xl">
              <span className="text-[8px] font-black uppercase tracking-widest text-white/30">EXP</span>
              <span className="text-[10px] font-bold text-primary">{member.experience}</span>
            </div>
          )}
          {member.current_project && (
            <div className="flex items-center justify-between px-4 py-2 bg-white/[0.02] border border-white/5 rounded-xl">
              <span className="text-[8px] font-black uppercase tracking-widest text-white/30">CURRENT</span>
              <span className="text-[10px] font-bold text-accent truncate max-w-[120px]" title={member.current_project}>{member.current_project}</span>
            </div>
          )}
          {member.projects && (
            <div className="flex flex-col text-left px-4 py-3 bg-white/[0.02] border border-white/5 rounded-xl">
              <span className="text-[8px] font-black uppercase tracking-widest text-white/30 mb-1">PROJECTS</span>
              <span className="text-[10px] font-bold text-white/60 line-clamp-2 leading-relaxed" title={member.projects}>{member.projects}</span>
            </div>
          )}
        </div>
        
        <div className="flex items-center justify-center gap-4 mt-auto pt-6 border-t border-white/5 w-full">
          {member.github_url && (
            <a href={member.github_url} target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-all">
              <Github size={16} />
            </a>
          )}
          {member.linkedin_url && (
            <a href={member.linkedin_url} target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white/60 hover:text-[#0a66c2] hover:bg-white/10 transition-all">
              <Linkedin size={16} />
            </a>
          )}
          {member.bio && (
            <a href={member.bio} target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white/60 hover:text-accent hover:bg-white/10 transition-all" title="Portfolio">
              <Globe size={16} />
            </a>
          )}
          {!member.github_url && !member.linkedin_url && !member.bio && (
            <span className="text-[9px] font-black text-white/10 uppercase tracking-widest">No Links</span>
          )}
        </div>
      </div>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground font-body relative overflow-x-hidden">
      {/* ── BACKGROUND VISUALS ── */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 grid-bg-premium opacity-20"></div>
        <div className="absolute top-[20%] right-[-20%] w-[800px] h-[800px] bg-primary/5 rounded-full blur-[150px] animate-pulse-glow"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[600px] h-[600px] bg-accent/5 rounded-full blur-[150px] animate-float"></div>
      </div>

      <nav className="fixed top-0 left-0 right-0 z-[100] border-b border-white/5 bg-background/60 backdrop-blur-2xl">
        <div className="max-w-[1600px] mx-auto px-6 md:px-10 h-20 md:h-24 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-4">
            <Logo size={40} showText={false} />
            <div className="flex flex-col">
              <span className="text-xl md:text-2xl font-black tracking-tighter text-white uppercase">ASTRYX<span className="text-primary italic">.</span></span>
            </div>
          </Link>
          <Link to="/" className="flex items-center gap-3 px-5 py-2 md:px-6 md:py-2 rounded-xl border border-white/5 text-[9px] font-black uppercase tracking-widest text-white/40 hover:text-primary hover:bg-primary/5 transition-all">
            <ChevronLeft size={16} /> Back
          </Link>
        </div>
      </nav>

      <main className="relative z-10 max-w-[1600px] mx-auto px-6 md:px-10 pt-36 md:pt-48 pb-24">
        <div className="text-center max-w-3xl mx-auto mb-24 md:mb-32">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-3 px-5 py-2 rounded-full border border-primary/30 bg-primary/5 font-black text-[9px] uppercase tracking-[0.3em] text-primary mb-8"
          >
            <div className="w-2 h-2 rounded-full bg-primary animate-ping"></div>
            Members Directory
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-7xl lg:text-8xl font-black tracking-tighter mb-8 text-white leading-[0.9]"
          >
            Meet the <span className="gradient-text-premium">Operatives</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-white/40 text-lg md:text-xl font-light leading-relaxed"
          >
            The driving force behind Astryx. A collective of developers, designers, and innovators building the future of technical collaboration.
          </motion.p>
        </div>

        {loading ? (
          <div className="py-32 text-center">
            <div className="inline-block w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin mb-6"></div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-[0.3em] text-primary/50">Synchronizing Roster</div>
          </div>
        ) : members.length === 0 ? (
          <div className="py-32 text-center glass-panel rounded-[3rem] border-dashed border-white/10 max-w-2xl mx-auto">
            <p className="text-[10px] font-black uppercase tracking-[0.5em] text-white/20">Directory is currently empty or offline</p>
          </div>
        ) : (
          <div className="space-y-32">
            {coreMembers.length > 0 && (
              <section>
                <h2 className="text-3xl font-black text-white uppercase tracking-tighter mb-12 flex items-center gap-4">
                  <span className="w-12 h-[2px] bg-primary"></span>
                  Core Syndicate
                </h2>
                <motion.div 
                  variants={containerVariants}
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true, margin: "-100px" }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 md:gap-8"
                >
                  {coreMembers.map(m => <MemberCard key={m.member_id} member={m} />)}
                </motion.div>
              </section>
            )}

            {teamLeaders.length > 0 && (
              <section>
                <h2 className="text-3xl font-black text-white uppercase tracking-tighter mb-12 flex items-center gap-4">
                  <span className="w-12 h-[2px] bg-accent"></span>
                  Tactical Leads
                </h2>
                <motion.div 
                  variants={containerVariants}
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true, margin: "-100px" }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8"
                >
                  {teamLeaders.map(m => <MemberCard key={m.member_id} member={m} />)}
                </motion.div>
              </section>
            )}

            {regularMembers.length > 0 && (
              <section>
                <h2 className="text-3xl font-black text-white uppercase tracking-tighter mb-12 flex items-center gap-4">
                  <span className="w-12 h-[2px] bg-white/20"></span>
                  Operatives
                </h2>
                <motion.div 
                  variants={containerVariants}
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true, margin: "-100px" }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6"
                >
                  {regularMembers.map(m => <MemberCard key={m.member_id} member={m} />)}
                </motion.div>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
