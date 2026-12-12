"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CalendarPlus,
  Clock,
  ExternalLink,
  Film,
  MapPin,
  Play,
  Trophy,
  Users,
} from "lucide-react";
import { VideoPlayerModal } from "@/components/VideoPlayerModal";
import { useTeam } from "@/context/TeamContext";
import {
  calculateRecord,
  downloadIcsFile,
  formatMatchDate,
  formatMatchTime,
  generateMatchesIcs,
  getGoogleMapsDirectionsUrl,
  getMatchResultBadge,
} from "@/lib/schedule-utils";
import { getSourceLabel, getYouTubeThumbnail } from "@/lib/video";
import { VideoClip } from "@/types/team";

export default function HomePage() {
  const { state, selectedSeason, seasonMatches, seasonClips, seasonPlayers } = useTeam();
  const [activeClip, setActiveClip] = useState<VideoClip | null>(null);

  const record = useMemo(() => calculateRecord(seasonMatches), [seasonMatches]);

  const [todayIso, setTodayIso] = useState<string>("");

  useEffect(() => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    setTodayIso(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`);
  }, []);

  const nextMatch = useMemo(() => {
    if (selectedSeason?.isCompleted) return null;
    return (
      seasonMatches.find(
        (m) => m.status === "Upcoming" && (!todayIso || m.date >= todayIso)
      ) || null
    );
  }, [seasonMatches, todayIso, selectedSeason?.isCompleted]);

  const isSeasonOver = Boolean(selectedSeason?.isCompleted) || (!nextMatch && seasonMatches.length > 0);

  const latestResult = useMemo(() => {
    const finals = seasonMatches.filter((m) => m.status === "Final");
    return finals.length > 0 ? finals[finals.length - 1] : null;
  }, [seasonMatches]);

  const featuredClips = useMemo(() => {
    const featured = seasonClips.filter((c) => c.featured);
    const list = featured.length > 0 ? featured : seasonClips;
    return list.slice(0, 3);
  }, [seasonClips]);

  const latestResultBadge = latestResult ? getMatchResultBadge(latestResult) : null;

  return (
    <div className="pb-14">
      {/* Maroon & White Hero Banner */}
      <section className="relative overflow-hidden border-b border-zinc-200 bg-gradient-to-br from-[#8B2331] via-[#741B27] to-[#4E1019] text-white dark:border-zinc-800">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-rose-300/10 blur-3xl" />

        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-5">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white p-2.5 shadow-xl ring-4 ring-white/15 sm:h-24 sm:w-24">
              <img
                src={state.settings.logoUrl || "/mills-logo.png"}
                alt="Millis Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide text-rose-100 backdrop-blur-xs">
                <Trophy className="h-3.5 w-3.5" />
                {selectedSeason?.label || "Current"} Varsity Season
              </span>
              <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                {state.settings.teamName}
              </h1>
              <p className="mt-1.5 max-w-xl text-sm text-rose-100/90 sm:text-base">
                {state.settings.subtitle}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/schedule"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#8B2331] shadow-sm transition-transform hover:scale-[1.02] hover:bg-rose-50"
                >
                  <Calendar className="h-4 w-4" />
                  Full Schedule
                </Link>
                <Link
                  href="/clips"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20"
                >
                  <Film className="h-4 w-4" />
                  Watch Video Clips ({seasonClips.length})
                </Link>
              </div>
            </div>
          </div>

          {/* Season Record Stat Card */}
          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-white/15 bg-black/20 p-4 backdrop-blur-xs sm:min-w-[290px]">
            <div className="text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-200">
                Record
              </p>
              <p className="mt-1 text-2xl font-extrabold text-white">
                {record.wins}-{record.losses}-{record.ties}
              </p>
              <p className="text-[11px] text-rose-100/75">W - L - T</p>
            </div>
            <div className="border-x border-white/15 px-3 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-200">
                Goals
              </p>
              <p className="mt-1 text-2xl font-extrabold text-white">
                {record.goalsFor}
                <span className="text-sm font-normal text-rose-200">:{record.goalsAgainst}</span>
              </p>
              <p className="text-[11px] text-rose-100/75">For : Against</p>
            </div>
            <div className="text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-200">
                Roster
              </p>
              <p className="mt-1 text-2xl font-extrabold text-white">{seasonPlayers.length}</p>
              <p className="text-[11px] text-rose-100/75">Players</p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-10 px-4 pt-8 sm:px-6">
        {/* Next Match & Latest Result */}
        <section className="grid gap-5 md:grid-cols-2">
          {/* Next Match / Season Over Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8B2331] dark:text-rose-300">
                  {isSeasonOver ? (
                    <>
                      <Trophy className="h-3.5 w-3.5" />
                      Season Over
                    </>
                  ) : (
                    <>
                      <Calendar className="h-3.5 w-3.5" />
                      Next Match
                    </>
                  )}
                </span>
                {nextMatch ? (
                  <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                    {nextMatch.homeAway} · {nextMatch.competition}
                  </span>
                ) : isSeasonOver ? (
                  <span className="rounded-full bg-[#8B2331]/10 px-2.5 py-0.5 text-xs font-semibold text-[#8B2331] dark:bg-[#8B2331]/30 dark:text-rose-200">
                    {selectedSeason?.label} Final
                  </span>
                ) : null}
              </div>

              {nextMatch ? (
                <div className="mt-4">
                  <h2 className="text-2xl font-extrabold text-zinc-900 dark:text-white">
                    Millis {nextMatch.homeAway === "Away" ? "@" : "vs"} {nextMatch.opponent}
                  </h2>
                  <div className="mt-3 space-y-1.5 text-sm text-zinc-600 dark:text-zinc-300">
                    <p className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-zinc-400" />
                      {formatMatchDate(nextMatch.date)} at {formatMatchTime(nextMatch.time)}
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-[#8B2331] dark:text-rose-300" />
                      <a
                        href={getGoogleMapsDirectionsUrl(nextMatch.location)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#8B2331] hover:underline dark:text-rose-300"
                        title="Get exact directions in Google Maps"
                      >
                        {nextMatch.location}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </p>
                  </div>
                  {nextMatch.notes && (
                    <p className="mt-3 rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-600 dark:bg-zinc-800/70 dark:text-zinc-300">
                      {nextMatch.notes}
                    </p>
                  )}
                </div>
              ) : isSeasonOver ? (
                <div className="mt-4">
                  <h2 className="text-2xl font-extrabold text-zinc-900 dark:text-white">
                    Season Over
                  </h2>
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
                    The {selectedSeason?.label} varsity season has wrapped up with a{" "}
                    <strong className="text-zinc-900 dark:text-white">
                      {record.wins}-{record.losses}-{record.ties}
                    </strong>{" "}
                    recorded record across {seasonMatches.length} matches.
                  </p>
                  <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                    Relive the season by browsing full match results and game film below.
                  </p>
                </div>
              ) : (
                <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">
                  No upcoming matches scheduled for {selectedSeason?.label}.
                </p>
              )}
            </div>

            {nextMatch ? (
              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() =>
                    downloadIcsFile(
                      generateMatchesIcs([nextMatch], state.settings.teamName),
                      `millis-vs-${nextMatch.opponent.toLowerCase().replace(/\s+/g, "-")}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#8B2331] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#6B1823]"
                >
                  <CalendarPlus className="h-3.5 w-3.5" />
                  Add to Calendar (.ics)
                </button>
                <Link
                  href="/schedule"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-600 hover:text-[#8B2331] dark:text-zinc-300 dark:hover:text-rose-300"
                >
                  See all matches <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : isSeasonOver ? (
              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                <Link
                  href="/schedule"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#8B2331] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#6B1823]"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  View Season Results
                </Link>
                <Link
                  href="/clips"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-600 hover:text-[#8B2331] dark:text-zinc-300 dark:hover:text-rose-300"
                >
                  Watch Season Film <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : null}
          </div>

          {/* Latest Result Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  <Trophy className="h-3.5 w-3.5" />
                  Latest Result
                </span>
                {latestResultBadge && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      latestResultBadge === "W"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                        : latestResultBadge === "L"
                        ? "bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300"
                        : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                    }`}
                  >
                    {latestResultBadge === "W"
                      ? "WIN"
                      : latestResultBadge === "L"
                      ? "LOSS"
                      : "DRAW"}
                  </span>
                )}
              </div>

              {latestResult ? (
                <div className="mt-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 className="text-2xl font-extrabold text-zinc-900 dark:text-white">
                      Millis {latestResult.homeAway === "Away" ? "@" : "vs"} {latestResult.opponent}
                    </h2>
                    <span className="text-3xl font-black tracking-tight text-[#8B2331] dark:text-rose-300">
                      {latestResult.millsScore} – {latestResult.opponentScore}
                    </span>
                  </div>
                  <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-sm text-zinc-500 dark:text-zinc-400">
                    <span>
                      {formatMatchDate(latestResult.date)} · {latestResult.competition} ·
                    </span>
                    <a
                      href={getGoogleMapsDirectionsUrl(latestResult.location)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#8B2331] hover:underline dark:text-rose-300"
                      title="Get exact directions in Google Maps"
                    >
                      {latestResult.location}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </p>
                  {latestResult.notes && (
                    <p className="mt-3 rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-600 dark:bg-zinc-800/70 dark:text-zinc-300">
                      {latestResult.notes}
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">
                  No completed matches recorded yet for {selectedSeason?.label}.
                </p>
              )}
            </div>

            {latestResult && (
              <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-4 dark:border-zinc-800">
                <Link
                  href={`/clips?match=${latestResult.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B2331] hover:underline dark:text-rose-300"
                >
                  <Film className="h-3.5 w-3.5" />
                  Watch clips from this match
                </Link>
                <Link
                  href="/schedule"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                >
                  All results <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Featured Video Clips */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-zinc-900 dark:text-white">
                Featured Video Clips
              </h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Latest highlights, goals, saves, and match film from {selectedSeason?.label}
              </p>
            </div>
            <Link
              href="/clips"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#8B2331] hover:underline dark:text-rose-300"
            >
              All Clips <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {featuredClips.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center dark:border-zinc-700 dark:bg-zinc-900">
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                No clips uploaded for {selectedSeason?.label} yet.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featuredClips.map((clip) => {
                const thumb = getYouTubeThumbnail(clip.url);
                const match = clip.matchId
                  ? state.matches.find((m) => m.id === clip.matchId)
                  : null;
                return (
                  <button
                    key={clip.id}
                    type="button"
                    onClick={() => setActiveClip(clip)}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#8B2331]/40 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-zinc-900">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={clip.title}
                          className="h-full w-full object-cover opacity-90 transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#8B2331]/80 to-zinc-900">
                          <Film className="h-10 w-10 text-white/60" />
                        </div>
                      )}
                      <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors group-hover:bg-black/40">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#8B2331] text-white shadow-lg transition-transform group-hover:scale-110">
                          <Play className="ml-0.5 h-5 w-5 fill-current" />
                        </span>
                      </div>
                      <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                        {clip.category}
                      </span>
                      {clip.duration && (
                        <span className="absolute bottom-2.5 right-2.5 rounded bg-black/75 px-1.5 py-0.5 text-[11px] font-mono text-white">
                          {clip.duration}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <h3 className="line-clamp-2 text-sm font-bold text-zinc-900 group-hover:text-[#8B2331] dark:text-white dark:group-hover:text-rose-300">
                          {clip.title}
                        </h3>
                        {clip.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">
                            {clip.description}
                          </p>
                        )}
                      </div>
                      <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                        <span>
                          {match
                            ? `Millis ${match.homeAway === "Away" ? "@" : "vs"} ${match.opponent}`
                            : formatMatchDate(clip.date)}
                        </span>
                        <span className="font-medium">{getSourceLabel(clip.sourceType)}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick Access Strip */}
        <section className="grid gap-4 sm:grid-cols-3">
          <Link
            href="/schedule"
            className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-5 transition-colors hover:border-[#8B2331]/40 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#8B2331]/10 text-[#8B2331] dark:bg-[#8B2331]/25 dark:text-rose-200">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-zinc-900 dark:text-white">Game Schedule</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Dates, locations &amp; calendar export
              </p>
            </div>
          </Link>
          <Link
            href="/clips"
            className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-5 transition-colors hover:border-[#8B2331]/40 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#8B2331]/10 text-[#8B2331] dark:bg-[#8B2331]/25 dark:text-rose-200">
              <Film className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-zinc-900 dark:text-white">Match Film &amp; Clips</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Filter by player, match, or category
              </p>
            </div>
          </Link>
          <Link
            href="/roster"
            className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-5 transition-colors hover:border-[#8B2331]/40 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#8B2331]/10 text-[#8B2331] dark:bg-[#8B2331]/25 dark:text-rose-200">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-zinc-900 dark:text-white">Varsity Roster</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Click any player to watch their clips
              </p>
            </div>
          </Link>
        </section>
      </div>

      <VideoPlayerModal clip={activeClip} onClose={() => setActiveClip(null)} />
    </div>
  );
}
