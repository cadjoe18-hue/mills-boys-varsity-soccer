"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, ExternalLink, Film, User, X } from "lucide-react";
import { useTeam } from "@/context/TeamContext";
import { formatMatchDate } from "@/lib/schedule-utils";
import { getEmbedUrl, getLocalVideoObjectUrl, getSourceLabel } from "@/lib/video";
import { VideoClip } from "@/types/team";

interface VideoPlayerModalProps {
  clip: VideoClip | null;
  onClose: () => void;
}

export function VideoPlayerModal({ clip, onClose }: VideoPlayerModalProps) {
  const { state } = useTeam();
  const [localVideoUrl, setLocalVideoUrl] = useState<string | null>(null);

  useEffect(() => {
    let activeUrl: string | null = null;
    let cancelled = false;

    async function loadLocal() {
      if (clip?.sourceType === "upload" && clip.localFileKey) {
        const objUrl = await getLocalVideoObjectUrl(clip.localFileKey);
        if (!cancelled) {
          activeUrl = objUrl;
          setLocalVideoUrl(objUrl);
        } else if (objUrl) {
          URL.revokeObjectURL(objUrl);
        }
      } else {
        setLocalVideoUrl(null);
      }
    }

    loadLocal();
    return () => {
      cancelled = true;
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [clip]);

  useEffect(() => {
    if (!clip) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [clip, onClose]);

  if (!clip) return null;

  const embedUrl = getEmbedUrl(clip.sourceType, clip.url);
  const linkedMatch = clip.matchId ? state.matches.find((m) => m.id === clip.matchId) : null;
  const taggedPlayers = state.players.filter((p) => clip.playerIds.includes(p.id));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={clip.title}
    >
      <div
        className="w-full max-w-3xl overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#8B2331]/10 px-2.5 py-0.5 text-xs font-semibold text-[#8B2331] dark:bg-[#8B2331]/30 dark:text-rose-200">
                {clip.category}
              </span>
              <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                {getSourceLabel(clip.sourceType)}
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {formatMatchDate(clip.date)}
              </span>
            </div>
            <h3 className="mt-1.5 text-lg font-bold text-zinc-900 dark:text-white">
              {clip.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Player Area */}
        <div className="relative aspect-video w-full bg-zinc-950">
          {clip.sourceType === "upload" && (localVideoUrl || clip.url) ? (
            <video
              src={localVideoUrl || clip.url}
              controls
              autoPlay
              className="h-full w-full"
            />
          ) : embedUrl ? (
            <iframe
              src={embedUrl}
              title={clip.title}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center text-white">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#8B2331]/30 text-rose-200">
                <Film className="h-7 w-7" />
              </div>
              <div>
                <p className="text-base font-semibold">
                  Hosted on {getSourceLabel(clip.sourceType)}
                </p>
                <p className="mt-1 max-w-md text-xs text-zinc-300">
                  {getSourceLabel(clip.sourceType)} film opens directly in a new tab so you get full
                  playback controls, slow-motion, and fullscreen viewing.
                </p>
              </div>
              <a
                href={clip.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#8B2331] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#6B1823]"
              >
                Open in {getSourceLabel(clip.sourceType)}
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          )}
        </div>

        {/* Details Footer */}
        <div className="space-y-3 px-5 py-4">
          {clip.description && (
            <p className="text-sm text-zinc-600 dark:text-zinc-300">{clip.description}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              {linkedMatch && (
                <Link
                  href="/schedule"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                >
                  <Calendar className="h-3.5 w-3.5 text-[#8B2331]" />
                  Millis {linkedMatch.homeAway === "Away" ? "@" : "vs"} {linkedMatch.opponent}
                </Link>
              )}
              {taggedPlayers.map((p) => (
                <Link
                  key={p.id}
                  href={`/clips?player=${p.id}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:border-[#8B2331] hover:text-[#8B2331] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  <User className="h-3 w-3" />#{p.jerseyNumber} {p.firstName} {p.lastInitial}.
                </Link>
              ))}
            </div>

            {clip.url && clip.sourceType !== "upload" && (
              <a
                href={clip.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B2331] hover:underline dark:text-rose-300"
              >
                Open Source
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
