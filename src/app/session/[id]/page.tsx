"use client";

import { useEffect, useState, useRef, use } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Mic, Send, StopCircle, ArrowLeft, Lightbulb, CheckCircle2, AlertCircle, Sparkles } from "lucide-react";
import Link from "next/link";

interface Session {
  id: string;
  role_title: string;
  job_description: string;
  prep_notes: string;
}

export default function PracticeRoom({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  const [sessionData, setSessionData] = useState<Session | null>(null);
  const [input, setInput] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  
  // AI Response states
  const [intent, setIntent] = useState<string | null>(null);
  const [suggestedPoints, setSuggestedPoints] = useState<string[] | null>(null);
  const [feedback, setFeedback] = useState<any | null>(null);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const fetchSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/");
        return;
      }

      const { data, error } = await supabase
        .from("sessions")
        .select("*")
        .eq("id", id)
        .single();

      if (error || !data) {
        console.error("Session not found", error);
        router.push("/dashboard");
      } else {
        setSessionData(data);
      }
      setLoading(false);
    };

    fetchSession();

    // Setup Web Speech API
    if (typeof window !== "undefined") {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        
        recognition.onresult = (event: any) => {
          let fullTranscript = '';
          for (let i = 0; i < event.results.length; ++i) {
            fullTranscript += event.results[i][0].transcript;
          }
          setInput(fullTranscript);
        };

        recognition.onerror = (event: any) => {
          console.error("Speech recognition error", event.error);
          setIsRecording(false);
        };

        recognitionRef.current = recognition;
      }
    }
  }, [id, router]);

  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    } else {
      setInput("");
      recognitionRef.current?.start();
      setIsRecording(true);
    }
  };

  const handleSubmit = async () => {
    if (!input.trim() || !sessionData) return;
    
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    }

    setProcessing(true);
    setIntent(null);
    setSuggestedPoints(null);
    setFeedback(null);

    try {
      const res = await fetch("/api/gemini/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: input.trim(),
          sessionContext: {
            role_title: sessionData.role_title,
            job_description: sessionData.job_description,
            prep_notes: sessionData.prep_notes,
          }
        }),
      });

      const data = await res.json();
      
      if (data.error) throw new Error(data.error);

      setIntent(data.intent);
      if (data.intent === "interviewer_question") {
        setSuggestedPoints(data.suggested_points);
      } else if (data.intent === "interviewee_answer") {
        setFeedback(data.feedback);
      }
    } catch (error) {
      console.error(error);
      alert("Failed to process input.");
    } finally {
      setProcessing(false);
    }
  };

  if (loading || !sessionData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-pulse-soft text-slate-400">Loading Session...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col p-4 md:p-8 max-w-6xl mx-auto w-full animate-slide-up">
      <header className="flex items-center justify-between mb-8 pb-6 border-b border-slate-800">
        <div>
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-2 text-sm">
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
          <h1 className="text-2xl font-bold">{sessionData.role_title}</h1>
        </div>
        <div className="bg-blue-500/10 text-blue-400 px-4 py-2 rounded-full text-sm font-medium border border-blue-500/20">
          Practice Room Active
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 flex-1">
        {/* Left Column: Input area */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="glass-panel p-6 rounded-2xl flex-1 flex flex-col">
            <h2 className="text-lg font-semibold mb-4 text-slate-200">Your Input</h2>
            <textarea
              className="flex-1 w-full bg-slate-900/50 border border-slate-700 rounded-xl p-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all resize-none min-h-[200px]"
              placeholder="Type your question or answer here, or use the microphone to speak..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            
            <div className="flex items-center justify-between mt-4">
              {recognitionRef.current ? (
                <button
                  onClick={toggleRecording}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-all ${
                    isRecording 
                      ? "bg-red-500/20 text-red-400 border border-red-500/50 animate-pulse-soft" 
                      : "bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700"
                  }`}
                >
                  {isRecording ? <StopCircle className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  {isRecording ? "Stop Recording" : "Use Microphone"}
                </button>
              ) : (
                <div className="text-sm text-yellow-500/80 bg-yellow-500/10 px-3 py-1.5 rounded-lg">
                  Speech Recognition not supported in this browser.
                </div>
              )}

              <button
                onClick={handleSubmit}
                disabled={processing || !input.trim()}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl font-medium transition-all shadow-lg"
              >
                {processing ? "Processing..." : "Analyze"}
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: AI Output */}
        <div className="flex flex-col gap-6">
          {processing && (
            <div className="glass-panel p-8 rounded-2xl flex flex-col items-center justify-center text-center h-full">
              <div className="w-12 h-12 rounded-full border-4 border-blue-500 border-t-transparent animate-spin mb-4"></div>
              <p className="text-slate-300 font-medium">AI is analyzing your input...</p>
            </div>
          )}

          {!processing && !intent && (
             <div className="glass-panel p-8 rounded-2xl flex flex-col items-center justify-center text-center h-full border-dashed border-slate-700 bg-slate-900/30">
                <Sparkles className="w-10 h-10 text-slate-500 mb-4" />
                <h3 className="text-lg font-medium text-slate-300 mb-2">Awaiting Input</h3>
                <p className="text-sm text-slate-500">
                  Type a common interview question to get suggested points, or type your answer to get instant feedback.
                </p>
             </div>
          )}

          {/* Suggested Points View */}
          {!processing && intent === "interviewer_question" && suggestedPoints && (
            <div className="glass-panel p-6 rounded-2xl h-full animate-slide-up border-yellow-500/30 bg-gradient-to-b from-yellow-500/5 to-transparent">
              <div className="flex items-center gap-2 mb-6">
                <Lightbulb className="w-6 h-6 text-yellow-500" />
                <h3 className="text-xl font-semibold text-yellow-50">Suggested Points</h3>
              </div>
              <p className="text-sm text-slate-400 mb-6">
                Based on your prep notes, make sure to hit these points in your answer:
              </p>
              <ul className="space-y-4">
                {suggestedPoints.map((point, idx) => (
                  <li key={idx} className="flex gap-3 text-slate-200 bg-slate-800/50 p-3 rounded-lg">
                    <span className="text-yellow-500 font-bold shrink-0">{idx + 1}.</span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Feedback View */}
          {!processing && intent === "interviewee_answer" && feedback && (
            <div className="glass-panel p-6 rounded-2xl h-full animate-slide-up overflow-y-auto">
              <div className="flex items-center gap-2 mb-6">
                <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                <h3 className="text-xl font-semibold">Answer Feedback</h3>
              </div>
              
              <div className="flex gap-4 mb-6">
                <div className="flex-1 bg-slate-800/80 p-4 rounded-xl text-center border border-slate-700">
                  <div className="text-sm text-slate-400 mb-1">Clarity</div>
                  <div className="text-2xl font-bold text-white">{feedback.clarity_score}<span className="text-sm text-slate-500">/10</span></div>
                </div>
                <div className="flex-1 bg-slate-800/80 p-4 rounded-xl text-center border border-slate-700">
                  <div className="text-sm text-slate-400 mb-1">Structure</div>
                  <div className="text-2xl font-bold text-white">{feedback.structure_score}<span className="text-sm text-slate-500">/10</span></div>
                </div>
              </div>

              <div className="mb-6">
                <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-2">Review</h4>
                <p className="text-slate-200 bg-slate-800/50 p-4 rounded-xl leading-relaxed">
                  {feedback.feedback_text}
                </p>
              </div>

              {feedback.missing_points && feedback.missing_points.length > 0 && (
                <div className="mb-6">
                  <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-orange-400" />
                    Missing Points
                  </h4>
                  <ul className="list-disc list-inside text-slate-300 space-y-1 ml-1">
                    {feedback.missing_points.map((pt: string, idx: number) => (
                      <li key={idx}>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {feedback.better_wording && (
                <div>
                  <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-2">Try saying it like this:</h4>
                  <p className="text-emerald-100 bg-emerald-500/10 p-4 rounded-xl border border-emerald-500/20 italic">
                    "{feedback.better_wording}"
                  </p>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
