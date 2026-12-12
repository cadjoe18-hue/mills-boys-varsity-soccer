"use client";

import React, { useState } from "react";
import { BookOpen, Shield, Trash2, UserPlus } from "lucide-react";
import { useTeam } from "@/context/TeamContext";
import { AdminRole } from "@/types/team";

export function AccessAndHandoff() {
  const { state, currentAdmin, inviteAdmin, updateAdminRole, removeAdmin } = useTeam();
  const isSuperAdmin = currentAdmin?.role === "super_admin";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("Varsity Captain");
  const [role, setRole] = useState<AdminRole>("editor");

  const superAdminCount = state.admins.filter((a) => a.role === "super_admin").length;

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    inviteAdmin({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      title: title.trim() || "Team Staff",
      role,
    });
    setName("");
    setEmail("");
  };

  return (
    <div className="space-y-8">
      {/* Role & Access Management (Super Admin Only) */}
      {isSuperAdmin && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-[#8B2331]" />
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
              Admin Access &amp; Ownership Handoff
            </h2>
          </div>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            <strong>Super Admins</strong> (Head Coach) have full control over users, seasons, roster, and branding.{" "}
            <strong>Editors</strong> (Captains / Managers) can upload video clips and update schedules/scores.
          </p>

          <form onSubmit={handleInvite} className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name (e.g., Coach Smith)"
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            />
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Role Title (e.g., Captain)"
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
            />
            <div className="flex gap-2">
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as AdminRole)}
                className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
              >
                <option value="editor">Editor</option>
                <option value="super_admin">Super Admin</option>
              </select>
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#8B2331] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#6B1823]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Invite
              </button>
            </div>
          </form>

          <div className="mt-5 divide-y divide-zinc-100 dark:divide-zinc-800">
            {state.admins.map((admin) => {
              const isLastSuper = admin.role === "super_admin" && superAdminCount <= 1;
              return (
                <div
                  key={admin.id}
                  className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-zinc-900 dark:text-white">
                        {admin.name}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          admin.role === "super_admin"
                            ? "bg-[#8B2331]/10 text-[#8B2331] dark:bg-[#8B2331]/30 dark:text-rose-200"
                            : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                        }`}
                      >
                        {admin.role === "super_admin" ? "Super Admin" : "Editor"}
                      </span>
                      {admin.status === "invited" && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                          Invited
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-500">
                      {admin.title} · {admin.email}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={admin.role}
                      disabled={isLastSuper}
                      onChange={(e) => updateAdminRole(admin.id, e.target.value as AdminRole)}
                      aria-label={`Role for ${admin.name}`}
                      className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950"
                    >
                      <option value="super_admin">Super Admin</option>
                      <option value="editor">Editor</option>
                    </select>
                    <button
                      type="button"
                      disabled={isLastSuper}
                      onClick={() => removeAdmin(admin.id)}
                      title={
                        isLastSuper
                          ? "At least one Super Admin must remain"
                          : "Remove user access"
                      }
                      className="rounded-lg border border-zinc-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-40 dark:border-zinc-700 dark:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Built-in Handoff & How-To Guide */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-[#8B2331]" />
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
            Future Coach &amp; Captain Handoff Guide
          </h2>
        </div>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Everything future Millis Boys Varsity Soccer coaches and captains need to run this site smoothly every season.
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-zinc-100 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
              1. Handing Off Access Each Year
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-zinc-600 dark:text-zinc-300">
              <li>
                Make sure the <strong>Head Coach</strong> is listed as a <strong>Super Admin</strong> above.
              </li>
              <li>
                At the start of each season, invite new Varsity Captains as <strong>Editors</strong> and remove graduated seniors.
              </li>
              <li>
                Keep the domain renewal (e.g., Namecheap/Cloudflare) and Vercel/Supabase accounts under a shared team email (like <code>millisboyssoccer@...</code>).
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-zinc-100 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
              2. Starting a New Season
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-zinc-600 dark:text-zinc-300">
              <li>
                Go to <strong>Seasons &amp; Settings</strong>, type the new year (e.g., <code>2027–28</code>), check <strong>Set as Active Default</strong>, and click Create.
              </li>
              <li>
                All previous schedules, clips, and rosters remain safely browsable via the Season Switcher in the top bar.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-zinc-100 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
              3. Importing Schedules &amp; Video Clips
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-zinc-600 dark:text-zinc-300">
              <li>
                <strong>Schedules:</strong> Download the CSV template in the Schedule tab, paste your league games in Excel/Google Sheets, and bulk-upload the whole season at once.
              </li>
              <li>
                <strong>Video Clips:</strong> Paste links from YouTube (Unlisted works great!), Hudl, Veo, or Google Drive for unlimited free storage — or upload short highlight clips directly (under 50 MB).
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-zinc-100 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
              4. Going Live (Vercel + Supabase)
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-zinc-600 dark:text-zinc-300">
              <li>
                Create a free project at <strong>supabase.com</strong> and run the included <code>supabase/schema.sql</code> in the SQL Editor.
              </li>
              <li>
                Deploy this folder to <strong>vercel.com</strong> (free Hobby tier), add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and attach your custom domain (~\$10–15/yr).
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
