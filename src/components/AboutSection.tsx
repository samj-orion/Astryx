import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Code2, Cpu, Rocket, Users, Trophy, Award, Camera, ChevronLeft, ChevronRight } from "lucide-react";

const pillars = [
  {
    icon: Code2,
    title: "Build",
    description: "Hands-on workshops and hackathons to sharpen your dev skills across web, mobile, and systems.",
  },
  {
    icon: Cpu,
    title: "Learn",
    description: "Deep-dive sessions on AI/ML, cybersecurity, cloud computing, and emerging technologies.",
  },
  {
    icon: Rocket,
    title: "Innovate",
    description: "Collaborative projects that solve real problems and push creative boundaries.",
  },
  {
    icon: Users,
    title: "Connect",
    description: "A vibrant community of developers, designers, and tech enthusiasts who lift each other up.",
  },
];

const galleryPhotos = [
  { src: "/Gallery/WhatsApp Image 2026-03-26 at 10.25.16 AM.jpeg", caption: "IGNITE 2026" },
  { src: "/Gallery/IMG_2538.JPG", caption: "" },
  { src: "/Gallery/IMG_2612.JPG", caption: "" },
  { src: "/Gallery/IMG_3144.JPG", caption: "" },
  { src: "/Gallery/IMG-20260315-WA0108.jpg.jpeg", caption: "" },
  { src: "/Gallery/pic.png", caption: "SAMBHAV JAIN" }
];

const AboutSection = () => {
  const [currentImage, setCurrentImage] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentImage((prev) => (prev + 1) % galleryPhotos.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const nextImage = () => setCurrentImage((prev) => (prev + 1) % galleryPhotos.length);
  const prevImage = () => setCurrentImage((prev) => (prev - 1 + galleryPhotos.length) % galleryPhotos.length);
  return (
    <section className="py-24 px-6 relative" id="about">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
            What is <span className="gradient-text">Astryx</span>?
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto text-lg">
            A community-driven technical club fueled by curiosity and a passion for building.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {pillars.map((pillar, i) => (
            <motion.div
              key={pillar.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="group p-6 rounded-xl bg-card border border-border hover:border-primary/40 hover:box-glow transition-all duration-500"
            >
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                <pillar.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2 font-mono">{pillar.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{pillar.description}</p>
            </motion.div>
          ))}
        </div>

        {/* Achievements and Hackathon Highlight */}
        <div className="mt-24 grid md:grid-cols-2 lg:grid-cols-[1fr_1.5fr] gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="space-y-6"
          >
            <div className="flex items-center gap-3 mb-6">
              <Trophy className="w-8 h-8 text-primary" />
              <h3 className="text-3xl font-bold font-mono">Our Achievements</h3>
            </div>
            <div className="space-y-4">
              <div className="p-5 rounded-xl bg-card border border-primary/20 flex gap-5 items-center group hover:border-primary/40 transition-colors">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                  <Award className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h4 className="font-bold text-lg">IGNITE HACKATHON 2026</h4>
                  <p className="text-sm text-muted-foreground mt-1">1st place out of 500+ teams at TechFest national finals.</p>
                </div>
              </div>
              <div className="p-5 rounded-xl bg-card border border-primary/20 flex gap-5 items-center group hover:border-primary/40 transition-colors">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                  <Users className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h4 className="font-bold text-lg">500+ Active Members</h4>
                  <p className="text-sm text-muted-foreground mt-1">A massive, growing community of passionate developers and builders.</p>
                </div>
              </div>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="relative"
          >
            <div className="absolute -inset-1 bg-gradient-to-tr from-primary to-accent rounded-3xl blur-lg opacity-30"></div>
            <div className="relative rounded-2xl overflow-hidden border border-border group bg-black/50">
              {/* Slider Wrapper */}
              <div className="relative w-[350.4px] h-[398.4px]">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={currentImage}
                    src={galleryPhotos[currentImage].src}
                    alt="Event Highlight"
                    initial={{ opacity: 0, scale: 1.05 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.5 }}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                </AnimatePresence>

                {/* Controls */}
                <button
                  onClick={prevImage}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/50 backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background/80"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={nextImage}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/50 backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background/80"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>

                {/* Indicators */}
                <div className="absolute bottom-16 left-0 right-0 flex justify-center gap-2 z-10">
                  {galleryPhotos.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentImage(idx)}
                      className={`w-2 h-2 rounded-full transition-all ${idx === currentImage ? "bg-primary w-6" : "bg-white/50"}`}
                    />
                  ))}
                </div>
              </div>

              {/* Caption */}
              <div className="absolute bottom-0 left-0 right-0 bg-background/90 backdrop-blur-md p-4 transition-transform duration-300 z-20 border-t border-border/50">
                <p className="flex items-center gap-2 font-mono text-sm text-primary font-bold">
                  <Camera className="w-4 h-4" /> {galleryPhotos[currentImage].caption}
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
