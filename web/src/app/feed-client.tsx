"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { TransactionCard } from "@/components/kudoz/TransactionCard";
import { ContributionGrid } from "@/components/kudoz/ContributionGrid";
import { Badge } from "@/components/ui/badge";
import type { Transaction } from "@kudoz/shared";
import { motion, AnimatePresence } from "framer-motion";

interface FeedClientProps {
  initialTransactions: Transaction[];
  totalBalance: number;
  totalUsers: number;
  activeQa: { multiplier: number; description: string; ends_at: string } | null;
}

type FilterTab = "ALL" | "KUDOZ" | "BIRTHDAYS" | "ANNIVERSARIES";

export function FeedClient({
  initialTransactions,
  activeQa,
}: FeedClientProps) {
  const [transactions, setTransactions] =
    useState<Transaction[]>(initialTransactions);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterTab>("ALL");

  // Realtime subscription
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel("transactions-feed")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "transactions" },
        async (payload) => {
          const { data } = await supabase
            .from("transactions")
            .select(
              `
              *,
              from_user:users!transactions_from_user_id_fkey(id, display_name, avatar_url, slack_name),
              to_user:users!transactions_to_user_id_fkey(id, display_name, avatar_url, slack_name)
            `
            )
            .eq("id", payload.new.id)
            .single();

          if (data) {
            setTransactions((prev) => {
              if (prev.some((t) => t.id === data.id)) return prev;
              return [data as Transaction, ...prev.slice(0, 499)];
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Auto-refresh polling every 5s
  useEffect(() => {
    const supabase = createClient();
    const interval = setInterval(async () => {
      const { data } = await supabase
        .from("transactions")
        .select(
          `
          *,
          from_user:users!transactions_from_user_id_fkey(id, display_name, avatar_url, slack_name),
          to_user:users!transactions_to_user_id_fkey(id, display_name, avatar_url, slack_name)
        `
        )
        .order("created_at", { ascending: false })
        .limit(10);

      if (data) {
        setTransactions((prev) => {
          const existingIds = new Set(prev.map((t) => t.id));
          const newTx = (data as Transaction[]).filter((t) => !existingIds.has(t.id));
          if (newTx.length === 0) return prev;
          return [...newTx, ...prev].slice(0, 500);
        });
      }
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const todayCount = useMemo(() => {
    const todayStr = new Date().toDateString();
    return transactions.filter(
      (t) => new Date(t.created_at).toDateString() === todayStr
    ).length;
  }, [transactions]);

  const filterTransaction = useCallback(
    (tx: Transaction) => {
      // Search filter
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const fromName = tx.from_user?.display_name?.toLowerCase() || "";
        const toName = tx.to_user?.display_name?.toLowerCase() || "";
        const desc = tx.description?.toLowerCase() || "";
        if (!fromName.includes(q) && !toName.includes(q) && !desc.includes(q)) {
          return false;
        }
      }
      // Tab filter
      if (activeFilter === "KUDOZ") return tx.type === "give";
      if (activeFilter === "BIRTHDAYS") return tx.type === "birthday";
      if (activeFilter === "ANNIVERSARIES") return tx.type === "anniversary";
      return true;
    },
    [searchQuery, activeFilter]
  );

  const filteredTransactions = useMemo(
    () => transactions.filter(filterTransaction),
    [transactions, filterTransaction]
  );

  const filterTabs: FilterTab[] = ["ALL", "KUDOZ", "BIRTHDAYS", "ANNIVERSARIES"];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {/* QA Banner */}
      {activeQa && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 rounded-xl border-2 border-kudoz-candy-purple/30 bg-gradient-to-r from-kudoz-candy-purple to-kudoz-candy-pink p-4 text-white"
        >
          <div className="flex items-center gap-3">
            <Badge className="bg-white/20 text-white font-heading text-lg rounded-lg px-4 py-1 border-2 border-white/20">
              x{activeQa.multiplier}
            </Badge>
            <div>
              <p className="font-heading text-base">
                QA SESSION ACTIVE
              </p>
              <p className="text-sm opacity-90">{activeQa.description}</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Hero */}
      <div className="mb-8">
        <h1 className="font-heading text-4xl md:text-5xl uppercase">
          LIVE FEED
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          {todayCount} kudoz given today
        </p>
      </div>

      {/* Contribution Grid */}
      <div className="mb-8 rounded-xl border-2 border-border bg-card p-4">
        <h3 className="font-heading text-sm uppercase tracking-wider text-muted-foreground mb-3">
          ACTIVITY
        </h3>
        <ContributionGrid transactions={transactions} />
      </div>

      {/* Search + Filter */}
      <div className="mb-6 space-y-3">
        <input
          type="text"
          placeholder="Search by name or description..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full rounded-xl border-2 border-border bg-card px-4 py-2.5 text-sm font-sans placeholder:text-muted-foreground focus:border-kudoz-yellow focus:outline-none transition-colors"
        />
        <div className="flex gap-2">
          {filterTabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveFilter(tab)}
              className={`font-heading text-xs uppercase tracking-wider px-3 py-1.5 rounded-lg border-2 transition-colors ${
                activeFilter === tab
                  ? "border-kudoz-yellow bg-kudoz-yellow text-kudoz-espresso"
                  : "border-border text-muted-foreground hover:border-kudoz-gold/50"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Live Feed */}
      <div className="space-y-3">
        <AnimatePresence initial={false}>
          {filteredTransactions.slice(0, 50).map((tx) => (
            <motion.div
              key={tx.id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
            >
              <TransactionCard transaction={tx} />
            </motion.div>
          ))}
        </AnimatePresence>
        {filteredTransactions.length === 0 && (
          <div className="rounded-xl border-2 border-dashed border-border p-12 text-center">
            <p className="text-muted-foreground">
              {searchQuery || activeFilter !== "ALL"
                ? "No transactions match your filters."
                : "No transactions yet. Be the first to give kudoz!"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
