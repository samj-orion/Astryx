import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { LogOut, Users, Shield, Trash2, Eye, PenTool, Calendar, ClipboardCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Check, X as XIcon, Mail, Phone as PhoneIcon, GraduationCap, MapPin as MapPinIcon, Github as GithubIcon, Linkedin as LinkedinIcon } from "lucide-react";
import bcrypt from 'bcryptjs';

type Registration = {
  id: string;
  registration_id: string;
  team_name: string;
  team_size: number;
  l_name: string;
  l_email: string;
  l_phone: string;
  l_college: string;
  l_present: boolean | null;
  m2_name: string | null;
  m2_email: string | null;
  m2_phone: string | null;
  m2_college: string | null;
  m2_present: boolean | null;
  m3_name: string | null;
  m3_email: string | null;
  m3_phone: string | null;
  m3_college: string | null;
  m3_present: boolean | null;
  m4_name: string | null;
  m4_email: string | null;
  m4_phone: string | null;
  m4_college: string | null;
  m4_present: boolean | null;
  status: string;
  created_at: string;
  problem_statement?: string;
  project_link?: string;
};

interface ClubMember {
  member_id: string;
  name: string;
  role: string;
  can_write_post?: boolean;
  can_take_attendance?: boolean;
  can_manage_events?: boolean;
}

interface Application {
  id: string;
  name: string;
  email: string;
  phone: string;
  college: string;
  branch: string;
  year: string;
  experience: string;
  interests: string[];
  why_join: string;
  github_url: string;
  linkedin_url: string;
  status: string;
  created_at: string;
}

