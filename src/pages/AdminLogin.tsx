import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Shield, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTrafficGuard } from "@/hooks/useTrafficGuard";
import { rateLimit } from "@/utils/rateLimit";

const AdminLogin = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { checkTraffic } = useTrafficGuard();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkTraffic('admin_login')) return;

    const isBlocked = rateLimit.check('admin_login');
    if (isBlocked.isBlocked) {
      const msg = isBlocked.isPermanent 
        ? "CRITICAL: Admin account permanently locked. Contact system core for manual reset."
        : `SECURITY LOCKOUT: Too many failed attempts. Try again in ${Math.ceil(isBlocked.timeLeft / 60)} minutes.`;
      toast({ title: "Access Denied", description: msg, variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        rateLimit.recordAttempt('admin_login', false);
        throw error;
      }

      rateLimit.recordAttempt('admin_login', true);
      // Check if user has admin role
      const { data: roles, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id)
        .eq("role", "admin");

      if (roleError || !roles?.length) {
        await supabase.auth.signOut();
        throw new Error("Access denied. You are not an admin.");
      }

      navigate("/admin");
    } catch (err: any) {
      toast({ title: "Login Failed", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 relative">
      <div className="absolute inset-0 grid-bg opacity-10" />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        <Button variant="ghost" className="mb-4 text-muted-foreground" onClick={() => navigate("/")}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>

        <Card className="border-primary/20 box-glow bg-card/80 backdrop-blur-xl">
          <CardHeader className="text-center">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
              <Shield className="w-7 h-7 text-primary" />
            </div>
            <CardTitle className="text-2xl">
              <span className="text-glow text-primary">Admin</span> Login
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1">
                <Label className="text-muted-foreground text-xs">Email</Label>
                <Input type="email" placeholder="admin@astryx.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label className="text-muted-foreground text-xs">Password</Label>
                <Input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              <Button type="submit" variant="neon" className="w-full" disabled={loading}>
                {loading ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default AdminLogin;
