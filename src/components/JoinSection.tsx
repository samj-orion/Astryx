import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Zap } from "lucide-react";
import { useNavigate } from "react-router-dom";

const JoinSection = () => {
  const navigate = useNavigate();
  return (
    <section className="py-32 px-6 relative" id="join">
      <div className="absolute inset-0 grid-bg opacity-20" />
      <div className="relative max-w-3xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="p-12 rounded-2xl border border-primary/20 bg-card box-glow"
        >
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
            <Zap className="w-8 h-8 text-primary" />
          </div>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
            Ready to <span className="text-glow text-primary">hack</span>?
          </h2>
          <p className="text-muted-foreground text-lg mb-8 max-w-md mx-auto">
            Join Astryx and become part of a community that turns ideas into reality. No experience required — just curiosity.
          </p>
          <Button variant="neon" size="lg" className="text-base px-10" onClick={() => navigate("/join")}>
            Join Club
          </Button>
        </motion.div>
      </div>
    </section>
  );
};

export default JoinSection;
