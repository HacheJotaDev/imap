"use client";

import { useState, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import {
  Search,
  RefreshCw,
  Mail,
  Flag,
  Paperclip,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useEmailStore } from "@/store/email-store";
import type { EmailListResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

function EmailListSkeleton() {
  return (
    <div className="space-y-0">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="px-4 py-3 border-b border-border/30">
          <div className="flex items-start gap-3">
            <Skeleton className="h-2 w-2 rounded-full mt-2 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-3 w-14" />
              </div>
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmailList() {
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);

  const selectedFolder = useEmailStore((s) => s.selectedFolder);
  const selectedUid = useEmailStore((s) => s.selectedUid);
  const setSelectedUid = useEmailStore((s) => s.setSelectedUid);
  const allowedFrom = useEmailStore((s) => s.allowedFrom);
  const setMobileView = useEmailStore((s) => s.setMobileView);

  const queryClient = useQueryClient();

  const {
    data,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useQuery<EmailListResponse>({
    queryKey: ["emails", selectedFolder, page, search, allowedFrom],
    queryFn: async () => {
      const params = new URLSearchParams({
        folder: selectedFolder,
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (search) params.set("search", search);
      if (allowedFrom) params.set("from", allowedFrom);

      const res = await fetch(`/api/emails?${params}`);
      if (!res.ok) throw new Error("Failed to fetch emails");
      return res.json();
    },
    enabled: !!selectedFolder,
    refetchInterval: 30_000,
  });

  const emails = data?.emails || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const handleSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setSearch(searchInput);
      setPage(1);
    },
    [searchInput]
  );

  const handleSelectEmail = useCallback(
    (uid: string) => {
      setSelectedUid(uid);
      setMobileView("detail");
    },
    [setSelectedUid, setMobileView]
  );

  return (
    <div className="flex flex-col h-full">
      {/* Search Bar */}
      <div className="px-3 py-2 border-b border-border/50">
        <form onSubmit={handleSearch} className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search emails..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-8 h-8 text-sm bg-muted/50 border-border/50"
          />
        </form>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border/30">
        <span className="text-xs text-muted-foreground">
          {isLoading ? "Loading..." : `${total} email${total !== 1 ? "s" : ""}`}
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={() => refetch()}
          disabled={isRefetching}
          aria-label="Refresh emails"
        >
          <RefreshCw
            className={cn("h-3 w-3", isRefetching && "animate-spin")}
          />
        </Button>
      </div>

      {/* Email List */}
      <ScrollArea className="flex-1">
        {isLoading ? (
          <EmailListSkeleton />
        ) : isError ? (
          <div className="p-6 text-center">
            <Mail className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              Failed to load emails
            </p>
            <Button
              variant="link"
              size="sm"
              className="mt-1 text-xs text-primary"
              onClick={() => refetch()}
            >
              Retry
            </Button>
          </div>
        ) : emails.length === 0 ? (
          <div className="p-6 text-center">
            <Mail className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              {search ? "No emails match your search" : "This folder is empty"}
            </p>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {emails.map((email, idx) => {
              const isUnread = !email.flags.includes("\\Seen");
              const isFlagged = email.flags.includes("\\Flagged");
              const isSelected = email.uid === selectedUid;

              return (
                <motion.div
                  key={email.uid}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: idx * 0.02, duration: 0.15 }}
                  onClick={() => handleSelectEmail(email.uid)}
                  className={cn(
                    "px-4 py-3 border-b border-border/30 cursor-pointer transition-colors duration-100",
                    isSelected
                      ? "bg-primary/10 border-l-2 border-l-primary"
                      : "hover:bg-accent/40 border-l-2 border-l-transparent",
                    isUnread && !isSelected && "bg-muted/20"
                  )}
                >
                  <div className="flex items-start gap-3">
                    {/* Unread indicator */}
                    <div className="mt-1.5 shrink-0">
                      {isUnread ? (
                        <div className="h-2 w-2 rounded-full bg-primary" />
                      ) : (
                        <div className="h-2 w-2 rounded-full bg-transparent" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "text-sm truncate",
                            isUnread
                              ? "font-semibold text-foreground"
                              : "text-foreground/70"
                          )}
                        >
                          {email.from || email.fromEmail}
                        </span>
                        <span className="text-[10px] text-muted-foreground whitespace-nowrap shrink-0">
                          {email.date && !isNaN(new Date(email.date).getTime())
                            ? formatDistanceToNow(new Date(email.date), {
                                addSuffix: false,
                              })
                            : ''}
                        </span>
                      </div>

                      <p
                        className={cn(
                          "text-sm truncate mt-0.5",
                          isUnread
                            ? "text-foreground/90"
                            : "text-muted-foreground"
                        )}
                      >
                        {email.subject || "(No subject)"}
                      </p>

                      {email.snippet && (
                        <p className="text-xs text-muted-foreground/60 truncate mt-0.5">
                          {email.snippet}
                        </p>
                      )}

                      {/* Flags row */}
                      <div className="flex items-center gap-2 mt-1">
                        {isFlagged && (
                          <Flag className="h-3 w-3 text-amber-500 fill-amber-500" />
                        )}
                        {email.hasAttachments && (
                          <Paperclip className="h-3 w-3 text-muted-foreground/50" />
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </ScrollArea>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-3 py-2 border-t border-border/50">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="h-3 w-3 mr-1" />
            Previous
          </Button>
          <span className="text-xs text-muted-foreground">
            {page} / {totalPages}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
            <ChevronRight className="h-3 w-3 ml-1" />
          </Button>
        </div>
      )}
    </div>
  );
}
