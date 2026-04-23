import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter as Router, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { Analytics } from "@vercel/analytics/react";
import React, { useEffect, useState, Suspense, lazy } from "react";
import { Loader2 } from "lucide-react";
import ErrorBoundary from "./components/ErrorBoundary";
import { supabase } from "@/integrations/supabase/client";
import { secureStorage } from "@/utils/storage";

// 🚀 HIGH PERFORMANCE: Route-based code splitting
const Index = lazy(() => import("./pages/Index"));
const Join = lazy(() => import("./pages/Join"));
const Admin = lazy(() => import("./pages/Admin"));
const MemberLogin = lazy(() => import("./pages/MemberLogin"));
const MemberDashboard = lazy(() => import("./pages/MemberDashboard"));
const HackathonLogin = lazy(() => import("./pages/HackathonLogin"));
const HackathonDashboard = lazy(() => import("./pages/HackathonDashboard"));
const HackathonRegister = lazy(() => import("./pages/HackathonRegister"));
const Attendance = lazy(() => import("./pages/Attendance"));
const ManageEvents = lazy(() => import("./pages/ManageEvents"));
const WriteBlog = lazy(() => import("./pages/WriteBlog"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Premium Loading Component
const PageLoader = () => (
  <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
    <div className="relative">
      <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
      <Loader2 className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-primary animate-pulse" size={24} />
    </div>
    <p className="text-[10px] font-mono font-bold uppercase tracking-[0.3em] text-primary/50">Initializing Secure Session</p>
  </div>
);

const queryClient = new QueryClient();

const App = () => {
  useEffect(() => {
    // 🛡️ Anti-Inspect Deterrents
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Disable F12, Ctrl+Shift+I (Inspect), Ctrl+Shift+J (Console), Ctrl+Shift+C (Element Selector), Ctrl+U (Source)
      if (
        e.key === "F12" ||
        (e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "J" || e.key === "C")) ||
        (e.ctrlKey && e.key === "U")
      ) {
        e.preventDefault();
      }
    };

    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("keydown", handleKeyDown);

    // ⛔ HIGH SECURITY: Intelligent Debugger Trap
    const trap = setInterval(() => {
      const startTime = performance.now();
      (function() {
        return (function() {
          return true;
        }["constructor"]("debugger")["call"]("action"));
      })();
      const endTime = performance.now();
      
      // If DevTools is open, the 'debugger' statement will pause execution,
      // creating a measurable delay.
      if (endTime - startTime > 50) {
        // DETECTED: Force immediate sanitization and exit
        sessionStorage.clear();
        localStorage.clear();
        window.location.replace("about:blank"); // Kill the page
      }
    }, 500);

    // ⛔ Console Wipe: Deterrent for inspection
    const clearer = setInterval(() => {
      if (window.console && (window.console as any)._commandLineAPI) {
        console.clear();
      }
    }, 1000);

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("keydown", handleKeyDown);
      clearInterval(trap);
      clearInterval(clearer);
    };
  }, []);

// ⚡ REAL-TIME: User Presence Tracking Component
const PresenceTracker = () => {
  const location = useLocation();
  const [authTrigger, setAuthTrigger] = useState(0);

  // Listen for Supabase Auth changes and poll for bypass session changes
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      setAuthTrigger(prev => prev + 1);
    });
    
    // Poll for bypass session changes (since they don't trigger events)
    const interval = setInterval(() => {
      setAuthTrigger(prev => prev + 1);
    }, 5000); // Check every 5s for snappy updates

    return () => {
      subscription.unsubscribe();
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    // 🛡️ SECURITY: Connection Guard
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key || url.includes('placeholder')) return;

    // Determine user identity for presence
    const admin = secureStorage.getItem('sb-hoaczwxlinmwlylncfur-auth-token');
    const member = secureStorage.getItem('club_member');
    const team = secureStorage.getItem('hackathon_team');
    
    let userType = 'visitor';
    // Use a truly unique ID for each connection to ensure accurate counts
    const connectionId = Math.random().toString(36).substring(2, 9);
    let userId = 'anon-' + connectionId;

    if (admin) { 
      userType = 'admin'; 
      userId = 'admin-' + (admin.id || 'session') + '-' + connectionId; 
    } else if (member) { 
      userType = 'member'; 
      userId = 'member-' + member.member_id + '-' + connectionId; 
    } else if (team) { 
      userType = 'team'; 
      userId = 'team-' + team.registration_id + '-' + connectionId; 
    }

    const channel = supabase.channel('online-users', {
      config: { presence: { key: userId } }
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        // Global sync handler could go here if needed
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          try {
            await channel.track({
              user_type: userType,
              online_at: new Date().toISOString(),
              screen: location.pathname,
              connection_id: connectionId
            });
          } catch (err) {
            console.error("Presence tracking failed:", err);
          }
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [location.pathname, authTrigger]);

  return null;
};



  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <Router>
            <PresenceTracker />
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/join" element={<Join />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/member-login" element={<MemberLogin />} />
                <Route path="/member-dashboard" element={<MemberDashboard />} />
                <Route path="/hackathon-login" element={<HackathonLogin />} />
                <Route path="/hackathon-dashboard" element={<HackathonDashboard />} />
                <Route path="/hackathon-register" element={<HackathonRegister />} />
                <Route path="/attendance" element={<Attendance />} />
                <Route path="/manage-events" element={<ManageEvents />} />
                <Route path="/write-blog" element={<WriteBlog />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </Router>
        </TooltipProvider>
        <Analytics />
        <SpeedInsights />
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
