"use client";

import { useEffect, useRef, useState } from "react";
import { Crown, MessageCircle, Send, Users, X } from "lucide-react";
import { cn, getInitials, timeAgo } from "@/lib/utils";
import type { ChatMessage, WatchPartyParticipantState } from "@/lib/types";

interface WatchPartySidebarProps {
  open: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  participants: WatchPartyParticipantState[];
  currentParticipantId: string;
  onSendMessage: (text: string) => void;
  onSendReaction: (emoji: string) => void;
}

const REACTIONS = ["🔥", "😂", "😍", "😮", "👏", "💀", "❤️", "🎬"];

export function WatchPartySidebar({
  open,
  onClose,
  messages,
  participants,
  currentParticipantId,
  onSendMessage,
  onSendReaction,
}: WatchPartySidebarProps) {
  const [tab, setTab] = useState<"chat" | "people">("chat");
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const wasNearBottomRef = useRef(true);

  const activeCount = participants.filter((p) => p.isActive).length;

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    if (wasNearBottomRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  const handleScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    wasNearBottomRef.current = distance < 80;
  };

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setText("");
  };

  return (
    <aside
      className={cn(
        "flex h-full min-h-0 flex-col rounded-2xl border border-white/[0.08] bg-[#121216]/90 backdrop-blur-md transition-all",
        open ? "opacity-100" : "hidden lg:flex",
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3">
        <div className="flex items-center gap-1 rounded-lg bg-white/[0.04] p-1">
          <button
            type="button"
            onClick={() => setTab("chat")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
              tab === "chat" ? "bg-white/[0.1] text-white" : "text-[#A1A1AA] hover:text-white",
            )}
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Chat
          </button>
          <button
            type="button"
            onClick={() => setTab("people")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
              tab === "people" ? "bg-white/[0.1] text-white" : "text-[#A1A1AA] hover:text-white",
            )}
          >
            <Users className="h-3.5 w-3.5" />
            People
            <span className="ml-0.5 tabular-nums text-[#71717A]">{activeCount}</span>
          </button>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {tab === "chat" ? (
        <>
          <div
            ref={listRef}
            onScroll={handleScroll}
            className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4"
          >
            {messages.length === 0 && (
              <div className="py-10 text-center">
                <MessageCircle className="mx-auto h-8 w-8 text-[#3F3F46]" />
                <p className="mt-3 text-sm font-medium text-white">No messages yet</p>
                <p className="mt-1 text-xs text-[#71717A]">Say hi to get the party started.</p>
              </div>
            )}
            {messages.map((msg) => {
              const isSelf = msg.participantId === currentParticipantId;
              const isSystem = msg.kind === "system";
              const isReaction = msg.kind === "reaction";

              if (isSystem) {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <p className="rounded-full bg-white/[0.04] px-3 py-1 text-[11px] text-[#A1A1AA]">
                      {msg.message}
                    </p>
                  </div>
                );
              }

              if (isReaction) {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <p className="rounded-full bg-white/[0.04] px-3 py-1 text-[11px] text-[#A1A1AA]">
                      <span className="font-medium text-[#D4D4D8]">{msg.participantName}</span>{" "}
                      reacted {msg.message}
                    </p>
                  </div>
                );
              }

              return (
                <div key={msg.id} className={cn("flex gap-2.5", isSelf && "flex-row-reverse")}>
                  <div
                    className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                    style={{ backgroundColor: msg.avatarColor }}
                    title={msg.participantName}
                  >
                    {getInitials(msg.participantName)}
                  </div>
                  <div className={cn("max-w-[80%]", isSelf && "items-end")}>
                    <div className={cn("flex items-baseline gap-2", isSelf && "flex-row-reverse")}>
                      <span className="text-[11px] font-medium text-[#D4D4D8]">
                        {isSelf ? "You" : msg.participantName}
                      </span>
                      <span className="text-[10px] text-[#71717A]">{timeAgo(msg.createdAt)}</span>
                    </div>
                    <div
                      className={cn(
                        "mt-1 rounded-2xl px-3 py-2 text-sm leading-relaxed",
                        isSelf
                          ? "rounded-tr-md bg-[#0EA5E9]/20 text-[#E0F2FE]"
                          : "rounded-tl-md bg-white/[0.06] text-[#E4E4E7]",
                      )}
                    >
                      {msg.message}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-white/[0.08] p-3">
            <div className="mb-2 flex items-center gap-1 overflow-x-auto pb-1 scrollbar-hide">
              {REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => onSendReaction(emoji)}
                  className="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white/[0.04] text-base transition-transform hover:scale-110 hover:bg-white/[0.08]"
                  aria-label={`React with ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
            </div>
            <form onSubmit={submit} className="flex items-center gap-2">
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Send a message..."
                maxLength={500}
                className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#18181D] px-3 text-sm text-white placeholder:text-[#71717A] outline-none focus:border-[#0EA5E9]/50"
              />
              <button
                type="submit"
                disabled={!text.trim()}
                className="inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[#0EA5E9] text-white transition-colors hover:bg-[#38BDF8] disabled:opacity-40"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.14em] text-[#71717A]">
            In this room ({participants.length})
          </p>
          <div className="space-y-2">
            {participants.map((p) => {
              const isSelf = p.participantId === currentParticipantId;
              return (
                <div
                  key={p.id}
                  className="flex items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2.5"
                >
                  <div className="relative">
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: p.avatarColor }}
                    >
                      {getInitials(p.name)}
                    </div>
                    <span
                      className={cn(
                        "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#121216]",
                        p.isActive ? "bg-[#10B981]" : "bg-[#52525B]",
                      )}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">
                      {p.name}
                      {isSelf && <span className="ml-1 text-[#71717A]">(you)</span>}
                    </p>
                    <p className="text-[11px] text-[#71717A]">
                      {p.isActive ? "Active now" : "Away"}
                    </p>
                  </div>
                  {p.isHost && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                      <Crown className="h-3 w-3" />
                      Host
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-6 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
            <p className="text-xs font-medium text-white">Host controls</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#71717A]">
              The host can control playback, switch episodes, and change the source for everyone in the room.
            </p>
          </div>
        </div>
      )}
    </aside>
  );
}
