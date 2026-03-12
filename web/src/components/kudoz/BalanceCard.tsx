"use client";

import { Card, CardContent } from "@/components/ui/card";
import { KudozCoin } from "./KudozCoin";
import CountUp from "react-countup";

interface BalanceCardProps {
  balance: number;
  label?: string;
  subtitle?: string;
}

export function BalanceCard({
  balance,
  label = "Total Kudoz in Circulation",
  subtitle,
}: BalanceCardProps) {
  return (
    <Card className="overflow-hidden rounded-2xl border-kudoz-gold/20 bg-gradient-to-br from-card to-kudoz-gold/5 shadow-[0_0_20px_rgba(247,147,26,0.15)]">
      <CardContent className="flex flex-col items-center py-8 gap-2">
        <KudozCoin size="xl" animate />
        <p className="text-sm text-muted-foreground font-medium">{label}</p>
        <div className="text-4xl font-mono font-bold text-gold-gradient">
          <CountUp end={balance} duration={0.8} separator="," />
        </div>
        {subtitle && (
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
}
