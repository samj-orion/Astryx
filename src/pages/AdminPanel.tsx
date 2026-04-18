import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { LogOut, Users, Shield, Trash2, Eye, PenTool } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Registration = {
  id: string;
  team_name: string;
  team_size: number;
  l_name: string;
  l_email: string;
  l_phone: string;
  l_college: string;
  m2_name: string | null;
  m2_email: string | null;
  m2_phone: string | null;
  m2_college: string | null;
  m3_name: string | null;
  m3_email: string | null;
  m3_phone: string | null;
  m3_college: string | null;
  m4_name: string | null;
  m4_email: string | null;
  m4_phone: string | null;
  m4_college: string | null;
  m5_name: string | null;
  m5_email: string | null;
  m5_phone: string | null;
  m5_college: string | null;
  status: string;
  created_at: string;
};

interface ClubMember {
  member_id: string;
  name: string;
  role: string;
  can_write_post?: boolean;
}

const AdminPanel = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"registrations" | "members">("registrations");
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [members, setMembers] = useState<ClubMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Registration | null>(null);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/admin/login");
      return;
    }
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", session.user.id)
      .eq("role", "admin");

    if (!roles?.length) {
      await supabase.auth.signOut();
      navigate("/admin/login");
      return;
    }
    fetchRegistrations();
    fetchMembers();
  };

  const fetchMembers = async () => {
    const { data } = await supabase.from("club_members").select("*").order("created_at", { ascending: false });
    if (data) setMembers(data);
  };

  const fetchRegistrations = async () => {
    const { data, error } = await supabase
      .from("hackathon_registrations")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      setRegistrations(data || []);
    }
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("hackathon_registrations").delete().eq("id", id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      setRegistrations((prev) => prev.filter((r) => r.id !== id));
      toast({ title: "Deleted", description: "Registration removed." });
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/admin/login");
  };

  const toggleBlogPermission = async (memberId: string, currentState: boolean) => {
    const { error } = await supabase.from("club_members").update({ can_write_post: !currentState } as any).eq("member_id", memberId);
    if (error) {
      toast({ title: "Database Error", description: "Could not update. Did you add the 'can_write_post' boolean column to club_members?", variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Blog permission updated." });
      fetchMembers();
    }
  };

  const MemberDetail = ({ label, name, email, phone, college }: { label: string; name: string | null; email: string | null; phone: string | null; college: string | null }) => {
    if (!name) return null;
    return (
      <div className="border border-border/50 rounded-lg p-3 space-y-1">
        <p className="text-sm font-semibold text-primary font-mono">{label}</p>
        <p className="text-sm text-foreground">{name}</p>
        <p className="text-xs text-muted-foreground">{email} · {phone}</p>
        <p className="text-xs text-muted-foreground">{college}</p>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border/50 bg-card/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-primary" />
            <span className="font-bold font-mono text-primary text-glow">ASTRYX ADMIN</span>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" /> Logout
          </Button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card className="border-primary/20 bg-card/80">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Users className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{registrations.length}</p>
                <p className="text-xs text-muted-foreground">Total Teams</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-primary/20 bg-card/80">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Users className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {registrations.reduce((sum, r) => sum + r.team_size, 0)}
                </p>
                <p className="text-xs text-muted-foreground">Total Participants</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-primary/20 bg-card/80">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center">
                <Badge variant="outline" className="border-accent text-accent">
                  {registrations.filter((r) => r.status === "pending").length}
                </Badge>
              </div>
              <div>
                <p className="text-2xl font-bold">Pending</p>
                <p className="text-xs text-muted-foreground">Awaiting Review</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6">
          <Button variant={activeTab === "registrations" ? "neon" : "neon-outline"} onClick={() => setActiveTab("registrations")}>
            Hackathon Registrations
          </Button>
          <Button variant={activeTab === "members" ? "neon" : "neon-outline"} onClick={() => setActiveTab("members")}>
            Manage Astryx Members
          </Button>
        </div>

        {/* Table */}
        {activeTab === "registrations" ? (
        <Card className="border-primary/20 bg-card/80">
          <CardHeader>
            <CardTitle className="text-lg font-mono">Registrations</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-muted-foreground text-center py-8">Loading...</p>
            ) : registrations.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No registrations yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Team</TableHead>
                      <TableHead>Leader</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {registrations.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-semibold">{r.team_name}</TableCell>
                        <TableCell>
                          <div>
                            <p className="text-sm">{r.l_name}</p>
                            <p className="text-xs text-muted-foreground">{r.l_email}</p>
                          </div>
                        </TableCell>
                        <TableCell>{r.team_size}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="border-primary/50 text-primary">
                            {r.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(r.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                          <Button variant="ghost" size="icon" onClick={() => setSelected(r)}>
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(r.id)} className="text-destructive hover:text-destructive">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
        ) : (
        <Card className="border-primary/20 bg-card/80">
          <CardHeader>
            <CardTitle className="text-lg font-mono">Astryx Members</CardTitle>
          </CardHeader>
          <CardContent>
            {members.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No members found.</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Member ID</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead className="text-right">Blog Access</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {members.map((m) => (
                      <TableRow key={m.member_id}>
                        <TableCell className="font-semibold">{m.member_id}</TableCell>
                        <TableCell>{m.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="border-primary/50 text-primary uppercase text-[10px]">
                            {m.role}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button 
                            variant={m.can_write_post ? "neon" : "ghost"} 
                            size="sm" 
                            onClick={() => toggleBlogPermission(m.member_id, !!m.can_write_post)}
                            className={!m.can_write_post ? "text-muted-foreground border border-border" : ""}
                          >
                            <PenTool className="w-3 h-3 mr-2" />
                            {m.can_write_post ? "Revoke Access" : "Grant Publishing"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
        )}
      </div>

      {/* Detail Dialog */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-lg border-primary/20 bg-card">
          <DialogHeader>
            <DialogTitle className="text-primary font-mono">{selected?.team_name}</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <MemberDetail label="👑 Team Leader" name={selected.l_name} email={selected.l_email} phone={selected.l_phone} college={selected.l_college} />
              <MemberDetail label="Member 2" name={selected.m2_name} email={selected.m2_email} phone={selected.m2_phone} college={selected.m2_college} />
              <MemberDetail label="Member 3" name={selected.m3_name} email={selected.m3_email} phone={selected.m3_phone} college={selected.m3_college} />
              <MemberDetail label="Member 4" name={selected.m4_name} email={selected.m4_email} phone={selected.m4_phone} college={selected.m4_college} />
              <MemberDetail label="Member 5" name={selected.m5_name} email={selected.m5_email} phone={selected.m5_phone} college={selected.m5_college} />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPanel;
