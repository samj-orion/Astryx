import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { Analytics } from "@vercel/analytics/react";
import React, { useEffect, Suspense, lazy } from "react";
import { Loader2 } from "lucide-react";
import ErrorBoundary from "./components/ErrorBoundary";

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

    // ⛔ HIGH SECURITY: Debugger Trap
    const trap = setInterval(() => {
      const startTime = Date.now();
      debugger;
      const endTime = Date.now();
      // If DevTools is open, the 'debugger' statement will pause execution,
      // creating a significant delay between startTime and endTime.
      if (endTime - startTime > 100) {
        window.location.reload(); // Force reload if they try to inspect
      }
    }, 100);

    // ⛔ Console Wipe: Clears any logs instantly
    const clearer = setInterval(() => {
      console.clear();
    }, 100);

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("keydown", handleKeyDown);
      clearInterval(trap);
      clearInterval(clearer);
    };
  }, []);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <Router>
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
