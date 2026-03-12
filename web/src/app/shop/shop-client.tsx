"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";
import { ShopProductCard, TeamProductCard } from "@/components/kudoz/ShopProductCard";
import type { Reward, Cagnote } from "@kudoz/shared";

interface ShopClientProps {
  personalRewards: Reward[];
  teamRewards: Reward[];
  cagnotes: Cagnote[];
  currentUser: { id: string; display_name: string; balance: number } | null;
}

export function ShopClient({
  personalRewards,
  teamRewards,
  cagnotes,
  currentUser,
}: ShopClientProps) {
  const router = useRouter();
  const [purchasing, setPurchasing] = useState<string | null>(null);

  // Split team rewards into meals vs office/activities
  const mealKeywords = ["lunch", "dinner"];
  const teamMeals = teamRewards.filter((r) =>
    mealKeywords.some((k) => r.name.toLowerCase().includes(k))
  );
  const officeAndActivities = teamRewards.filter(
    (r) => !mealKeywords.some((k) => r.name.toLowerCase().includes(k))
  );

  async function handlePurchase(rewardId: string) {
    if (!currentUser) {
      router.push("/login");
      return;
    }

    const reward = [...personalRewards, ...teamRewards].find(
      (r) => r.id === rewardId
    );
    if (!reward) return;

    const confirmed = window.confirm(
      `Spend ${reward.price} ₭ on "${reward.name}"?\n\nYour balance: ${currentUser.balance} ₭`
    );
    if (!confirmed) return;

    setPurchasing(rewardId);
    try {
      const res = await fetch("/api/shop/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rewardId }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Purchase failed");
        return;
      }

      toast.success(
        `${reward.name} requested! Your admin will take care of it.`
      );
      router.refresh();
    } catch {
      toast.error("Something went wrong");
    } finally {
      setPurchasing(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {/* Cagnotes Banner */}
      {cagnotes.length > 0 && (
        <div className="mb-8 rounded-xl p-5 space-y-4" style={{ backgroundColor: "#1A0F05" }}>
          <h3 className="font-heading text-sm uppercase tracking-wider text-[oklch(0.97_0.01_85)]">
            ACTIVE CAGNOTES
          </h3>
          {cagnotes.map((cagnote) => (
            <CagnoteStrip key={cagnote.id} cagnote={cagnote} />
          ))}
        </div>
      )}

      {/* Hero */}
      <div className="mb-2 flex items-end justify-between">
        <h1 className="font-heading text-5xl md:text-6xl uppercase">
          THE KUDOZ SHOP
        </h1>
        {currentUser && (
          <div className="text-right">
            <p className="font-mono text-2xl font-bold text-kudoz-yellow">
              {currentUser.balance} ₭
            </p>
            <p className="text-xs text-muted-foreground">your balance</p>
          </div>
        )}
      </div>

      {/* Mini marquee */}
      <div className="mb-4 overflow-hidden">
        <p className="font-heading text-xs uppercase tracking-[0.2em] text-muted-foreground">
          SPEND YOUR KUDOZ &bull; EARN REWARDS &bull; REDEEM ANYTIME
        </p>
      </div>

      <p className="text-sm text-muted-foreground mb-10">
        {currentUser
          ? "Click REQUEST to purchase. Your admin handles fulfillment."
          : "Log in to purchase rewards."}
      </p>

      {/* Personal Gifts */}
      <section className="mb-12">
        <h2 className="font-heading text-2xl uppercase mb-6">
          PERSONAL GIFTS
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {personalRewards.map((reward, i) => (
            <ShopProductCard
              key={reward.id}
              reward={reward}
              index={i}
              featured={i === 0}
              onPurchase={purchasing ? undefined : handlePurchase}
              userBalance={currentUser?.balance ?? null}
            />
          ))}
        </div>
      </section>

      {/* Team Meals */}
      {teamMeals.length > 0 && (
        <section className="mb-12">
          <h2 className="font-heading text-2xl uppercase mb-6">
            TEAM MEALS
          </h2>
          <div className="grid gap-4">
            {teamMeals.map((reward, i) => (
              <TeamProductCard
                key={reward.id}
                reward={reward}
                index={i}
                onPurchase={purchasing ? undefined : handlePurchase}
                userBalance={currentUser?.balance ?? null}
              />
            ))}
          </div>
        </section>
      )}

      {/* Office & Activities */}
      {officeAndActivities.length > 0 && (
        <section>
          <h2 className="font-heading text-2xl uppercase mb-6">
            OFFICE & ACTIVITIES
          </h2>
          <div className="grid gap-4">
            {officeAndActivities.map((reward, i) => (
              <TeamProductCard
                key={reward.id}
                reward={reward}
                index={i}
                onPurchase={purchasing ? undefined : handlePurchase}
                userBalance={currentUser?.balance ?? null}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function CagnoteStrip({ cagnote }: { cagnote: Cagnote }) {
  const progress = Math.min(
    100,
    Math.round((cagnote.current_amount / cagnote.goal_amount) * 100)
  );
  const daysLeft = Math.max(
    0,
    Math.ceil(
      (new Date(cagnote.deadline).getTime() - Date.now()) / 86400000
    )
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-[oklch(0.97_0.01_85)]">
          {cagnote.reward?.name || "Group Reward"}
        </span>
        <span className="font-mono text-xs text-[oklch(0.90_0.18_95)]">
          {cagnote.current_amount} / {cagnote.goal_amount} ₭ &middot; {daysLeft}d left
        </span>
      </div>
      <Progress value={progress} className="h-2" />
      {cagnote.contributions && cagnote.contributions.length > 0 && (
        <p className="text-[10px] text-[oklch(0.65_0.02_85)]">
          {cagnote.contributions.length} contributor
          {cagnote.contributions.length > 1 ? "s" : ""}
        </p>
      )}
    </div>
  );
}
