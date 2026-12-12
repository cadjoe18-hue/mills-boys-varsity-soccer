"use client";

import React, { useState } from "react";
import { Calendar, Check, Film, Sparkles, Trash2, Upload } from "lucide-react";
import { useTeam } from "@/context/TeamContext";
import {
  HudlParsedClip,
  HudlParsedMatch,
  parseHudlClipsText,
  parseHudlScheduleText,
} from "@/lib/hudl-parser";
import { formatMatchDate } from "@/lib/schedule-utils";
import { detectClipSource } from "@/lib/video";
import { ClipCategory } from "@/types/team";

const CATEGORIES: ClipCategory[] = ["Goals", "Saves", "Highlights", "Full Game"];

export function HudlImporter() {
  const {
    state,
    selectedSeasonId,
    selectedSeason,
    seasonMatches,
    currentAdmin,
    bulkImportMatches,
    addClip,
  } = useTeam();

  const [mode, setMode] = useState<"schedule" | "clips">("schedule");

  // Schedule & Scores state
  const [scheduleInput, setScheduleInput] = useState("");
  const [parsedMatches, setParsedMatches] = useState<HudlParsedMatch[]>([]);
  const [scheduleMsg, setScheduleMsg] = useState<string | null>(null);

  // Clips batch state
  const [clipsInput, setClipsInput] = useState("");
  const [parsedClips, setParsedClips] = useState<HudlParsedClip[]>([]);
  const [clipsMsg, setClipsMsg] = useState<string | null>(null);
  const [importingClips, setImportingClips] = useState(false);

  const handleScheduleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setScheduleInput(text);
    setParsedMatches(parseHudlScheduleText(text, state.settings.homeFieldName));
    setScheduleMsg(null);
  };

  const handleParseSchedule = () => {
    setParsedMatches(parseHudlScheduleText(scheduleInput, state.settings.homeFieldName));
    setScheduleMsg(null);
  };

  const handleImportMatches = async () => {
    if (parsedMatches.length === 0) return;
    const count = await bulkImportMatches(
      selectedSeasonId,
      parsedMatches.map(({ rawLine: _ignored, ...rest }) => rest)
    );
    setParsedMatches([]);
    setScheduleInput("");
    setScheduleMsg(
      `Imported ${count} matches & scores into ${selectedSeason?.label}! You can edit any missing details in the Schedule tab.`
    );
  };

  const handleParseClips = () => {
    setParsedClips(parseHudlClipsText(clipsInput));
    setClipsMsg(null);
  };

  const handleImportClips = async () => {
    if (parsedClips.length === 0) return;
    setImportingClips(true);
    try {
      for (const c of parsedClips) {
        await addClip({
          seasonId: selectedSeasonId,
          matchId: c.matchId,
          title: c.title.trim() || "Hudl Clip",
          category: c.category,
          sourceType: detectClipSource(c.url),
          url: c.url.trim(),
          date: c.date,
          playerIds: [],
          featured: false,
          uploadedBy: currentAdmin?.name || "Team Admin",
        });
      }
      const count = parsedClips.length;
      setParsedClips([]);
      setClipsInput("");
      setClipsMsg(
        `Imported ${count} Hudl clips into ${selectedSeason?.label}! You can tag players or feature them in the Clips tab.`
      );
    } finally {
      setImportingClips(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#8B2331]" />
              <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
                Hudl Bulk Import ({selectedSeason?.label})
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Bring in your completed season&apos;s scores and video links directly from Hudl — then tweak anything missing manually.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-700 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setMode("schedule")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                mode === "schedule"
                  ? "bg-[#8B2331] text-white"
                  : "text-zinc-600 dark:text-zinc-300"
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              1. Scores &amp; Schedule
            </button>
            <button
              type="button"
              onClick={() => setMode("clips")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                mode === "clips"
                  ? "bg-[#8B2331] text-white"
                  : "text-zinc-600 dark:text-zinc-300"
              }`}
            >
              <Film className="h-3.5 w-3.5" />
              2. Hudl Clips Batch
            </button>
          </div>
        </div>

        {mode === "schedule" ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl bg-zinc-50 p-4 text-xs text-zinc-600 dark:bg-zinc-800/60 dark:text-zinc-300">
              <p className="font-bold text-zinc-900 dark:text-white">
                How to import your season from Hudl in 30 seconds:
              </p>
              <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                <li>Open your team&apos;s <strong>Hudl</strong> or <strong>Hudl Fan</strong> schedule page for this season.</li>
                <li>Highlight the games &amp; scores table, press <strong>Ctrl+C</strong>, and paste it below — <em>or</em> upload a Hudl CSV export.</li>
                <li>Click <strong>Parse Hudl Schedule</strong> to review and edit every score before importing.</li>
              </ol>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Upload Hudl CSV Export (Optional)
              </label>
              <input
                type="file"
                accept=".csv,.txt,text/csv"
                onChange={handleScheduleFile}
                className="w-full rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-3 py-2.5 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#8B2331] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Or Paste Copied Hudl Schedule &amp; Scores
              </label>
              <textarea
                rows={5}
                value={scheduleInput}
                onChange={(e) => setScheduleInput(e.target.value)}
                placeholder={
                  "Example (just copy & paste from Hudl):\nSep 10, 2026\tvs Norton High\tW 3-1\nSep 15, 2026\t@ Medway High\tL 1-2\nSep 19, 2026\tvs Holliston High\tT 2-2"
                }
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 font-mono text-xs outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
              />
              <button
                type="button"
                onClick={handleParseSchedule}
                disabled={!scheduleInput.trim()}
                className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-[#8B2331] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6B1823] disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                Parse Hudl Schedule
              </button>
            </div>

            {parsedMatches.length > 0 && (
              <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900 dark:bg-emerald-950/25">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    Found {parsedMatches.length} games — review or tweak before importing:
                  </p>
                  <button
                    type="button"
                    onClick={handleImportMatches}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#8B2331] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#6B1823]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Import All {parsedMatches.length} Games
                  </button>
                </div>

                <div className="space-y-2">
                  {parsedMatches.map((m, idx) => (
                    <div
                      key={idx}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="date"
                          value={m.date}
                          onChange={(e) =>
                            setParsedMatches((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, date: e.target.value } : row
                              )
                            )
                          }
                          className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                        />
                        <select
                          value={m.homeAway}
                          onChange={(e) =>
                            setParsedMatches((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? { ...row, homeAway: e.target.value as HudlParsedMatch["homeAway"] }
                                  : row
                              )
                            )
                          }
                          className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                        >
                          <option value="Home">Home</option>
                          <option value="Away">Away</option>
                          <option value="Neutral">Neutral</option>
                        </select>
                        <input
                          type="text"
                          value={m.opponent}
                          onChange={(e) =>
                            setParsedMatches((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, opponent: e.target.value } : row
                              )
                            )
                          }
                          className="w-40 rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-semibold dark:border-zinc-700 dark:bg-zinc-950"
                        />
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-zinc-500">Score:</span>
                        <input
                          type="number"
                          min={0}
                          value={m.millsScore ?? ""}
                          placeholder="–"
                          onChange={(e) => {
                            const val = e.target.value === "" ? null : Number(e.target.value);
                            setParsedMatches((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? {
                                      ...row,
                                      millsScore: val,
                                      status:
                                        val !== null && row.opponentScore !== null
                                          ? "Final"
                                          : "Upcoming",
                                    }
                                  : row
                              )
                            );
                          }}
                          className="w-12 rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-center font-bold dark:border-zinc-700 dark:bg-zinc-950"
                        />
                        <span>–</span>
                        <input
                          type="number"
                          min={0}
                          value={m.opponentScore ?? ""}
                          placeholder="–"
                          onChange={(e) => {
                            const val = e.target.value === "" ? null : Number(e.target.value);
                            setParsedMatches((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? {
                                      ...row,
                                      opponentScore: val,
                                      status:
                                        row.millsScore !== null && val !== null
                                          ? "Final"
                                          : "Upcoming",
                                    }
                                  : row
                              )
                            );
                          }}
                          className="w-12 rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-center font-bold dark:border-zinc-700 dark:bg-zinc-950"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setParsedMatches((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove row"
                          className="rounded p-1 text-rose-600 hover:bg-rose-50 dark:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {scheduleMsg && (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                {scheduleMsg}
              </p>
            )}
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl bg-zinc-50 p-4 text-xs text-zinc-600 dark:bg-zinc-800/60 dark:text-zinc-300">
              <p className="font-bold text-zinc-900 dark:text-white">
                Batch-import Hudl Highlight &amp; Game Film Links:
              </p>
              <p className="mt-1">
                Paste as many Hudl links as you want (one per line). You can include a title before the link using <code>|</code> or just paste the raw URLs — then link each clip to its match below.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Paste Hudl Video Links (one per line)
              </label>
              <textarea
                rows={5}
                value={clipsInput}
                onChange={(e) => setClipsInput(e.target.value)}
                placeholder={
                  "Game Winner vs Norton | https://www.hudl.com/video/3/123456/...\nFull Game vs Medway | https://www.hudl.com/video/3/789012/...\nhttps://www.hudl.com/video/3/345678/..."
                }
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 font-mono text-xs outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
              />
              <button
                type="button"
                onClick={handleParseClips}
                disabled={!clipsInput.trim()}
                className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-[#8B2331] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6B1823] disabled:opacity-50"
              >
                <Film className="h-3.5 w-3.5" />
                Parse Hudl Links
              </button>
            </div>

            {parsedClips.length > 0 && (
              <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900 dark:bg-emerald-950/25">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    Ready to import {parsedClips.length} Hudl clips:
                  </p>
                  <button
                    type="button"
                    disabled={importingClips}
                    onClick={handleImportClips}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#8B2331] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#6B1823] disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {importingClips ? "Importing..." : `Import All ${parsedClips.length} Clips`}
                  </button>
                </div>

                <div className="space-y-2">
                  {parsedClips.map((c, idx) => (
                    <div
                      key={idx}
                      className="grid gap-2 rounded-lg border border-zinc-200 bg-white p-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900 sm:grid-cols-12 sm:items-center"
                    >
                      <input
                        type="text"
                        value={c.title}
                        onChange={(e) =>
                          setParsedClips((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, title: e.target.value } : row
                            )
                          )
                        }
                        className="rounded border border-zinc-200 bg-zinc-50 px-2 py-1 font-semibold dark:border-zinc-700 dark:bg-zinc-950 sm:col-span-5"
                      />
                      <select
                        value={c.category}
                        onChange={(e) =>
                          setParsedClips((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? { ...row, category: e.target.value as ClipCategory }
                                : row
                            )
                          )
                        }
                        className="rounded border border-zinc-200 bg-zinc-50 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-950 sm:col-span-2"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <select
                        value={c.matchId || ""}
                        onChange={(e) =>
                          setParsedClips((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, matchId: e.target.value || null } : row
                            )
                          )
                        }
                        className="rounded border border-zinc-200 bg-zinc-50 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-950 sm:col-span-4"
                      >
                        <option value="">No linked match</option>
                        {seasonMatches.map((m) => (
                          <option key={m.id} value={m.id}>
                            {formatMatchDate(m.date)} · {m.opponent}
                          </option>
                        ))}
                      </select>
                      <div className="flex justify-end sm:col-span-1">
                        <button
                          type="button"
                          onClick={() =>
                            setParsedClips((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove clip"
                          className="rounded p-1 text-rose-600 hover:bg-rose-50 dark:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {clipsMsg && (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                {clipsMsg}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
