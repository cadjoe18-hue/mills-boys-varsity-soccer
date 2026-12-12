"use client";

import React, { useState } from "react";
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Film,
  KeyRound,
  Lock,
  LogOut,
  Settings,
  Shield,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { AccessAndHandoff } from "@/components/admin/AccessAndHandoff";
import { ClipsManager } from "@/components/admin/ClipsManager";
import { HudlImporter } from "@/components/admin/HudlImporter";
import { RosterManager } from "@/components/admin/RosterManager";
import { ScheduleManager } from "@/components/admin/ScheduleManager";
import { SeasonsAndSettings } from "@/components/admin/SeasonsAndSettings";
import { useTeam } from "@/context/TeamContext";

type AdminTab = "hudl" | "clips" | "schedule" | "roster" | "settings" | "access";
type AuthView = "signin" | "signup" | "reset";

export default function AdminPage() {
  const {
    currentAdmin,
    authEmail,
    authLoading,
    isDemoMode,
    signInAsDemoRole,
    signInWithPassword,
    signUpAccount,
    sendPasswordReset,
    signOut,
  } = useTeam();

  const [activeTab, setActiveTab] = useState<AdminTab>("hudl");
  const [authView, setAuthView] = useState<AuthView>("signin");

  const [nameInput, setNameInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);
    setSubmitting(true);

    try {
      if (authView === "signin") {
        const res = await signInWithPassword(emailInput, passwordInput);
        if (!res.ok) setAuthError(res.error || "Sign-in failed.");
      } else if (authView === "signup") {
        if (passwordInput.length < 6) {
          setAuthError("Password must be at least 6 characters.");
          return;
        }
        const res = await signUpAccount(nameInput, emailInput, passwordInput);
        if (!res.ok) setAuthError(res.error || "Could not create account.");
        else if (res.message) setAuthMessage(res.message);
      } else {
        const res = await sendPasswordReset(emailInput);
        if (!res.ok) setAuthError(res.error || "Could not send reset email.");
        else if (res.message) setAuthMessage(res.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center text-sm text-zinc-500">
        Checking account session...
      </div>
    );
  }

  // Signed into Supabase Auth, but email is not invited yet
  if (!isDemoMode && authEmail && !currentAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-zinc-200 bg-white p-7 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <Lock className="mx-auto h-10 w-10 text-[#8B2331]" />
          <h1 className="mt-3 text-xl font-extrabold text-zinc-900 dark:text-white">
            Admin Invite Required
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
            You&apos;re signed in as <strong>{authEmail}</strong>, but this account hasn&apos;t been
            added to the Millis Boys Varsity Soccer staff list yet.
          </p>
          <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
            Ask the Head Coach (Super Admin) to invite <strong>{authEmail}</strong> under{" "}
            <strong>Admin → Access &amp; Handoff</strong>, then refresh this page.
          </p>
          <button
            type="button"
            onClick={() => signOut()}
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  if (!currentAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-zinc-200 bg-white p-7 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#8B2331]/10 text-[#8B2331] dark:bg-[#8B2331]/30 dark:text-rose-200">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-zinc-900 dark:text-white">
                {authView === "signin"
                  ? "Team Account Sign In"
                  : authView === "signup"
                  ? "Create Team Account"
                  : "Reset Password"}
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                For Millis Boys Varsity Soccer coaches &amp; authorized captains
              </p>
            </div>
          </div>

          {/* Auth Mode Tabs */}
          {!isDemoMode && (
            <div className="mt-5 grid grid-cols-2 rounded-xl border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-800 dark:bg-zinc-950">
              <button
                type="button"
                onClick={() => {
                  setAuthView("signin");
                  setAuthError(null);
                  setAuthMessage(null);
                }}
                className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                  authView === "signin"
                    ? "bg-[#8B2331] text-white"
                    : "text-zinc-600 dark:text-zinc-400"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthView("signup");
                  setAuthError(null);
                  setAuthMessage(null);
                }}
                className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                  authView === "signup"
                    ? "bg-[#8B2331] text-white"
                    : "text-zinc-600 dark:text-zinc-400"
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {isDemoMode && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <p className="font-bold">Local Mode (Supabase Not Connected Yet)</p>
              <p className="mt-1">
                Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code>.env.local</code> and restart
                the server to enable real email/password accounts and cloud storage.
              </p>
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="mt-5 space-y-3">
            {authView === "signup" && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="e.g., Coach Smith"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Email Address
              </label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="coach@millis-soccer.org"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>

            {authView !== "reset" && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Password
                </label>
                <input
                  type="password"
                  required={!isDemoMode}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#8B2331] dark:border-zinc-700 dark:bg-zinc-950"
                />
              </div>
            )}

            {authError && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                {authError}
              </p>
            )}
            {authMessage && (
              <p className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                {authMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#8B2331] py-2.5 text-sm font-semibold text-white hover:bg-[#6B1823] disabled:opacity-50"
            >
              {authView === "signup" ? (
                <>
                  <UserPlus className="h-4 w-4" />
                  {submitting ? "Creating..." : "Create Account"}
                </>
              ) : authView === "reset" ? (
                <>
                  <KeyRound className="h-4 w-4" />
                  {submitting ? "Sending..." : "Send Reset Link"}
                </>
              ) : (
                <>{submitting ? "Signing in..." : "Sign In"}</>
              )}
            </button>
          </form>

          {!isDemoMode && (
            <div className="mt-4 flex items-center justify-between text-xs text-zinc-500">
              {authView === "signin" ? (
                <button
                  type="button"
                  onClick={() => {
                    setAuthView("reset");
                    setAuthError(null);
                    setAuthMessage(null);
                  }}
                  className="font-medium text-[#8B2331] hover:underline dark:text-rose-300"
                >
                  Forgot password?
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAuthView("signin");
                    setAuthError(null);
                    setAuthMessage(null);
                  }}
                  className="font-medium text-[#8B2331] hover:underline dark:text-rose-300"
                >
                  Back to Sign In
                </button>
              )}
              <span>First account becomes Super Admin</span>
            </div>
          )}

          {isDemoMode && (
            <div className="mt-6 border-t border-zinc-200 pt-5 dark:border-zinc-800">
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                Local Preview Roles
              </p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => signInAsDemoRole("super_admin")}
                  className="rounded-xl border border-[#8B2331]/30 bg-[#8B2331]/5 p-3 text-left transition-colors hover:bg-[#8B2331]/10 dark:bg-[#8B2331]/20"
                >
                  <p className="text-xs font-bold text-[#8B2331] dark:text-rose-200">
                    Head Coach (Super Admin)
                  </p>
                  <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    Full access: Hudl, clips, schedule, roster &amp; handoff
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => signInAsDemoRole("editor")}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-left transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800/70"
                >
                  <p className="text-xs font-bold text-zinc-900 dark:text-white">
                    Captain (Editor)
                  </p>
                  <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    Can upload clips &amp; update schedules/scores only
                  </p>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const isSuperAdmin = currentAdmin.role === "super_admin";

  const tabs: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    superOnly?: boolean;
  }[] = [
    { id: "hudl", label: "Hudl Import", icon: Sparkles },
    { id: "clips", label: "Clips", icon: Film },
    { id: "schedule", label: "Schedule", icon: Calendar },
    { id: "roster", label: "Roster", icon: Users, superOnly: true },
    { id: "settings", label: "Seasons & Settings", icon: Settings, superOnly: true },
    { id: "access", label: isSuperAdmin ? "Access & Handoff" : "Handoff Guide", icon: BookOpen },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Top Admin Header */}
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-6 dark:border-zinc-800 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                isSuperAdmin
                  ? "bg-[#8B2331] text-white"
                  : "bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200"
              }`}
            >
              {isSuperAdmin ? "Super Admin" : "Editor"}
            </span>
            {!isDemoMode && (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                Live Cloud Connected
              </span>
            )}
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              Signed in as{" "}
              <strong className="text-zinc-900 dark:text-white">{currentAdmin.name}</strong> (
              {currentAdmin.email})
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
            Team Admin Portal
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isDemoMode && (
            <button
              type="button"
              onClick={() => signInAsDemoRole(isSuperAdmin ? "editor" : "super_admin")}
              className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              Switch to {isSuperAdmin ? "Editor View" : "Super Admin View"}
            </button>
          )}
          <button
            type="button"
            onClick={() => signOut()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:border-rose-300 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map(({ id, label, icon: Icon, superOnly }) => {
          const locked = Boolean(superOnly && !isSuperAdmin);
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                active
                  ? "bg-[#8B2331] text-white shadow-xs"
                  : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
              {locked && <Lock className="h-3 w-3 opacity-60" />}
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      <div className="mt-6">
        {activeTab === "hudl" && <HudlImporter />}
        {activeTab === "clips" && <ClipsManager />}
        {activeTab === "schedule" && <ScheduleManager />}
        {activeTab === "roster" &&
          (isSuperAdmin ? (
            <RosterManager />
          ) : (
            <LockedNotice feature="Roster Management" />
          ))}
        {activeTab === "settings" &&
          (isSuperAdmin ? (
            <SeasonsAndSettings />
          ) : (
            <LockedNotice feature="Seasons & Branding Settings" />
          ))}
        {activeTab === "access" && <AccessAndHandoff />}
      </div>
    </div>
  );
}

function LockedNotice({ feature }: { feature: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center dark:border-zinc-800 dark:bg-zinc-900">
      <Lock className="mx-auto h-8 w-8 text-zinc-400" />
      <h2 className="mt-2 text-base font-bold text-zinc-900 dark:text-white">
        Super Admin Access Required
      </h2>
      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
        As an Editor, you can manage Video Clips and Schedules. Ask the Head Coach (Super Admin) to
        update {feature}.
      </p>
    </div>
  );
}
