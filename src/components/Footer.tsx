import { Github, Twitter, Instagram } from "lucide-react";
import { Link } from "react-router-dom";
import { SECURE_ROUTES } from "@/utils/routeSecurity";

const Footer = () => {
  return (
    <footer className="py-20 px-10 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-white/5 to-transparent"></div>
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-12">
        <div className="flex flex-col items-center md:items-start gap-4">
          <Link to="/" className="text-2xl font-mono font-black tracking-tighter text-white">
            ASTRYX<span className="text-primary">.</span>
          </Link>
          <span className="text-[10px] font-black uppercase tracking-[0.5em] text-white/20">
            © 2026 <span className="text-primary/40">ASTRYX</span>. ALL RIGHTS RESERVED.
          </span>
          <Link to={SECURE_ROUTES.GALLERY} className="text-[10px] font-black uppercase tracking-[0.3em] text-primary/60 hover:text-primary transition-colors">Visual Archive // Gallery</Link>
        </div>

        <div className="flex items-center gap-10">
          {[
            { icon: <Github size={22} />, label: 'GITHUB', url: '#' },
            { icon: <Twitter size={22} />, label: 'TWITTER', url: '#' },
            { icon: <Instagram size={22} />, label: 'INSTAGRAM', url: '#' }
          ].map((social, i) => (
            <a key={i} href={social.url} className="flex flex-col items-center gap-2 group">
              <div className="w-14 h-14 rounded-2xl glass-card flex items-center justify-center text-white/40 group-hover:text-primary group-hover:bg-white/5 transition-all duration-500">
                {social.icon}
              </div>
              <span className="text-[8px] font-black tracking-widest text-white/20 group-hover:text-white transition-colors">{social.label}</span>
            </a>
          ))}
        </div>

        <div className="flex flex-col items-center md:items-end gap-2">
          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40">Status: <span className="text-primary animate-pulse">Operational</span></span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

