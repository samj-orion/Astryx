import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { PenTool, ArrowRight, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";

interface Blog {
  id: number;
  title: string;
  author: string;
  content: string;
  date: string;
}

const initialBlogs: Blog[] = [
  {
    id: 1,
    title: "Why We Built Astryx Launchpad",
    author: "Astryx Core Team",
    content: "We realized that students needed a proper platform to connect, build projects, and showcase their talents. That's why we created the Launchpad — to give everyone a headstart in the tech world. Expect a ton of new features rolling out over the next few months as we expand our curriculum and community footprint.",
    date: "April 1, 2026",
  },
  {
    id: 2,
    title: "10 Tips for Your First Hackathon",
    author: "Sarah J.",
    content: "Hackathons can be intimidating if you've never been to one. My top tip? Don't worry about finishing perfectly. Just focus on building a minimum viable product and learning a new API! It's all about stepping out of your comfort zone, meeting great people, and drinking way too much coffee.",
    date: "April 5, 2026",
  }
];

const BlogSection = () => {
  const [blogs, setBlogs] = useState<Blog[]>(initialBlogs);
  const [showForm, setShowForm] = useState(false);
  const [newBlog, setNewBlog] = useState({ title: "", author: "", content: "" });
  const [hasPermission, setHasPermission] = useState(false);

  useEffect(() => {
    checkPermission();
  }, []);

  const checkPermission = async () => {
    // Check if user is an admin via Supabase Session
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      setHasPermission(true);
      return;
    }

    // Check if member is logged in via Local Storage (from PHP auth)
    const storedMember = localStorage.getItem("club_member");
    if (storedMember) {
      try {
        const m = JSON.parse(storedMember);
        // Admin role or specific permission flag
        if (m.role === "admin" || m.can_write_post === '1' || m.can_write_post === true) {
          setHasPermission(true);
        }
      } catch (e) {}
    }
  };

  const handleAddBlog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBlog.title || !newBlog.author || !newBlog.content) return;
    
    const blogEntry = {
      id: Date.now(),
      title: newBlog.title,
      author: newBlog.author,
      content: newBlog.content,
      date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    };
    
    setBlogs([blogEntry, ...blogs]);
    setNewBlog({ title: "", author: "", content: "" });
    setShowForm(false);
  };

  return (
    <section className="py-24 px-6 relative bg-background/50" id="blog">
      <div className="max-w-5xl mx-auto">
        <motion.div
           initial={{ opacity: 0, y: 20 }}
           whileInView={{ opacity: 1, y: 0 }}
           viewport={{ once: true }}
           className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6"
        >
          <div>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
              Community <span className="gradient-text">Blog</span>
            </h2>
            <p className="text-muted-foreground text-lg">Read insights, tutorials, and stories from our members.</p>
          </div>
          {hasPermission && (
            <Button variant="neon" onClick={() => setShowForm(!showForm)}>
              <PenTool className="w-4 h-4 mr-2" /> {showForm ? "Cancel" : "Write a Post"}
            </Button>
          )}
        </motion.div>

        {showForm && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }} 
            animate={{ opacity: 1, height: 'auto' }} 
            className="mb-12 p-6 rounded-2xl bg-card border border-primary/20 box-glow overflow-hidden"
          >
            <h3 className="text-xl font-bold mb-4 font-mono">// Compose New Post</h3>
            <form onSubmit={handleAddBlog} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <Input placeholder="Post Title" value={newBlog.title} onChange={e => setNewBlog({...newBlog, title: e.target.value})} className="bg-background hover:bg-background/80" />
                <Input placeholder="Author Name" value={newBlog.author} onChange={e => setNewBlog({...newBlog, author: e.target.value})} className="bg-background hover:bg-background/80" />
              </div>
              <Textarea 
                placeholder="Write your thoughts..." 
                value={newBlog.content} 
                onChange={e => setNewBlog({...newBlog, content: e.target.value})} 
                className="bg-background hover:bg-background/80 min-h-[150px]" 
              />
              <Button type="submit" variant="neon" size="sm">Publish Post <ArrowRight className="ml-2 w-4 h-4" /></Button>
            </form>
          </motion.div>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          {blogs.map((blog, i) => (
            <motion.div
              key={blog.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="group p-6 rounded-xl bg-card border border-border hover:border-primary/30 transition-all duration-300 flex flex-col box-glow"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-4 text-xs font-mono text-muted-foreground">
                  <span className="flex items-center text-primary bg-primary/10 px-2 py-0.5 rounded-full"><User className="w-3 h-3 mr-1" /> {blog.author}</span>
                  <span>•</span>
                  <span>{blog.date}</span>
                </div>
                <h3 className="text-2xl font-bold mb-3 group-hover:text-primary transition-colors">{blog.title}</h3>
                <p className="text-muted-foreground leading-relaxed text-sm line-clamp-4">{blog.content}</p>
              </div>
              <Button variant="ghost" className="self-start mt-6 text-primary hover:text-primary hover:bg-primary/10 px-4 -ml-4">
                Read Full Post <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default BlogSection;
