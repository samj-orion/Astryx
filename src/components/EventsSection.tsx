import { motion } from "framer-motion";
import { Calendar, MapPin, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const events = [
  {
    title: "Hackathon 2026",
    date: "Apr 19-20, 2026",
    location: "Main Auditorium",
    tag: "Upcoming",
    description: "48-hour coding sprint. Build anything. Win prizes.",
    registerLink: "/register",
  },
  {
    title: "CTF Challenge",
    date: "May 3, 2026",
    location: "CS Lab",
    tag: "Upcoming",
    description: "Capture the Flag cybersecurity competition for all skill levels.",
    registerLink: null,
  },
  {
    title: "AI/ML Workshop",
    date: "May 17, 2026",
    location: "Room 204",
    tag: "Workshop",
    description: "Hands-on intro to building and deploying machine learning models.",
    registerLink: null,
  },
];

const EventsSection = () => {
  const navigate = useNavigate();

  return (
    <section className="py-24 px-6 relative" id="events">
      <div className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
            Upcoming <span className="gradient-text">Events</span>
          </h2>
          <p className="text-muted-foreground text-lg">Level up with our workshops, hackathons, and competitions.</p>
        </motion.div>

        <div className="space-y-4">
          {events.map((event, i) => (
            <motion.div
              key={event.title}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="group flex flex-col md:flex-row md:items-center gap-4 p-6 rounded-xl bg-card border border-border hover:border-primary/30 transition-all duration-300"
            >
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-xl font-semibold">{event.title}</h3>
                  <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                    {event.tag}
                  </span>
                </div>
                <p className="text-muted-foreground text-sm mb-3">{event.description}</p>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" /> {event.date}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" /> {event.location}
                  </span>
                </div>
              </div>
              <Button
                variant={event.registerLink ? "neon" : "neon-outline"}
                size="sm"
                className="self-start md:self-center"
                onClick={() => event.registerLink && navigate(event.registerLink)}
              >
                {event.registerLink ? "Register" : "RSVP"} <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default EventsSection;
