"use client";

import React, { useState } from "react";
import { Film, Link2, Star, Trash2, Upload } from "lucide-react";
import { useTeam } from "@/context/TeamContext";
import { formatMatchDate } from "@/lib/schedule-utils";
import { detectClipSource, getSourceLabel } from "@/lib/video";
import { ClipCategory } from "@/types/team";

const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB
const CATEGORIES: ClipCategory[] = ["Goals", "Saves", "Highlights", "Full Game"];

export function ClipsManager() {
  const {
    selectedSeasonId,
    selectedSeason,
    seasonMatches,
    seasonPlayers,
    seasonClips,
    currentAdmin,
    addClip,
    updateClip,
    deleteClip,
  } = useTeam();

  const [mode, setMode] = useState<"link" | "upload">("link");
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState<ClipCategory>("Highlights");
  const [matchId, setMatchId] = useState<string>("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [duration, setDuration] = useState("");
  const [description, setDescription] = useState("");
  const [playerIds, setPlayerIds] = useState<string[]>([]);
  const [featured, setFeatured] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const togglePlayer = (id: string) => {
    setPlayerIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const picked = e.target.files?.[0] || null;
    if (!picked) {
      setFile(null);
      return;
    }
    if (picked.size > MAX_FILE_BYTES) {
      setError(
        "File is over 50 MB. For longer game videos, upload to YouTube/Hudl/Veo and paste the link instead."
      );
      setFile(null);
      return;
    }
    setFile(picked);
    if (!title) {
      setTitle(picked.name.replace(/\.[^.]+$/, ""));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!title.trim()) {
      setError("Please enter a clip title.");
      return;
    }

    if (mode === "link" && !url.trim()) {
      setError("Please paste a YouTube, Hudl, Veo, or Google Drive link.");
      return;
    }

    if (mode === "upload" && !file) {
      setError("Please select an MP4, MOV, or WebM file (max 50 MB).");
      return;
    }

    setSubmitting(true);
    try {
      const sourceType = mode === "upload" ? "upload" : detectClipSource(url);
      await addClip(
        {
          seasonId: selectedSeasonId,
          matchId: matchId || null,
          title: title.trim(),
          description: description.trim() || undefined,
          category,
          sourceType,
          url: mode === "upload" ? "" : url.trim(),
          duration: duration.trim() || undefined,
          date,
          playerIds,
          featured,
          uploadedBy: currentAdmin?.name || "Team Admin",
        },
        mode === "upload" ? file : null
      );

      setTitle("");
      setUrl("");
      setFile(null);
      setDescription("");
      setDuration("");
      setPlayerIds([]);
      setFeatured(false);
      setSuccess("Clip imported and published to the Clips page!");
    } catch {
      setError("Could not save video clip. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Add Clip Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
              Import Video Clip ({selectedSeason?.label})
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Paste a link from YouTube, Hudl, Veo, or Google Drive — or upload a short clip up to 50 MB.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-700 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setMode("link")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                mode === "link"
                  ? "bg-[#8B2331] text-white"
                  : "text-zinc-600 dark:text-zinc-300"
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              Paste Link
            </button>
            <button
              type="button"
              onClick={() => setMode("upload")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                mode === "upload"
                  ? "bg-[#8B2331] text-white"
                  : "text-zinc-600 dark:text-zinc-300"
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              Upload File (≤50MB)
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Clip Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Game-Winning Header vs Burlingame"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          {mode === "link" ? (
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Video URL (YouTube, Hudl, Veo, or Google Drive) *
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>
          ) : (
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Video File (MP4 / MOV / WebM, max 50 MB) *
              </label>
              <input
                type="file"
                accept="video/mp4,video/quicktime,video/webm"
                onChange={handleFileChange}
                className="w-full rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-3 py-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#8B2331] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white dark:border-zinc-700 dark:bg-zinc-950"
              />
              {file && (
                <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                  Selected: {file.name} ({(file.size / (1024 * 1024)).toFixed(1)} MB)
                </p>
              )}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ClipCategory)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Link to Match (Optional)
            </label>
            <select
              value={matchId}
              onChange={(e) => setMatchId(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            >
              <option value="">General / Not tied to a match</option>
              {seasonMatches.map((m) => (
                <option key={m.id} value={m.id}>
                  {formatMatchDate(m.date)} · Millis {m.homeAway === "Away" ? "@" : "vs"} {m.opponent}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Duration (Optional)
            </label>
            <input
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g., 0:45 or 3:20"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Short Description (Optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Quick note about the play or highlight..."
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          {/* Tag Players */}
          <div className="sm:col-span-2">
            <label className="mb-2 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Tag Players (makes clip show up on their profile)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {seasonPlayers.map((p) => {
                const selected = playerIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => togglePlayer(p.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      selected
                        ? "bg-[#8B2331] text-white"
                        : "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                    }`}
                  >
                    #{p.jerseyNumber} {p.firstName} {p.lastInitial}.
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="h-4 w-4 rounded accent-[#8B2331]"
            />
            Feature this clip on the Home page
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-[#8B2331] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6B1823] disabled:opacity-50"
          >
            <Film className="h-4 w-4" />
            {submitting ? "Saving..." : "Publish Clip"}
          </button>
        </div>

        {error && (
          <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
            {error}
          </p>
        )}
        {success && (
          <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            {success}
          </p>
        )}
      </form>

      {/* Existing Clips List */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="text-base font-bold text-zinc-900 dark:text-white">
          Published Clips ({seasonClips.length})
        </h3>
        <div className="mt-4 divide-y divide-zinc-100 dark:divide-zinc-800">
          {seasonClips.length === 0 ? (
            <p className="py-6 text-center text-sm text-zinc-500">No clips in this season yet.</p>
          ) : (
            seasonClips.map((clip) => (
              <div
                key={clip.id}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#8B2331]/10 px-2 py-0.5 text-[11px] font-semibold text-[#8B2331] dark:bg-[#8B2331]/30 dark:text-rose-200">
                      {clip.category}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      {getSourceLabel(clip.sourceType)} · {formatMatchDate(clip.date)}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm font-semibold text-zinc-900 dark:text-white">
                    {clip.title}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateClip(clip.id, { featured: !clip.featured })}
                    title="Toggle Featured on Home Page"
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                      clip.featured
                        ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                        : "border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                    }`}
                  >
                    <Star className={`h-3.5 w-3.5 ${clip.featured ? "fill-current" : ""}`} />
                    {clip.featured ? "Featured" : "Feature"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteClip(clip.id)}
                    aria-label="Delete clip"
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-zinc-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
