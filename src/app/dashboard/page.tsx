"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Plus, LogOut, Calendar, Briefcase, FileText } from "lucide-react";
import Link from "next/link";

interface Session {
  id: string;
  role_title: string;
  job_description: string;
  created_at: string;
}

export default function Dashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [sessions, setSessions] = useState<Session[]>([]);

  useEffect(() => {
    const checkUserAndFetchData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        router.push("/");
        return;
      }
      
      setUser(session.user);

      // Fetch sessions
      const { data: sessionsData, error } = await supabase
        .from("sessions")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && sessionsData) {
        setSessions(sessionsData);
      }
      
      setLoading(false);
    };

    checkUserAndFetchData();
  }, [router]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-pulse-soft text-slate-400">Loading Dashboard...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 md:p-12 max-w-7xl mx-auto w-full animate-slide-up">
      <header className="flex flex-col md:flex-row md:items-center justify-between mb-12 gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Welcome back!</h1>
          <p className="text-slate-400">
            {user?.email}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/setup"
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 rounded-xl font-medium transition-colors shadow-lg shadow-blue-500/20"
          >
            <Plus className="w-5 h-5" />
            New Practice Session
          </Link>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-5 py-2.5 rounded-xl font-medium transition-colors border border-slate-700"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </header>

      <section>
        <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-blue-400" />
          Recent Sessions
        </h2>

        {sessions.length === 0 ? (
          <div className="glass-panel rounded-2xl p-12 flex flex-col items-center text-center">
            <div className="bg-slate-800/50 p-4 rounded-full mb-4">
              <Briefcase className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-xl font-medium mb-2">No sessions yet</h3>
            <p className="text-slate-400 max-w-sm mb-6">
              You haven't practiced any interviews yet. Start a new session to get AI-powered feedback.
            </p>
            <Link
              href="/setup"
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-6 py-3 rounded-xl font-medium transition-colors border border-slate-600"
            >
              Start Your First Session
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sessions.map((session) => (
              <Link href={`/session/${session.id}`} key={session.id}>
                <div className="glass-panel rounded-2xl p-6 hover:bg-slate-800/50 transition-all cursor-pointer group h-full flex flex-col">
                  <div className="flex items-start justify-between mb-4">
                    <div className="bg-blue-500/20 p-3 rounded-lg group-hover:bg-blue-500/30 transition-colors">
                      <FileText className="w-6 h-6 text-blue-400" />
                    </div>
                    <span className="text-xs font-medium text-slate-400 bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
                      {new Date(session.created_at).toLocaleDateString(undefined, { 
                        month: 'short', 
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </span>
                  </div>
                  <h3 className="text-xl font-semibold mb-2 group-hover:text-blue-400 transition-colors line-clamp-1">
                    {session.role_title}
                  </h3>
                  <p className="text-slate-400 text-sm line-clamp-3 mt-auto">
                    {session.job_description || "No job description provided."}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
