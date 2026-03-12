"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { KudozCoin } from "./KudozCoin";
import { getInitials, timeAgo } from "@/lib/utils";
import type { Transaction } from "@kudoz/shared";

interface TransactionCardProps {
  transaction: Transaction;
}

export function TransactionCard({ transaction }: TransactionCardProps) {
  const fromName = transaction.from_user?.display_name ?? "The Bank";
  const toName = transaction.to_user?.display_name ?? "Unknown";
  const isBank = !transaction.from_user_id;

  return (
    <div className="flex items-start gap-3 rounded-xl border-2 border-border bg-card p-4 transition-colors hover:border-kudoz-gold/40">
      <Avatar className="h-9 w-9 shrink-0 rounded-xl">
        <AvatarFallback className={`rounded-xl ${isBank ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>
          {isBank ? "B" : getInitials(fromName)}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-medium text-sm">{fromName}</span>
          <span className="text-muted-foreground text-xs">gave</span>
          <span className="inline-flex items-center gap-1 font-mono font-bold text-sm">
            <KudozCoin size="sm" />
            {transaction.amount}
          </span>
          <span className="text-muted-foreground text-xs">to</span>
          <span className="font-medium text-sm">{toName}</span>
          {transaction.multiplier > 1 && (
            <Badge className="bg-kudoz-yellow text-kudoz-espresso font-heading text-xs rounded-lg px-2 py-0 border-2 border-kudoz-gold-dark/20">
              x{transaction.multiplier}
            </Badge>
          )}
        </div>
        {transaction.description && (
          <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
            {transaction.description}
          </p>
        )}
      </div>

      <span className="text-xs text-muted-foreground shrink-0">
        {timeAgo(transaction.created_at)}
      </span>
    </div>
  );
}