const AdminPanel = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"registrations" | "members" | "applications">("registrations");
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [members, setMembers] = useState<ClubMember[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Registration | null>(null);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);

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
    fetchApplications();
  };

  const fetchApplications = async () => {
    const { data } = await supabase
      .from("applications")
      .select("*")
      .eq("status", "pending")
      .order("created_at", { ascending: false });
    if (data) setApplications(data);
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

  const togglePermission = async (memberId: string, column: string, currentState: boolean) => {
    const { error } = await supabase.from("club_members").update({ [column]: !currentState } as any).eq("member_id", memberId);
    if (error) {
      toast({ title: "Database Error", description: `Could not update ${column}.`, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Permission updated." });
      fetchMembers();
    }
  };

  const handleAcceptApplication = async (app: Application) => {
    try {
      setLoading(true);
      // 1. Create the member account
      const passwordHash = bcrypt.hashSync(app.id, 10);
      const { error: memberError } = await supabase
        .from('club_members')
        .insert([{
          member_id: app.id,
          name: app.name,
          role: 'Member',
          password_hash: passwordHash,
          can_write_post: true,
          can_manage_events: false,
          can_take_attendance: true
        }]);

      if (memberError) throw memberError;

      // 2. Update application status
      const { error: appError } = await supabase
        .from('applications')
        .update({ status: 'accepted' })
        .eq('id', app.id);

      if (appError) throw appError;

      toast({ title: "Accepted", description: `${app.name} is now a club member.` });
      fetchApplications();
      fetchMembers();
      setSelectedApp(null);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleRejectApplication = async (id: string) => {
    if (!confirm("Are you sure you want to reject this application?")) return;
    const { error } = await supabase.from("applications").update({ status: "rejected" }).eq("id", id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Rejected", description: "Application moved to rejected." });
      fetchApplications();
      setSelectedApp(null);
    }
  };

  const handleConfirmRegistration = async (id: string) => {
    if (!confirm("Approve this hackathon team?")) return;
    const { error } = await supabase.from("hackathon_registrations").update({ status: "confirmed" }).eq("id", id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Confirmed", description: "Team registration approved." });
      fetchRegistrations();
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
        <div className="flex flex-wrap gap-4 mb-6">
          <Button variant={activeTab === "registrations" ? "neon" : "neon-outline"} onClick={() => setActiveTab("registrations")}>
            Hackathon Registrations
          </Button>
          <Button variant={activeTab === "applications" ? "neon" : "neon-outline"} onClick={() => setActiveTab("applications")}>
            Club Applications
            {applications.length > 0 && <Badge className="ml-2 bg-primary text-primary-foreground">{applications.length}</Badge>}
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
                          {r.status === 'pending' && (
                            <Button variant="ghost" size="icon" onClick={() => handleConfirmRegistration(r.id)} className="text-primary hover:text-primary">
                              <Check className="w-4 h-4" />
                            </Button>
                          )}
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
        ) : activeTab === "applications" ? (
          <Card className="border-primary/20 bg-card/80">
            <CardHeader>
              <CardTitle className="text-lg font-mono">Member Applications</CardTitle>
            </CardHeader>
            <CardContent>
              {applications.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No pending applications.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Applicant</TableHead>
                        <TableHead>College/Branch</TableHead>
                        <TableHead>Experience</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {applications.map((app) => (
                        <TableRow key={app.id}>
                          <TableCell>
                            <div>
                              <p className="text-sm font-semibold">{app.name}</p>
                              <p className="text-xs text-muted-foreground">{app.email}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <p className="text-sm">{app.college}</p>
                            <p className="text-xs text-muted-foreground">{app.branch} ({app.year})</p>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{app.experience}</Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {new Date(app.created_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="text-right space-x-2">
                            <Button variant="ghost" size="icon" onClick={() => setSelectedApp(app)}>
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleAcceptApplication(app)} className="text-primary hover:text-primary">
                              <Check className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleRejectApplication(app.id)} className="text-destructive hover:text-destructive">
                              <XIcon className="w-4 h-4" />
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
                        <TableHead className="text-center">Blog</TableHead>
                        <TableHead className="text-center">Events</TableHead>
                        <TableHead className="text-right">Attendance</TableHead>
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
                          <TableCell className="text-center">
                            <Button 
                              variant={m.can_write_post ? "neon" : "ghost"} 
                              size="icon" 
                              onClick={() => togglePermission(m.member_id, 'can_write_post', !!m.can_write_post)}
                              title={m.can_write_post ? "Revoke Blog" : "Grant Blog"}
                            >
                              <PenTool className="w-4 h-4" />
                            </Button>
                          </TableCell>
                          <TableCell className="text-center">
                            <Button 
                              variant={m.can_manage_events ? "neon" : "ghost"} 
                              size="icon" 
                              onClick={() => togglePermission(m.member_id, 'can_manage_events', !!m.can_manage_events)}
                              title={m.can_manage_events ? "Revoke Events" : "Grant Events"}
                            >
                              <Calendar className="w-4 h-4" />
                            </Button>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button 
                              variant={m.can_take_attendance ? "neon" : "ghost"} 
                              size="icon" 
                              onClick={() => togglePermission(m.member_id, 'can_take_attendance', !!m.can_take_attendance)}
                              title={m.can_take_attendance ? "Revoke Attendance" : "Grant Attendance"}
                            >
                              <ClipboardCheck className="w-4 h-4" />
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
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <MemberDetail label="👑 Team Leader" name={selected.l_name} email={selected.l_email} phone={selected.l_phone} college={selected.l_college} />
                <MemberDetail label="Member 2" name={selected.m2_name} email={selected.m2_email} phone={selected.m2_phone} college={selected.m2_college} />
                <MemberDetail label="Member 3" name={selected.m3_name} email={selected.m3_email} phone={selected.m3_phone} college={selected.m3_college} />
                <MemberDetail label="Member 4" name={selected.m4_name} email={selected.m4_email} phone={selected.m4_phone} college={selected.m4_college} />
              </div>

              <div className="space-y-4 pt-4 border-t border-border/50">
                <div className="space-y-2">
                  <p className="text-xs font-bold font-mono text-primary uppercase tracking-widest flex items-center gap-2">
                    <PenTool size={12} /> Problem Statement
                  </p>
                  <p className="text-sm leading-relaxed p-4 bg-secondary/50 rounded-xl border border-border/50 whitespace-pre-wrap">
                    {selected.problem_statement || "No problem statement submitted yet."}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold font-mono text-primary uppercase tracking-widest flex items-center gap-2">
                    <GithubIcon size={12} /> Project Link
                  </p>
                  {selected.project_link ? (
                    <a
                      href={selected.project_link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-sm text-primary hover:underline bg-primary/5 p-3 rounded-lg border border-primary/20 w-full"
                    >
                      <Eye size={14} /> {selected.project_link}
                    </a>
                  ) : (
                    <p className="text-sm text-muted-foreground italic p-4 bg-secondary/50 rounded-xl border border-border/50">
                      No link provided.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Application Detail Dialog */}
      <Dialog open={!!selectedApp} onOpenChange={() => setSelectedApp(null)}>
        <DialogContent className="max-w-2xl border-primary/20 bg-card overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-primary font-mono">// Applicant: {selectedApp?.name}</DialogTitle>
          </DialogHeader>
          {selectedApp && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Mail className="w-4 h-4" /> {selectedApp.email}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <PhoneIcon className="w-4 h-4" /> {selectedApp.phone}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <GraduationCap className="w-4 h-4" /> {selectedApp.college}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPinIcon className="w-4 h-4" /> {selectedApp.branch} (Year: {selectedApp.year})
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex gap-2">
                    {selectedApp.github_url && (
                      <a href={selectedApp.github_url} target="_blank" rel="noreferrer" className="p-2 bg-secondary rounded-lg hover:text-primary transition-colors">
                        <GithubIcon className="w-5 h-5" />
                      </a>
                    )}
                    {selectedApp.linkedin_url && (
                      <a href={selectedApp.linkedin_url} target="_blank" rel="noreferrer" className="p-2 bg-secondary rounded-lg hover:text-primary transition-colors">
                        <LinkedinIcon className="w-5 h-5" />
                      </a>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedApp.interests.map(i => (
                      <Badge key={i} variant="outline" className="text-[10px]">{i}</Badge>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold font-mono text-primary uppercase tracking-widest">Why Join?</p>
                <p className="text-sm leading-relaxed p-4 bg-secondary/50 rounded-xl border border-border/50">
                  {selectedApp.why_join}
                </p>
              </div>

              <div className="flex gap-4 pt-4 border-t border-border/50">
                <Button className="flex-1" onClick={() => handleAcceptApplication(selectedApp)}>
                  <Check className="w-4 h-4 mr-2" /> Accept & Create Member
                </Button>
                <Button variant="outline" className="flex-1 text-destructive border-destructive/20 hover:bg-destructive/10" onClick={() => handleRejectApplication(selectedApp.id)}>
                  <XIcon className="w-4 h-4 mr-2" /> Reject Application
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPanel;
