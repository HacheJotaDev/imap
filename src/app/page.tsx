"use client";

import { useEffect, useState } from "react";
import { useEmailStore } from "@/store/email-store";
import { LoginScreen } from "@/components/login-screen";
import { EmailApp } from "@/components/email-app";
import type { AuthStatusResponse } from "@/lib/types";
import { Shield } from "lucide-react";

export default function Home() {
  const isLoggedIn = useEmailStore((s) => s.isLoggedIn);
  const setLoggedIn = useEmailStore((s) => s.setLoggedIn);
  const setSelectedFolder = useEmailStore((s) => s.setSelectedFolder);
  const setAllowedFrom = useEmailStore((s) => s.setAllowedFrom);
  const setImapServer = useEmailStore((s) => s.setImapServer);

  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/auth/status");
        if (res.ok) {
          const data: AuthStatusResponse = await res.json();
          if (data.ok && data.email) {
            setLoggedIn(data.email);
            if (data.folder) setSelectedFolder(data.folder);
            if (data.allowedFrom) setAllowedFrom(data.allowedFrom);
            if (data.imapServer) setImapServer(data.imapServer);
          }
        }
      } catch {
        // Auth check failed, user is not logged in
      } finally {
        setIsChecking(false);
      }
    };

    checkAuth();
  }, [setLoggedIn, setSelectedFolder, setAllowedFrom, setImapServer]);

  if (isChecking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
            <Shield className="w-5 h-5 text-primary animate-pulse" />
          </div>
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" />
          </div>
          <p className="text-xs text-muted-foreground">Connecting...</p>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return <LoginScreen />;
  }

  return <EmailApp />;
}
