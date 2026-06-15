"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { ArrowLeft, Play, LayoutList, Briefcase, FileText, Sparkles } from "lucide-react";
import Link from "next/link";

export default function SetupSession() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);

  const [formData, setFormData] = useState({
    role_title: "",
    job_description: "",
    prep_notes: "",
  });

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/");
      } else {
        setUser(session.user);
      }
    };
    checkUser();
  }, [router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.role_title) return;
    
    setLoading(true);

    const { data, error } = await supabase
      .from("sessions")
      .insert([
        {
          user_id: user.id,
          role_title: formData.role_title,
          job_description: formData.job_description,
          prep_notes: formData.prep_notes,
        },
      ])
      .select()
      .single();

    setLoading(false);

    if (error) {
      console.error("Error creating session:", error);
      alert("Failed to create session. Please try again.");
    } else if (data) {
      router.push(`/session/${data.id}`);
    }
  };

  return (
    <div className="min-h-screen p-6 md:p-12 max-w-4xl mx-auto w-full animate-slide-up">
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-8">
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </Link>

      <header className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight mb-3">Setup Practice Session</h1>
        <p className="text-slate-400">
          Provide some context so our AI can tailor the interview questions and feedback specifically for you.
        </p>
      </header>

      <div className="glass-panel rounded-3xl p-8 md:p-10">
        <form onSubmit={handleSubmit} className="flex flex-col gap-8">
          
          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-blue-400" />
              Role Title <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              name="role_title"
              required
              placeholder="e.g., Senior Frontend Engineer"
              value={formData.role_title}
              onChange={handleChange}
              className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <LayoutList className="w-4 h-4 text-blue-400" />
              Job Description
            </label>
            <textarea
              name="job_description"
              rows={4}
              placeholder="Paste the job description here so the AI knows what the company is looking for..."
              value={formData.job_description}
              onChange={handleChange}
              className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-y"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-400" />
              Preparation Notes & Resume Highlights
            </label>
            <textarea
              name="prep_notes"
              rows={4}
              placeholder="List your key experiences, projects, or STAR method stories you want the AI to suggest while you answer..."
              value={formData.prep_notes}
              onChange={handleChange}
              className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-y"
            />
            <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-yellow-500" />
              The AI will use these notes to give you hints during the interview.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading || !formData.role_title}
            className="mt-4 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-4 rounded-xl font-semibold text-lg transition-all shadow-lg shadow-blue-500/20"
          >
            {loading ? "Creating Session..." : "Start Practice"}
            <Play className="w-5 h-5 fill-current" />
          </button>
        </form>
      </div>
    </div>
  );
}
