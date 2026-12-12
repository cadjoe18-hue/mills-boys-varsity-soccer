"use client";

import React from "react";
import Link from "next/link";
import { ExternalLink, MapPin, Shield } from "lucide-react";
import { useTeam } from "@/context/TeamContext";
import { getGoogleMapsDirectionsUrl } from "@/lib/schedule-utils";

export function Footer() {
  const { state, isDemoMode } = useTeam();

  return (
    <footer className="mt-auto border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white p-1 dark:border-zinc-800">
            <img
              src={state.settings.logoUrl || "/mills-logo.png"}
              alt="Millis Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-sm font-bold text-zinc-900 dark:text-white">
              {state.settings.teamName}
            </p>
            <a
              href={getGoogleMapsDirectionsUrl(
                [state.settings.homeFieldName, state.settings.homeFieldAddress]
                  .filter(Boolean)
                  .join(", ")
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-[#8B2331] hover:underline dark:text-zinc-400 dark:hover:text-rose-300"
              title="Get directions in Google Maps"
            >
              <MapPin className="h-3 w-3" />
              {state.settings.homeFieldName}
              {state.settings.homeFieldAddress ? ` · ${state.settings.homeFieldAddress}` : ""}
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-zinc-600 dark:text-zinc-400">
          <Link href="/" className="hover:text-[#8B2331] dark:hover:text-rose-300">
            Home
          </Link>
          <Link href="/schedule" className="hover:text-[#8B2331] dark:hover:text-rose-300">
            Schedule
          </Link>
          <Link href="/clips" className="hover:text-[#8B2331] dark:hover:text-rose-300">
            Video Clips
          </Link>
          <Link href="/roster" className="hover:text-[#8B2331] dark:hover:text-rose-300">
            Roster
          </Link>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 font-semibold text-[#8B2331] hover:underline dark:text-rose-300"
          >
            <Shield className="h-3.5 w-3.5" />
            Admin &amp; Handoff
          </Link>
          {isDemoMode && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
              Demo Mode
            </span>
          )}
        </div>
      </div>
    </footer>
  );
}
