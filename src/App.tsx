import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { Analytics } from "@vercel/analytics/react";

import Index from "./pages/Index";
import Join from "./pages/Join";
import Admin from "./pages/Admin";
import MemberLogin from "./pages/MemberLogin";
import MemberDashboard from "./pages/MemberDashboard";
import HackathonLogin from "./pages/HackathonLogin";
import HackathonDashboard from "./pages/HackathonDashboard";
import HackathonRegister from "./pages/HackathonRegister";
import Attendance from "./pages/Attendance";
import ManageEvents from "./pages/ManageEvents";
import WriteBlog from "./pages/WriteBlog";
import NotFound from "./pages/NotFound";

import { useEffect } from "react";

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
    // This will pause the website execution if Inspect/Console is opened
    const trap = setInterval(() => {
      (function() {
        (function a() {
          try {
            (function b(i) {
              if (("" + i / i).length !== 1 || i % 20 === 0) {
                (function() {}).constructor("debugger")();
              } else {
                debugger;
              }
              b(++i);
            })(0);
          } catch (e) {
            setTimeout(a, 50);
          }
        })();
      })();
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
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <Router>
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
      </Router>
    </TooltipProvider>
    <Analytics />
    <SpeedInsights />
  </QueryClientProvider>
);
};

export default App;
