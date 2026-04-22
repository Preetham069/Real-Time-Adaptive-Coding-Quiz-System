"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { LogOut, Home, PlayCircle, BookOpen } from "lucide-react";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [username, setUsername] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/");
      return;
    }
    fetch("/users/me", {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (!data.username) router.push("/");
        setUsername(data.username);
      })
      .catch(() => router.push("/"));
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-card border-r border-border flex flex-col">
        <div className="p-6 border-b border-border flex items-center justify-between">
          <h2 className="text-xl font-bold bg-gradient-to-r from-primary to-indigo-400 bg-clip-text text-transparent">
            AI Quiz Gen
          </h2>
          <div className="md:hidden"><ThemeToggle /></div>
        </div>

        <nav className="flex-1 p-4 flex flex-col gap-2">
          <Link href="/dashboard" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-primary/10 hover:text-primary transition-colors text-foreground/80 font-medium">
            <Home className="w-5 h-5" /> Dashboard
          </Link>
          <Link href="/dashboard/generate" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-primary/10 hover:text-primary transition-colors text-foreground/80 font-medium">
            <PlayCircle className="w-5 h-5" /> New Quiz
          </Link>
        </nav>

        <div className="p-4 border-t border-border mt-auto">
          <div className="flex items-center justify-between mb-4">
            <Link href="/dashboard/profile" className="flex items-center gap-2 hover:bg-primary/10 p-2 rounded-lg transition-colors group w-full">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                {username.charAt(0).toUpperCase()}
              </div>
              <span className="font-medium text-sm truncate">{username}</span>
            </Link>
            <div className="hidden md:block"><ThemeToggle /></div>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full px-4 py-2 text-sm text-red-500 hover:bg-red-500/10 rounded-lg transition-colors border border-transparent hover:border-red-500/20"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-10 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
