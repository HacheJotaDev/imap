"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { format } from "date-fns";
import {
  ArrowLeft,
  MailOpen,
  Mail,
  Flag,
  Trash2,
  Paperclip,
  Download,
  Shield,
  AlertTriangle,
  Copy,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useEmailStore } from "@/store/email-store";
import type { EmailDetailResponse } from "@/lib/types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

function EmailViewerSkeleton() {
  return (
    <div className="p-6 space-y-4">
      <Skeleton className="h-6 w-3/4" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-4 w-1/2" />
      </div>
      <Separator />
      <div className="space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-4/6" />
      </div>
    </div>
  );
}

function EmptyViewer() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-center h-full text-center p-6"
    >
      <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
        <MailOpen className="h-8 w-8 text-muted-foreground/40" />
      </div>
      <h3 className="text-lg font-medium text-muted-foreground/60">
        Select an email to read
      </h3>
      <p className="text-sm text-muted-foreground/40 mt-1">
        Choose an email from the list to view its contents
      </p>
    </motion.div>
  );
}

export function EmailViewer() {
  const selectedFolder = useEmailStore((s) => s.selectedFolder);
  const selectedUid = useEmailStore((s) => s.selectedUid);
  const setSelectedUid = useEmailStore((s) => s.setSelectedUid);
  const setMobileView = useEmailStore((s) => s.setMobileView);

  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery<EmailDetailResponse>({
    queryKey: ["email", selectedFolder, selectedUid],
    queryFn: async () => {
      const params = new URLSearchParams({ folder: selectedFolder });
      const res = await fetch(`/api/emails/${selectedUid}?${params}`);
      if (!res.ok) throw new Error("Failed to fetch email");
      return res.json();
    },
    enabled: !!selectedUid,
    refetchOnWindowFocus: false,
  });

  const email = data?.email;

  const handleFlag = async (action: "read" | "unread" | "flag" | "unflag") => {
    if (!selectedUid) return;

    try {
      const res = await fetch("/api/emails/flags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: selectedFolder, uid: selectedUid, action }),
      });

      const result = await res.json();
      if (result.ok) {
        toast.success(
          action === "read"
            ? "Marked as read"
            : action === "unread"
            ? "Marked as unread"
            : action === "flag"
            ? "Flagged"
            : "Unflagged"
        );
        queryClient.invalidateQueries({ queryKey: ["emails"] });
        queryClient.invalidateQueries({ queryKey: ["email"] });
        queryClient.invalidateQueries({ queryKey: ["folders"] });
      } else {
        toast.error("Failed to update flag");
      }
    } catch {
      toast.error("Failed to update flag");
    }
  };

  const handleDelete = async () => {
    if (!selectedUid) return;

    try {
      const params = new URLSearchParams({ folder: selectedFolder });
      const res = await fetch(`/api/emails/${selectedUid}?${params}`, {
        method: "DELETE",
      });

      const result = await res.json();
      if (result.ok) {
        toast.success("Email deleted");
        setSelectedUid(null);
        setMobileView("list");
        queryClient.invalidateQueries({ queryKey: ["emails"] });
        queryClient.invalidateQueries({ queryKey: ["folders"] });
      } else {
        toast.error("Failed to delete email");
      }
    } catch {
      toast.error("Failed to delete email");
    }
  };

  const handleCopyEmail = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast.success("Copied to clipboard");
    }).catch(() => {
      toast.error("Failed to copy");
    });
  };

  const handleDownloadAttachment = (uid: string, partId: string, filename: string) => {
    const url = `/api/emails/attachments/${uid}/${partId}?folder=${encodeURIComponent(selectedFolder)}`;
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
  };

  const isUnread = email ? !email.flags.includes("\\Seen") : false;
  const isFlagged = email ? email.flags.includes("\\Flagged") : false;

  if (!selectedUid) {
    return <EmptyViewer />;
  }

  if (isLoading) {
    return <EmailViewerSkeleton />;
  }

  if (isError || !email) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-6">
        <AlertTriangle className="h-8 w-8 text-muted-foreground/40 mb-2" />
        <p className="text-sm text-muted-foreground">
          Failed to load this email
        </p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="flex flex-col h-full"
    >
      {/* Top Bar - Mobile back + Actions */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-border/50 shrink-0">
        {/* Mobile back button */}
        <Button
          variant="ghost"
          size="sm"
          className="md:hidden h-8 text-xs"
          onClick={() => {
            setSelectedUid(null);
            setMobileView("list");
          }}
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back
        </Button>
        <div className="hidden md:block" />

        {/* Actions */}
        <TooltipProvider>
          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => handleFlag(isUnread ? "read" : "unread")}
                >
                  {isUnread ? (
                    <MailOpen className="h-4 w-4" />
                  ) : (
                    <Mail className="h-4 w-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {isUnread ? "Mark as read" : "Mark as unread"}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => handleFlag(isFlagged ? "unflag" : "flag")}
                >
                  <Flag
                    className={cn(
                      "h-4 w-4",
                      isFlagged && "fill-amber-500 text-amber-500"
                    )}
                  />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {isFlagged ? "Remove flag" : "Flag email"}
              </TooltipContent>
            </Tooltip>

            <AlertDialog>
              <Tooltip>
                <TooltipTrigger asChild>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive/70 hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                </TooltipTrigger>
                <TooltipContent>Delete email</TooltipContent>
              </Tooltip>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Email</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action will permanently delete this email from your
                    mailbox. This cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDelete}
                    className="bg-destructive text-white hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </TooltipProvider>
      </div>

      {/* Email Header */}
      <div className="px-6 py-4 border-b border-border/30 shrink-0">
        <h1 className="text-xl font-semibold text-foreground leading-tight">
          {email.subject || "(No subject)"}
        </h1>

        <div className="mt-3 space-y-1.5">
          <div className="flex items-center gap-2 group">
            <span className="text-xs font-medium text-muted-foreground w-8">
              From
            </span>
            <span className="text-sm text-foreground">
              {email.from || email.fromEmail}
            </span>
            {email.fromEmail && email.from && (
              <span className="text-xs text-muted-foreground">
                &lt;{email.fromEmail}&gt;
              </span>
            )}
            <button
              onClick={() => handleCopyEmail(email.fromEmail)}
              className="opacity-0 group-hover:opacity-100 transition-opacity"
              aria-label="Copy email address"
            >
              <Copy className="h-3 w-3 text-muted-foreground hover:text-foreground" />
            </button>
          </div>

          {email.to && (
            <div className="flex items-center gap-2 group">
              <span className="text-xs font-medium text-muted-foreground w-8">
                To
              </span>
              <span className="text-sm text-foreground/70 truncate">
                {email.to}
              </span>
              <button
                onClick={() => handleCopyEmail(email.to)}
                className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                aria-label="Copy recipients"
              >
                <Copy className="h-3 w-3 text-muted-foreground hover:text-foreground" />
              </button>
            </div>
          )}

          {email.cc && (
            <div className="flex items-center gap-2 group">
              <span className="text-xs font-medium text-muted-foreground w-8">
                Cc
              </span>
              <span className="text-sm text-foreground/70 truncate">
                {email.cc}
              </span>
              <button
                onClick={() => handleCopyEmail(email.cc)}
                className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                aria-label="Copy CC recipients"
              >
                <Copy className="h-3 w-3 text-muted-foreground hover:text-foreground" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground w-8">
              Date
            </span>
            <span className="text-sm text-foreground/70">
              {email.date && !isNaN(new Date(email.date).getTime())
                ? format(new Date(email.date), "EEEE, MMMM d, yyyy 'at' h:mm a")
                : 'Unknown date'}
            </span>
          </div>

          {/* Flags / Attachments row */}
          <div className="flex items-center gap-2 mt-1">
            {isFlagged && (
              <Badge
                variant="outline"
                className="text-[10px] h-5 border-amber-500/30 text-amber-500"
              >
                <Flag className="h-2.5 w-2.5 mr-1 fill-amber-500" />
                Flagged
              </Badge>
            )}
            {isUnread && (
              <Badge
                variant="outline"
                className="text-[10px] h-5 border-primary/30 text-primary"
              >
                Unread
              </Badge>
            )}
            {email.hasAttachments && email.attachments.length > 0 && (
              <Badge
                variant="outline"
                className="text-[10px] h-5 border-border text-muted-foreground"
              >
                <Paperclip className="h-2.5 w-2.5 mr-1" />
                {email.attachments.length} attachment
                {email.attachments.length !== 1 ? "s" : ""}
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Attachments */}
      {email.hasAttachments && email.attachments.length > 0 && (
        <div className="px-6 py-3 border-b border-border/30 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            {email.attachments.map((att, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-muted/50 border border-border/50 text-xs hover:bg-muted/80 transition-colors"
              >
                <Paperclip className="h-3 w-3 text-muted-foreground" />
                <span className="text-foreground/80 truncate max-w-[120px]">
                  {att.filename}
                </span>
                <span className="text-muted-foreground/60">
                  {att.size > 1024 * 1024
                    ? `${(att.size / (1024 * 1024)).toFixed(1)}MB`
                    : `${(att.size / 1024).toFixed(0)}KB`}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-5 w-5 hover:text-primary"
                  onClick={() => handleDownloadAttachment(email.uid, att.partId, att.filename)}
                  aria-label={`Download ${att.filename}`}
                >
                  <Download className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Email Body */}
      <ScrollArea className="flex-1">
        <div className="p-6">
          {email.html && email.html.trim() ? (
            <div className="relative">
              <div className="flex items-center gap-1.5 mb-3 text-[10px] text-muted-foreground/50">
                <Shield className="h-3 w-3" />
                <span>Rendered in a sandboxed frame</span>
              </div>
              <iframe
                srcDoc={email.html}
                sandbox="allow-same-origin"
                className="w-full min-h-[300px] border border-border/30 rounded-md bg-white email-content-frame"
                title="Email content"
                style={{ height: "100%", minHeight: "400px" }}
                onLoad={(e) => {
                  const iframe = e.target as HTMLIFrameElement;
                  try {
                    const doc = iframe.contentDocument;
                    if (doc && doc.body) {
                      const height = doc.body.scrollHeight;
                      iframe.style.height = `${height + 40}px`;
                    }
                  } catch {
                    // Cross-origin, ignore
                  }
                }}
              />
            </div>
          ) : email.text && email.text.trim() ? (
            <pre className="whitespace-pre-wrap font-sans text-sm text-foreground/80 leading-relaxed">
              {email.text}
            </pre>
          ) : (
            <div className="text-center py-12">
              <Mail className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                This email has no displayable content
              </p>
            </div>
          )}
        </div>
      </ScrollArea>
    </motion.div>
  );
}
