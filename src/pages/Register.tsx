import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Rocket, Users, ArrowLeft, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import bcrypt from "bcryptjs";

const Register = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [teamSize, setTeamSize] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    team_name: "",
    l_name: "", l_email: "", l_phone: "", l_college: "",
    m2_name: "", m2_email: "", m2_phone: "", m2_college: "",
    m3_name: "", m3_email: "", m3_phone: "", m3_college: "",
    m4_name: "", m4_email: "", m4_phone: "", m4_college: "",
    m5_name: "", m5_email: "", m5_phone: "", m5_college: "",
  });

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamSize) return;
    setLoading(true);
    try {
      const teamPass = Math.random().toString(36).slice(-8).toUpperCase();
      const hashedPassword = bcrypt.hashSync(teamPass, 10);
      const regId = 'H' + Math.floor(1000 + Math.random() * 9000);

      const { error } = await supabase.from("hackathon_registrations").insert({
        registration_id: regId,
        team_name: formData.team_name,
        team_size: teamSize,
        l_name: formData.l_name,
        l_email: formData.l_email,
        l_phone: formData.l_phone,
        l_college: formData.l_college,
        ...(teamSize >= 2 && { m2_name: formData.m2_name, m2_email: formData.m2_email, m2_phone: formData.m2_phone, m2_college: formData.m2_college }),
        ...(teamSize >= 3 && { m3_name: formData.m3_name, m3_email: formData.m3_email, m3_phone: formData.m3_phone, m3_college: formData.m3_college }),
        ...(teamSize >= 4 && { m4_name: formData.m4_name, m4_email: formData.m4_email, m4_phone: formData.m4_phone, m4_college: formData.m4_college }),
        ...(teamSize >= 5 && { m5_name: formData.m5_name, m5_email: formData.m5_email, m5_phone: formData.m5_phone, m5_college: formData.m5_college }),
        password: hashedPassword
      });
      if (error) throw error;
      
      alert(`✅ Registration Successful!\n\nTeam ID: ${regId}\nPassword: ${teamPass}\n\nPlease save these credentials to login.`);
      
      toast({ title: "✅ Registration Successful!", description: "Your team has been registered for the hackathon." });
      navigate("/hackathon-login");
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const MemberFields = ({ prefix, label }: { prefix: string; label: string }) => (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      className="border-t border-border/50 pt-4 mt-4 space-y-3"
    >
      <h3 className="text-lg font-semibold text-primary font-mono">{label}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label className="text-muted-foreground text-xs">Name</Label>
          <Input placeholder="Name" value={(formData as any)[`${prefix}_name`]} onChange={(e) => handleChange(`${prefix}_name`, e.target.value)} required />
        </div>
        <div className="space-y-1">
          <Label className="text-muted-foreground text-xs">Email</Label>
          <Input type="email" placeholder="Email" value={(formData as any)[`${prefix}_email`]} onChange={(e) => handleChange(`${prefix}_email`, e.target.value)} required />
        </div>
        <div className="space-y-1">
          <Label className="text-muted-foreground text-xs">Contact Number</Label>
          <Input placeholder="Contact Number" value={(formData as any)[`${prefix}_phone`]} onChange={(e) => handleChange(`${prefix}_phone`, e.target.value)} required />
        </div>
        <div className="space-y-1">
          <Label className="text-muted-foreground text-xs">Institute</Label>
          <Input placeholder="Institute" value={(formData as any)[`${prefix}_college`]} onChange={(e) => handleChange(`${prefix}_college`, e.target.value)} required />
        </div>
      </div>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-12 relative">
      <div className="absolute inset-0 grid-bg opacity-10" />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl relative z-10"
      >
        <Button
          variant="ghost"
          className="mb-4 text-muted-foreground"
          onClick={() => navigate("/")}
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Home
        </Button>

        <Card className="border-primary/20 box-glow bg-card/80 backdrop-blur-xl">
          <CardHeader className="text-center pb-2">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
              <Rocket className="w-7 h-7 text-primary" />
            </div>
            <CardTitle className="text-3xl font-bold">
              <span className="text-glow text-primary">Hackathon</span> Registration
            </CardTitle>
            <p className="text-muted-foreground text-sm mt-1">Register your team for the upcoming hackathon</p>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <Label className="text-muted-foreground text-xs">Team Name</Label>
                <Input placeholder="Team Name" value={formData.team_name} onChange={(e) => handleChange("team_name", e.target.value)} required />
              </div>

              <div className="space-y-1">
                <Label className="text-muted-foreground text-xs">Team Size</Label>
                <Select onValueChange={(v) => setTeamSize(Number(v))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Team Size" />
                  </SelectTrigger>
                  <SelectContent>
                    {[2, 3, 4, 5].map((n) => (
                      <SelectItem key={n} value={String(n)}>
                        <Users className="w-4 h-4 inline mr-2" />
                        {n} Members
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {teamSize >= 2 && <MemberFields prefix="l" label="👑 Team Leader" />}
              {teamSize >= 2 && <MemberFields prefix="m2" label="Member 2" />}
              {teamSize >= 3 && <MemberFields prefix="m3" label="Member 3" />}
              {teamSize >= 4 && <MemberFields prefix="m4" label="Member 4" />}
              {teamSize >= 5 && <MemberFields prefix="m5" label="Member 5" />}

              <Button type="submit" variant="neon" size="lg" className="w-full mt-6" disabled={loading || !teamSize}>
                {loading ? "Registering..." : "🚀 Register Team"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default Register;
