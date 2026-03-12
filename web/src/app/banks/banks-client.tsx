"use client";

import { useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { KudozAmount } from "@/components/kudoz/KudozCoin";
import { getInitials } from "@/lib/utils";
import { motion } from "framer-motion";
import type { User } from "@kudoz/shared";

interface LeaderboardEntry {
  id: string;
  name: string;
  avatar: string | null;
  total: number;
}

interface LateEntry {
  id: string;
  name: string;
  avatar: string | null;
  total_minutes: number;
  count: number;
}

interface BanksClientProps {
  users: User[];
  bestGivers: LeaderboardEntry[];
  mostReceived: LeaderboardEntry[];
  allTimeBestGivers: LeaderboardEntry[];
  allTimeMostReceived: LeaderboardEntry[];
  lateLeaderboard: LateEntry[];
  totalTransactionsAllTime: number;
}

export function BanksClient({
  users,
  bestGivers,
  mostReceived,
  allTimeBestGivers,
  allTimeMostReceived,
  lateLeaderboard,
  totalTransactionsAllTime,
}: BanksClientProps) {
  const [leaderboardPeriod, setLeaderboardPeriod] = useState<"WEEK" | "ALL TIME">("WEEK");

  const totalBalance = users.reduce((sum, u) => sum + (u.balance || 0), 0);
  const activeUsers = users.length;

  // Bitcoin-style projection
  const now = new Date();
  const yearStart = new Date(now.getFullYear(), 0, 1);
  const weeksElapsed = Math.max(1, Math.floor((now.getTime() - yearStart.getTime()) / (7 * 86400000)));
  const avgPerWeek = totalBalance / weeksElapsed;
  const weeksInYear = 52;
  const projectedEOY = Math.round(avgPerWeek * weeksInYear);
  const progressPercent = Math.min(100, Math.round((totalBalance / Math.max(projectedEOY, 1)) * 100));

  const currentGivers = leaderboardPeriod === "WEEK" ? bestGivers : allTimeBestGivers;
  const currentReceivers = leaderboardPeriod === "WEEK" ? mostReceived : allTimeMostReceived;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-heading text-4xl md:text-5xl uppercase">
          BANKS & LEADERBOARDS
        </h1>
        <div className="h-1 w-20 bg-kudoz-yellow rounded-full mt-2" />
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="rounded-xl border-2 border-border bg-card p-4 text-center">
          <p className="font-mono text-2xl font-bold text-kudoz-yellow">{totalBalance.toLocaleString()}</p>
          <p className="text-xs uppercase tracking-wider text-muted-foreground mt-1">Total ₭ in Circulation</p>
        </div>
        <div className="rounded-xl border-2 border-border bg-card p-4 text-center">
          <p className="font-mono text-2xl font-bold text-kudoz-yellow">{activeUsers}</p>
          <p className="text-xs uppercase tracking-wider text-muted-foreground mt-1">Team Members Active</p>
        </div>
        <div className="rounded-xl border-2 border-border bg-card p-4 text-center">
          <p className="font-mono text-2xl font-bold text-kudoz-yellow">{totalTransactionsAllTime.toLocaleString()}</p>
          <p className="text-xs uppercase tracking-wider text-muted-foreground mt-1">Transactions All Time</p>
        </div>
      </div>

      {/* Bitcoin Projection */}
      <div className="rounded-xl border-2 border-border bg-card p-5 mb-8">
        <h3 className="font-heading text-sm uppercase tracking-wider text-muted-foreground mb-3">
          KUDOZ IN CIRCULATION — {now.getFullYear()} PROJECTION
        </h3>
        <div className="flex items-end justify-between mb-2">
          <span className="font-mono text-lg font-bold">{totalBalance.toLocaleString()} ₭</span>
          <span className="font-mono text-sm text-muted-foreground">{projectedEOY.toLocaleString()} ₭ EOY</span>
        </div>
        <div className="h-3 rounded-full border-2 border-border overflow-hidden">
          <div
            className="h-full bg-kudoz-yellow rounded-full transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          ~{Math.round(avgPerWeek)} ₭ per week avg
        </p>
      </div>

      {/* Leaderboard Period Toggle */}
      <div className="flex items-center gap-2 mb-6">
        {(["WEEK", "ALL TIME"] as const).map((period) => (
          <button
            key={period}
            onClick={() => setLeaderboardPeriod(period)}
            className={`font-heading text-xs uppercase tracking-wider px-3 py-1.5 rounded-lg border-2 transition-colors ${
              leaderboardPeriod === period
                ? "border-kudoz-yellow bg-kudoz-yellow text-kudoz-espresso"
                : "border-border text-muted-foreground hover:border-kudoz-gold/50"
            }`}
          >
            {period}
          </button>
        ))}
      </div>

      {/* Leaderboards */}
      <div className="grid gap-4 md:grid-cols-2 mb-8">
        <LeaderboardCard
          title="BEST GIVERS"
          entries={currentGivers}
          unit="gives"
        />
        <LeaderboardCard
          title="MOST RECEIVED"
          entries={currentReceivers}
          unit="kudoz"
        />
      </div>

      {/* Late Wall of Shame */}
      {lateLeaderboard.length > 0 && (
        <div className="rounded-xl border-2 border-destructive/30 bg-card p-5 mb-8">
          <h3 className="font-heading text-base uppercase mb-4">
            LATE WALL OF SHAME
          </h3>
          <div className="space-y-2">
            {lateLeaderboard.map((entry, i) => (
              <div
                key={entry.id}
                className="flex items-center gap-3 rounded-xl p-2 hover:bg-destructive/5 transition-colors"
              >
                <span className="font-heading text-lg w-8 text-center text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <Avatar className="h-7 w-7 rounded-xl">
                  <AvatarFallback className="bg-destructive/10 text-destructive text-xs rounded-xl">
                    {getInitials(entry.name)}
                  </AvatarFallback>
                </Avatar>
                <span className="flex-1 text-sm font-medium truncate">
                  {entry.name}
                </span>
                <span className="font-mono text-sm font-bold text-destructive">
                  {entry.total_minutes} min
                </span>
                <span className="text-xs text-muted-foreground">
                  ({entry.count}x)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All Bank Accounts */}
      <h2 className="font-heading text-2xl uppercase mb-4">
        ALL BANK ACCOUNTS
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {users.map((user, i) => (
          <motion.div
            key={user.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
          >
            <a href={`/banks/${user.id}`}>
              <div className="relative flex items-center gap-3 p-4 rounded-xl border-2 border-border bg-card hover:border-kudoz-yellow transition-colors cursor-pointer">
                <span className="absolute top-2 right-3 font-heading text-xs text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <Avatar className="h-10 w-10 rounded-xl">
                  <AvatarFallback className="bg-secondary text-secondary-foreground text-sm rounded-xl">
                    {getInitials(user.display_name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">
                    {user.display_name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    @{user.slack_name}
                  </p>
                </div>
                <KudozAmount amount={user.balance} size="sm" />
              </div>
            </a>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function LeaderboardCard({
  title,
  entries,
  unit,
}: {
  title: string;
  entries: LeaderboardEntry[];
  unit: string;
}) {
  return (
    <div className="rounded-xl border-2 border-border bg-card p-5">
      <h3 className="font-heading text-base uppercase mb-4">
        {title}
      </h3>
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">
          No activity yet
        </p>
      ) : (
        <div className="space-y-2">
          {entries.map((entry, i) => (
            <div
              key={entry.id}
              className={`flex items-center gap-3 rounded-xl p-2 transition-colors ${
                i === 0 ? "bg-kudoz-yellow/10" : "hover:bg-secondary/50"
              }`}
            >
              <span className="font-heading text-lg w-8 text-center text-muted-foreground">
                {String(i + 1).padStart(2, "0")}
              </span>
              <Avatar className="h-7 w-7 rounded-xl">
                <AvatarFallback className="bg-secondary text-secondary-foreground text-xs rounded-xl">
                  {getInitials(entry.name)}
                </AvatarFallback>
              </Avatar>
              <span className="flex-1 text-sm font-medium truncate">
                {entry.name}
              </span>
              <Badge className="bg-kudoz-yellow text-kudoz-espresso font-mono font-bold text-xs rounded-lg px-2 border-2 border-kudoz-gold-dark/20">
                {entry.total} {unit}
              </Badge>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
