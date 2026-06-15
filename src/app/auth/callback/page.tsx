"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AuthCallback() {
  const router = useRouter();

  useEffect(() => {
    const handleAuth = async () => {
      // The Supabase client library automatically handles the oauth code exchange
      // when it initializes on this page. We just check if we have a session.
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (session) {
        router.push("/dashboard");
      } else if (error) {
        console.error("Auth callback error:", error);
        router.push("/");
      } else {
        // If session is not immediately available, listen for state changes
        const { data: authListener } = supabase.auth.onAuthStateChange(
          (event, session) => {
            if (session) {
              router.push("/dashboard");
            } else {
              router.push("/");
            }
          }
        );
        return () => {
          authListener.subscription.unsubscribe();
        };
      }
    };

    handleAuth();
  }, [router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-slate-400 bg-slate-950">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500 mb-4"></div>
      <p>Completing login, please wait...</p>
    </div>
  );
}
