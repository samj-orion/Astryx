import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const links = ["About", "Events", "Blog", "Join"];

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <a href="#" className="text-xl font-bold font-mono tracking-widest text-primary text-glow">
          ASTRYX
        </a>

        {/* Desktop */}
        <div className="hidden md:flex items-center gap-8">
          {links.map((l) => (
            <a
              key={l}
              href={l === "Join" ? "/join.html" : `#${l.toLowerCase()}`}
              className="text-sm text-muted-foreground hover:text-primary transition-colors font-mono"
            >
              {l}
            </a>
          ))}
          <Button variant="neon" size="sm" onClick={() => navigate("/member/login")}>Member Login</Button>
        </div>

        {/* Mobile toggle */}
        <button onClick={() => setOpen(!open)} className="md:hidden text-foreground">
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-border bg-background/95 backdrop-blur-xl px-6 py-4 space-y-3">
          {links.map((l) => (
            <a
              key={l}
              href={l === "Join" ? "/join.html" : `#${l.toLowerCase()}`}
              onClick={() => setOpen(false)}
              className="block text-sm text-muted-foreground hover:text-primary font-mono"
            >
              {l}
            </a>
          ))}
          <Button variant="neon" size="sm" className="w-full mt-2" onClick={() => { setOpen(false); navigate("/member/login"); }}>Member Login</Button>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
