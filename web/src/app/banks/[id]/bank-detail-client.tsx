"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { KudozAmount } from "@/components/kudoz/KudozCoin";
import { TransactionCard } from "@/components/kudoz/TransactionCard";
import { getInitials, timeAgo } from "@/lib/utils";
import type { User, Transaction } from "@kudoz/shared";
import CountUp from "react-countup";

interface BankDetailClientProps {
  user: User;
  received: Transaction[];
  given: Transaction[];
  totalReceived: number;
  totalGiven: number;
  totalLateMinutes: number;
  lateCount: number;
}

export function BankDetailClient({
  user,
  received,
  given,
  totalReceived,
  totalGiven,
  totalLateMinutes,
  lateCount,
}: BankDetailClientProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      {/* Profile Header */}
      <div className="flex items-center gap-4 mb-8">
        <Avatar className="h-16 w-16">
          <AvatarFallback className="bg-gradient-to-br from-kudoz-gold-light via-kudoz-gold to-kudoz-gold-dark text-white text-xl font-bold">
            {getInitials(user.display_name)}
          </AvatarFallback>
        </Avatar>
        <div>
          <h1 className="font-[var(--font-fredoka)] text-2xl font-semibold">
            {user.display_name}
          </h1>
          <p className="text-sm text-muted-foreground">
            @{user.slack_name}
            {user.country && (
              <span className="ml-2 text-xs text-muted-foreground/70">
                {user.country}
              </span>
            )}
          </p>
          {user.start_date && (
            <p className="text-xs text-muted-foreground mt-0.5">
              Joined {new Date(user.start_date).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
            </p>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <StatBox label="Balance" value={user.balance} gold />
        <StatBox label="Received" value={totalReceived} />
        <StatBox label="Given" value={totalGiven} />
        <StatBox
          label="Late"
          value={totalLateMinutes}
          suffix=" min"
          destructive={totalLateMinutes > 0}
        />
      </div>

      {/* Transaction History */}
      <Tabs defaultValue="received">
        <TabsList className="mb-4">
          <TabsTrigger value="received">
            Received ({received.length})
          </TabsTrigger>
          <TabsTrigger value="given">Given ({given.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="received" className="space-y-3">
          {received.length === 0 ? (
            <Empty text="No kudoz received yet" />
          ) : (
            received.map((tx) => (
              <TransactionCard key={tx.id} transaction={tx} />
            ))
          )}
        </TabsContent>
        <TabsContent value="given" className="space-y-3">
          {given.length === 0 ? (
            <Empty text="No kudoz given yet" />
          ) : (
            given.map((tx) => (
              <TransactionCard key={tx.id} transaction={tx} />
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function StatBox({
  label,
  value,
  suffix = "",
  gold = false,
  destructive = false,
}: {
  label: string;
  value: number;
  suffix?: string;
  gold?: boolean;
  destructive?: boolean;
}) {
  return (
    <Card
      className={`rounded-2xl ${
        gold
          ? "border-kudoz-gold/20 bg-gradient-to-br from-card to-kudoz-gold/5"
          : ""
      }`}
    >
      <CardContent className="p-4 text-center">
        <p
          className={`text-2xl font-mono font-bold ${
            gold
              ? "text-gold-gradient"
              : destructive
                ? "text-destructive"
                : ""
          }`}
        >
          <CountUp end={value} duration={0.8} separator="," />
          {suffix}
        </p>
        <p className="text-xs text-muted-foreground mt-1">{label}</p>
      </CardContent>
    </Card>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border p-8 text-center">
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
