"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calendar,
  Film,
  Home,
  Menu,
  Moon,
  Shield,
  Sun,
  Users,
  X,
} from "lucide-react";
import { useTeam } from "@/context/TeamContext";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/schedule", label: "Schedule", icon: Calendar },
  { href: "/clips", label: "Clips", icon: Film },
  { href: "/roster", label: "Roster", icon: Users },
];

export function Navbar() {
  const pathname = usePathname();
  const {
    state,
    theme,
    toggleTheme,
    selectedSeasonId,
    setSelectedSeasonId,
    currentAdmin,
  } = useTeam();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-3 min-w-0 group">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white p-1 shadow-xs transition-transform group-hover:scale-105 dark:border-zinc-700">
            <img
              src={state.settings.logoUrl || "/mills-logo.png"}
              alt="Millis Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-zinc-900 dark:text-white sm:text-base">
              {state.settings.teamName}
            </p>
            <p className="hidden truncate text-xs text-zinc-500 dark:text-zinc-400 sm:block">
              {state.settings.schoolName}
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#8B2331] text-white shadow-xs"
                    : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/80 dark:hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Season Switcher */}
          <label className="sr-only" htmlFor="season-select">
            Select Season
          </label>
          <select
            id="season-select"
            value={selectedSeasonId}
            onChange={(e) => setSelectedSeasonId(e.target.value)}
            className="h-9 rounded-lg border border-zinc-300 bg-zinc-50 px-2.5 text-xs font-semibold text-zinc-800 outline-none focus:border-[#8B2331] focus:ring-2 focus:ring-[#8B2331]/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 sm:text-sm"
            title="Switch Season"
          >
            {state.seasons.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label} {s.isActive ? "• Current" : ""}
              </option>
            ))}
          </select>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
            title={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          {/* Admin Link */}
          <Link
            href="/admin"
            className={`hidden h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors sm:inline-flex ${
              pathname.startsWith("/admin")
                ? "border-[#8B2331] bg-[#8B2331]/10 text-[#8B2331] dark:bg-[#8B2331]/25 dark:text-rose-200"
                : currentAdmin
                ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            {currentAdmin ? (currentAdmin.role === "super_admin" ? "Super Admin" : "Editor") : "Admin"}
          </Link>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${
                    active
                      ? "bg-[#8B2331] text-white"
                      : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              );
            })}
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="mt-1 flex items-center gap-2.5 rounded-lg border border-zinc-200 px-3 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-900"
            >
              <Shield className="h-4 w-4 text-[#8B2331]" />
              {currentAdmin
                ? `Admin Portal (${currentAdmin.role === "super_admin" ? "Super Admin" : "Editor"})`
                : "Admin Portal"}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
