import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter as Router, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { SECURE_ROUTES } from "./utils/routeSecurity";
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
import { AnimatePresence } from "framer-motion";
import PageTransition from "./components/PageTransition";
import ScrollToTop from "./components/ScrollToTop";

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
const Gallery = lazy(() => import("./pages/Gallery"));
const Members = lazy(() => import("./pages/Members"));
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



const AppContent = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // 🛡️ SECURITY: Legacy Route Redirection (Prevents Discovery)
    const legacyPaths: Record<string, string> = {
      "/admin": SECURE_ROUTES.ADMIN,
      "/join": SECURE_ROUTES.JOIN,
      "/member-login": SECURE_ROUTES.MEMBER_LOGIN,
      "/member-dashboard": SECURE_ROUTES.MEMBER_DASHBOARD,
      "/hackathon-login": SECURE_ROUTES.HACKATHON_LOGIN,
      "/hackathon-dashboard": SECURE_ROUTES.HACKATHON_DASHBOARD,
      "/hackathon-register": SECURE_ROUTES.HACKATHON_REGISTER,
      "/attendance": SECURE_ROUTES.ATTENDANCE,
      "/manage-events": SECURE_ROUTES.MANAGE_EVENTS,
      "/write-blog": SECURE_ROUTES.WRITE_BLOG,
      "/gallery": SECURE_ROUTES.GALLERY,
      "/members": SECURE_ROUTES.MEMBERS,
    };

    if (legacyPaths[location.pathname]) {
      console.warn("Security Intervention: Predictable Path Intercepted. Redirecting to Secure Node.");
      navigate(legacyPaths[location.pathname], { replace: true });
    }

    // 🛡️ Anti-Inspect Deterrents
    const handleContextMenu = (e: MouseEvent) => e.preventDefault();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F12" || (e.ctrlKey && e.shiftKey && ["I", "J", "C"].includes(e.key)) || (e.ctrlKey && e.key === "U")) {
        e.preventDefault();
      }
    };

    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("keydown", handleKeyDown);

    const trap = setInterval(() => {
      const startTime = performance.now();
      try {
        (function() { return (function() { return true; }["constructor"]("debugger")["call"]("action")); })();
      } catch(e) {}
      
      if (performance.now() - startTime > 100) {
        console.warn("Security Integrity Check: Operational Latency Detected");
      }
    }, 2000);

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("keydown", handleKeyDown);
      clearInterval(trap);
    };
  }, [location, navigate]);

  return (
    <>
      <ScrollToTop />
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<PageTransition><Index /></PageTransition>} />
          
          {/* 🛡️ OBFUSCATED SECURE ROUTES */}
          <Route path={SECURE_ROUTES.JOIN} element={<PageTransition><Join /></PageTransition>} />
          <Route path={SECURE_ROUTES.ADMIN} element={<PageTransition><Admin /></PageTransition>} />
          <Route path={SECURE_ROUTES.MEMBER_LOGIN} element={<PageTransition><MemberLogin /></PageTransition>} />
          <Route path={SECURE_ROUTES.MEMBER_DASHBOARD} element={<PageTransition><MemberDashboard /></PageTransition>} />
          <Route path={SECURE_ROUTES.HACKATHON_LOGIN} element={<PageTransition><HackathonLogin /></PageTransition>} />
          <Route path={SECURE_ROUTES.HACKATHON_DASHBOARD} element={<PageTransition><HackathonDashboard /></PageTransition>} />
          <Route path={SECURE_ROUTES.HACKATHON_REGISTER} element={<PageTransition><HackathonRegister /></PageTransition>} />
          <Route path={SECURE_ROUTES.ATTENDANCE} element={<PageTransition><Attendance /></PageTransition>} />
          <Route path={SECURE_ROUTES.MANAGE_EVENTS} element={<PageTransition><ManageEvents /></PageTransition>} />
          <Route path={SECURE_ROUTES.WRITE_BLOG} element={<PageTransition><WriteBlog /></PageTransition>} />
          <Route path={SECURE_ROUTES.GALLERY} element={<PageTransition><Gallery /></PageTransition>} />
          <Route path={SECURE_ROUTES.MEMBERS} element={<PageTransition><Members /></PageTransition>} />
          
          <Route path="*" element={<PageTransition><NotFound /></PageTransition>} />
        </Routes>
      </AnimatePresence>
    </>
  );
};

const App = () => {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <Router>
            <Suspense fallback={<PageLoader />}>
              <AppContent />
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
