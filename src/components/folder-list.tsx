"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Inbox,
  Send,
  FileEdit,
  Trash2,
  AlertTriangle,
  Folder,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { useEmailStore } from "@/store/email-store";
import type { FoldersResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

const FOLDER_ICONS: Record<string, React.ElementType> = {
  INBOX: Inbox,
  Sent: Send,
  "Sent Items": Send,
  "Sent Mail": Send,
  Drafts: FileEdit,
  Trash: Trash2,
  Junk: AlertTriangle,
  Spam: AlertTriangle,
  "Spam Messages": AlertTriangle,
};

function getFolderIcon(name: string): React.ElementType {
  return FOLDER_ICONS[name] || Folder;
}

function FolderListSkeleton() {
  return (
    <div className="space-y-1 p-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-3 py-2">
          <Skeleton className="h-4 w-4 rounded" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-4 w-6" />
        </div>
      ))}
    </div>
  );
}

export function FolderList() {
  const selectedFolder = useEmailStore((s) => s.selectedFolder);
  const setSelectedFolder = useEmailStore((s) => s.setSelectedFolder);

  const {
    data,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useQuery<FoldersResponse>({
    queryKey: ["folders"],
    queryFn: async () => {
      const res = await fetch("/api/folders");
      if (!res.ok) throw new Error("Failed to fetch folders");
      return res.json();
    },
    refetchInterval: 60_000,
  });

  const folders = data?.folders || [];

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border/50">
        <h2 className="text-sm font-semibold text-foreground">Folders</h2>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => refetch()}
          disabled={isRefetching}
          aria-label="Refresh folders"
        >
          <RefreshCw
            className={cn("h-3.5 w-3.5", isRefetching && "animate-spin")}
          />
        </Button>
      </div>

      {/* Folder List */}
      <ScrollArea className="flex-1">
        {isLoading ? (
          <FolderListSkeleton />
        ) : isError ? (
          <div className="p-4 text-center">
            <p className="text-xs text-muted-foreground">
              Failed to load folders
            </p>
            <Button
              variant="link"
              size="sm"
              className="mt-1 text-xs"
              onClick={() => refetch()}
            >
              Retry
            </Button>
          </div>
        ) : folders.length === 0 ? (
          <div className="p-4 text-center">
            <p className="text-xs text-muted-foreground">No folders found</p>
          </div>
        ) : (
          <div className="p-2 space-y-0.5">
            {folders.map((folder, idx) => {
              const Icon = getFolderIcon(folder.name);
              const isSelected = folder.path === selectedFolder;

              return (
                <motion.button
                  key={folder.path}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.03, duration: 0.2 }}
                  onClick={() => setSelectedFolder(folder.path)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-all duration-150",
                    "hover:bg-accent/50",
                    isSelected
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-foreground/80"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isSelected ? "text-primary" : "text-muted-foreground"
                    )}
                  />
                  <span className="truncate flex-1 text-left">
                    {folder.name}
                  </span>
                  {folder.unseen > 0 && (
                    <Badge
                      variant={isSelected ? "default" : "secondary"}
                      className={cn(
                        "h-5 min-w-[20px] flex items-center justify-center text-[10px] px-1.5",
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "bg-primary/15 text-primary border-0"
                      )}
                    >
                      {folder.unseen > 99 ? "99+" : folder.unseen}
                    </Badge>
                  )}
                </motion.button>
              );
            })}
          </div>
        )}
      </ScrollArea>

      <Separator className="bg-border/50" />

      {/* Footer info */}
      <div className="px-4 py-2">
        <p className="text-[10px] text-muted-foreground/60">
          {folders.length} folder{folders.length !== 1 ? "s" : ""} available
        </p>
      </div>
    </div>
  );
}
