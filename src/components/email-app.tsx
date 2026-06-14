"use client";

import { useCallback } from "react";
import { motion } from "framer-motion";
import {
  Menu,
  LogOut,
  Shield,
  Inbox,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { FolderList } from "@/components/folder-list";
import { EmailList } from "@/components/email-list";
import { EmailViewer } from "@/components/email-viewer";
import { useEmailStore } from "@/store/email-store";
import { useIsMobile } from "@/hooks/use-mobile";
import { toast } from "sonner";

export function EmailApp() {
  const isMobile = useIsMobile();
  const userEmail = useEmailStore((s) => s.userEmail);
  const selectedFolder = useEmailStore((s) => s.selectedFolder);
  const selectedUid = useEmailStore((s) => s.selectedUid);
  const mobileView = useEmailStore((s) => s.mobileView);
  const setLoggedOut = useEmailStore((s) => s.setLoggedOut);
  const setSelectedUid = useEmailStore((s) => s.setSelectedUid);
  const setMobileView = useEmailStore((s) => s.setMobileView);

  const handleLogout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Continue with local logout even if API fails
    }
    setLoggedOut();
    toast.success("Signed out successfully");
  }, [setLoggedOut]);

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-2 border-b border-border/50 bg-card/50 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-3">
          {isMobile && (
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 md:hidden">
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <SheetHeader className="px-4 pt-4 pb-2">
                  <SheetTitle className="flex items-center gap-2 text-sm">
                    <Shield className="h-4 w-4 text-primary" />
                    MailVault
                  </SheetTitle>
                </SheetHeader>
                <Separator />
                <div className="h-full">
                  <FolderList />
                </div>
              </SheetContent>
            </Sheet>
          )}

          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary hidden sm:block" />
            <span className="text-sm font-semibold text-foreground hidden sm:block">
              MailVault
            </span>
          </div>

          {/* Current folder badge - mobile */}
          {isMobile && (
            <Badge
              variant="outline"
              className="text-xs border-primary/20 text-primary/80"
            >
              <Inbox className="h-3 w-3 mr-1" />
              {selectedFolder}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground hidden sm:block">
            {userEmail}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-xs text-muted-foreground hover:text-destructive"
            onClick={handleLogout}
          >
            <LogOut className="h-3.5 w-3.5 mr-1.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 min-h-0">
        {/* Desktop: Folder Sidebar */}
        {!isMobile && (
          <motion.aside
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
            className="w-[200px] border-r border-border/50 bg-card/30 shrink-0"
          >
            <FolderList />
          </motion.aside>
        )}

        {/* Desktop: Email List + Viewer */}
        {!isMobile && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.1 }}
              className="w-[350px] border-r border-border/50 bg-background shrink-0"
            >
              <EmailList />
            </motion.div>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.2 }}
              className="flex-1 min-w-0"
            >
              <EmailViewer />
            </motion.div>
          </>
        )}

        {/* Mobile: Single column view */}
        {isMobile && (
          <div className="flex-1 min-w-0">
            {mobileView === "list" ? (
              <EmailList />
            ) : (
              <EmailViewer />
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="flex items-center justify-center px-4 py-2 border-t border-border/50 bg-card/30 shrink-0">
        <p className="text-[10px] text-muted-foreground/40">
          MailVault - Secure IMAP Client
        </p>
      </footer>
    </div>
  );
}
