"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, Lock, Mail, FolderOpen, Server, Filter, Shield, ChevronDown, ChevronUp, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useEmailStore } from "@/store/email-store";
import type { LoginResponse } from "@/lib/types";
import { toast } from "sonner";

// Quick-select popular providers
const POPULAR_PROVIDERS = [
  { name: "Gmail", domain: "gmail.com", hint: "Requires App Password" },
  { name: "Outlook", domain: "outlook.com", hint: "Regular password" },
  { name: "Yahoo", domain: "yahoo.com", hint: "Requires App Password" },
  { name: "iCloud", domain: "icloud.com", hint: "Requires App Password" },
];

export function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [folder, setFolder] = useState("INBOX");
  const [allowedFrom, setAllowedFrom] = useState("");
  const [imapServer, setImapServer] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const setLoggedIn = useEmailStore((s) => s.setLoggedIn);
  const storeSetAllowedFrom = useEmailStore((s) => s.setAllowedFrom);
  const storeSetImapServer = useEmailStore((s) => s.setImapServer);
  const storeSetFolder = useEmailStore((s) => s.setSelectedFolder);

  // Detect provider from email
  const detectedProvider = useCallback(() => {
    const domain = email.split("@")[1]?.toLowerCase();
    if (!domain) return null;
    if (["gmail.com", "googlemail.com"].includes(domain)) return { name: "Gmail", auto: true };
    if (["hotmail.com", "outlook.com", "live.com", "msn.com"].includes(domain)) return { name: "Outlook", auto: true };
    if (domain.includes("yahoo")) return { name: "Yahoo", auto: true };
    if (["icloud.com", "me.com", "mac.com"].includes(domain)) return { name: "iCloud", auto: true };
    if (domain) return { name: domain, auto: false };
    return null;
  }, [email]);

  const provider = detectedProvider();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!email.trim() || !password.trim()) {
      setErrorMessage("Please enter your email and password");
      return;
    }

    if (!email.includes("@")) {
      setErrorMessage("Please enter a valid email address");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          folder: folder.trim() || "INBOX",
          allowedFrom: allowedFrom.trim() || undefined,
          imapServer: imapServer.trim() || undefined,
        }),
      });

      const data: LoginResponse = await res.json();

      if (data.ok) {
        setLoggedIn(email.trim());
        storeSetAllowedFrom(allowedFrom.trim());
        storeSetImapServer(imapServer.trim());
        storeSetFolder(folder.trim() || "INBOX");

        const serverMsg = data.server ? ` (via ${data.server})` : "";
        toast.success(`Connected successfully${serverMsg}`);
      } else {
        setErrorMessage(data.error || data.message || "Authentication failed");
      }
    } catch {
      setErrorMessage("Connection error. Please check your network.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleProviderClick = (domain: string) => {
    const currentLocal = email.split("@")[0];
    if (currentLocal) {
      setEmail(`${currentLocal}@${domain}`);
    } else {
      setEmail(`@${domain}`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background gradient effect */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-primary/5" />
      <div className="absolute top-1/4 -left-32 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 -right-32 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-md"
      >
        {/* Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-primary/10 border border-primary/20 mb-4">
            <Shield className="w-7 h-7 text-primary" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            MailVault
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Secure IMAP Client
          </p>
        </div>

        {/* Login Card */}
        <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
          <CardHeader className="pb-4">
            <CardDescription className="text-center text-sm">
              Sign in with your email credentials to connect to any IMAP server
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">
                  Email Address
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setErrorMessage(""); }}
                    className="pl-9"
                    autoComplete="email"
                    required
                  />
                </div>
                {/* Provider detection badge */}
                <AnimatePresence>
                  {provider && (
                    <motion.div
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      className="flex items-center gap-2"
                    >
                      <Badge
                        variant={provider.auto ? "default" : "outline"}
                        className="text-[10px] h-5"
                      >
                        <Zap className="h-2.5 w-2.5 mr-1" />
                        {provider.auto ? `${provider.name} - Auto-detected` : provider.name}
                      </Badge>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">
                  Password
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setErrorMessage(""); }}
                    className="pl-9 pr-9"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Folder */}
              <div className="space-y-2">
                <Label htmlFor="folder" className="text-sm font-medium">
                  Default Folder
                </Label>
                <div className="relative">
                  <FolderOpen className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="folder"
                    type="text"
                    placeholder="INBOX"
                    value={folder}
                    onChange={(e) => setFolder(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              {/* Advanced Settings Toggle */}
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
              >
                {showAdvanced ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                {showAdvanced ? "Hide" : "Show"} advanced settings
              </button>

              <AnimatePresence>
                {showAdvanced && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    <Separator />

                    {/* Allowed From Filter */}
                    <div className="space-y-2">
                      <Label htmlFor="allowedFrom" className="text-sm font-medium">
                        Filter by Sender
                      </Label>
                      <div className="relative">
                        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="allowedFrom"
                          type="text"
                          placeholder="sender@example.com (optional)"
                          value={allowedFrom}
                          onChange={(e) => setAllowedFrom(e.target.value)}
                          className="pl-9"
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Only show emails from this sender address
                      </p>
                    </div>

                    {/* Custom IMAP Server */}
                    <div className="space-y-2">
                      <Label htmlFor="imapServer" className="text-sm font-medium">
                        Custom IMAP Server
                      </Label>
                      <div className="relative">
                        <Server className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="imapServer"
                          type="text"
                          placeholder="imap.example.com (optional)"
                          value={imapServer}
                          onChange={(e) => setImapServer(e.target.value)}
                          className="pl-9"
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Auto-detected from your email domain if not specified. Supports 60+ providers.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Error Message */}
              <AnimatePresence>
                {errorMessage && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive"
                  >
                    {errorMessage}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Submit */}
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
                size="lg"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                    Connecting...
                  </span>
                ) : (
                  "Connect"
                )}
              </Button>
            </form>

            {/* Quick provider selection */}
            <div className="mt-4">
              <p className="text-xs text-muted-foreground mb-2">Quick setup:</p>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_PROVIDERS.map((p) => (
                  <button
                    key={p.domain}
                    type="button"
                    onClick={() => handleProviderClick(p.domain)}
                    className="px-2.5 py-1 rounded-md text-[11px] bg-muted/50 border border-border/50 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Tips */}
            <div className="mt-4 p-3 rounded-lg bg-muted/50 border border-border/50">
              <p className="text-xs text-muted-foreground leading-relaxed">
                <span className="font-medium text-foreground/80">Tip:</span>{" "}
                Gmail and Yahoo require an App Password instead of your regular
                password. iCloud also requires a custom App Password. Outlook and most
                hosting providers accept your normal password. The IMAP server
                is auto-detected from your email domain for 60+ providers.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground/60 mt-6">
          MailVault - Secure IMAP Client
        </p>
      </motion.div>
    </div>
  );
}
