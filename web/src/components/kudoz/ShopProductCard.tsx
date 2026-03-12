"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import type { Reward } from "@kudoz/shared";

const REWARD_IMAGES: Record<string, string> = {
  "Tips": "https://images.unsplash.com/photo-1554672723-b208dc85134f?w=600&q=80",
  "1 Year Spotify": "https://images.unsplash.com/photo-1614680376593-902f74cf0d41?w=600&q=80",
  "ClassPass Gift Card": "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=600&q=80",
  "Nice Backpack": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&q=80",
  "Amazon Gift Card $50": "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=600&q=80",
  "AirPods 4": "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=600&q=80",
  "Whoop Band": "https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=600&q=80",
  "Oura Ring": "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600&q=80",
  "DJI Mini Drone": "https://images.unsplash.com/photo-1507582020474-9a35b7d455d9?w=600&q=80",
  "AirPods Max": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80",
  "Flip Phone": "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&q=80",
  "iPad Air": "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=600&q=80",
  "iPhone 17 Pro": "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=600&q=80",
  "Apple Studio Display": "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600&q=80",
  "Trackpad": "https://images.unsplash.com/photo-1625842268584-8f3296236761?w=600&q=80",
  "Insta360 Webcam": "https://images.unsplash.com/photo-1587826080692-f439cd0b70da?w=600&q=80",
  "Nintendo Switch Controllers": "https://images.unsplash.com/photo-1578303512597-81e6cc155b3e?w=600&q=80",
  "Team Lunch": "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&q=80",
  "Luxury Coffee Machine": "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&q=80",
  "Devialet Speaker": "https://images.unsplash.com/photo-1545454675-3531b543be5d?w=600&q=80",
  "Ping Pong Table": "https://images.unsplash.com/photo-1558743212-d8d3c5a27f50?w=600&q=80",
  "Karting Activity": "https://images.unsplash.com/photo-1560986752-2e31a7e87fde?w=600&q=80",
  "Paintball Activity": "https://images.unsplash.com/photo-1564349683136-77e08dba1ef7?w=600&q=80",
};

const REWARD_DESCRIPTIONS: Record<string, string> = {
  "Tips": "Test purchase — tip the team 1₭. Good for checking the shop works.",
  "1 Year Spotify": "12 months of ad-free music. Digital code delivered via email. Your focus playlists deserve it.",
  "ClassPass Gift Card": "10-class pack. Gym, yoga, boxing, pilates — pick your vibe.",
  "Nice Backpack": "Premium laptop backpack. Upgrade your daily carry.",
  "Amazon Gift Card $50": "Shop for anything on Amazon. Digital code delivered via email.",
  "AirPods 4": "Active Noise Cancellation. Silence the world. Focus on what matters.",
  "Whoop Band": "12-month membership included. Track your sleep, recovery, and strain.",
  "Oura Ring": "Heritage model, one year membership. Sleep and readiness data on your finger.",
  "DJI Mini Drone": "DJI Mini 4K. Fly it, film it, flex it. Under 250g — no license needed.",
  "AirPods Max": "Over-ear noise cancelling headphones. Premium sound for deep work.",
  "Flip Phone": "Samsung Galaxy Z Flip. The cool phone. You know you want it.",
  "iPad Air": "M3 chip, 11-inch. Draw, code, watch, read — your portable everything.",
  "iPhone 17 Pro": "Latest iPhone. The ultimate reward for the ultimate grinder.",
  "Apple Studio Display": "Or equivalent 5K monitor. Transform your desk setup.",
  "Trackpad": "Apple Magic Trackpad for the office. Smooth gestures for everyone.",
  "Insta360 Webcam": "Link 2 AI webcam for meetings. Look sharp on every call.",
  "Nintendo Switch Controllers": "2x Pro controllers for office gaming. Settle it in Smash.",
  "Team Lunch": "Lunch for the whole team (~$50/person). Pick the spot, feed the crew.",
  "Luxury Coffee Machine": "Nespresso Vertuo for the office. Barista-grade coffee, zero effort.",
  "Devialet Speaker": "Phantom Reactor for the office. Insane sound in a tiny package.",
  "Ping Pong Table": "Pro-grade table for the office. Settle disputes the right way.",
  "Karting Activity": "Go-karting outing for the whole team. Who's the fastest?",
  "Paintball Activity": "Paintball day for the whole team. Battle your coworkers. No mercy.",
};

function getImageForReward(reward: Reward): string {
  if (reward.image_url) return reward.image_url;
  if (REWARD_IMAGES[reward.name]) return REWARD_IMAGES[reward.name];
  for (const [key, url] of Object.entries(REWARD_IMAGES)) {
    if (reward.name.toLowerCase().includes(key.toLowerCase())) return url;
  }
  return "https://images.unsplash.com/photo-1513151233558-d860c5398176?w=600&q=80";
}

function getDescriptionForReward(reward: Reward): string {
  // Prefer DB description first (admin can edit it)
  if (reward.description) return reward.description;
  if (REWARD_DESCRIPTIONS[reward.name]) return REWARD_DESCRIPTIONS[reward.name];
  for (const [key, desc] of Object.entries(REWARD_DESCRIPTIONS)) {
    if (reward.name.toLowerCase().includes(key.toLowerCase())) return desc;
  }
  return "A reward worth earning. Keep giving kudoz.";
}

interface ShopProductCardProps {
  reward: Reward;
  index: number;
  featured?: boolean;
  onPurchase?: (rewardId: string) => void;
  userBalance?: number | null;
}

export function ShopProductCard({ reward, index, featured = false, onPurchase, userBalance }: ShopProductCardProps) {
  const imageUrl = getImageForReward(reward);
  const description = getDescriptionForReward(reward);
  const canAfford = userBalance != null && userBalance >= reward.price;
  const isLoggedIn = userBalance != null;

  function handleClick() {
    if (onPurchase) onPurchase(reward.id);
  }

  if (featured) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.03 }}
        className="col-span-full md:col-span-2"
      >
        <div className="border-2 border-border rounded-xl overflow-hidden bg-card hover:border-kudoz-yellow transition-colors">
          <div className="grid md:grid-cols-2">
            <div className="relative h-64 md:h-80 bg-muted">
              <Image
                src={imageUrl}
                alt={reward.name}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 50vw"
              />
            </div>
            <div className="p-6 flex flex-col justify-center gap-4">
              <div className="inline-flex">
                <span className="font-mono text-sm font-bold bg-kudoz-yellow text-kudoz-espresso px-3 py-1 rounded-lg border-2 border-kudoz-gold-dark/20">
                  {reward.price} ₭
                </span>
              </div>
              <h3 className="font-heading text-2xl uppercase">{reward.name}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {description}
              </p>
              {reward.stock !== null && (
                <p className="text-xs text-muted-foreground">
                  {reward.stock} left in stock
                </p>
              )}
              <button
                onClick={handleClick}
                disabled={isLoggedIn && !canAfford}
                className="self-start font-heading text-sm uppercase tracking-wide bg-kudoz-yellow text-kudoz-espresso px-6 py-2.5 rounded-lg border-2 border-kudoz-gold-dark/20 hover:bg-kudoz-gold-glow transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isLoggedIn && !canAfford ? "NOT ENOUGH ₭" : "REQUEST"}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
    >
      <div className="border-2 border-border rounded-xl overflow-hidden bg-card hover:border-kudoz-yellow transition-colors group">
        <div className="relative h-48 bg-muted">
          <Image
            src={imageUrl}
            alt={reward.name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes="(max-width: 768px) 100vw, 33vw"
          />
          <div className="absolute top-3 right-3">
            <span className="font-mono text-xs font-bold bg-kudoz-yellow text-kudoz-espresso px-2.5 py-1 rounded-lg border-2 border-kudoz-gold-dark/20">
              {reward.price} ₭
            </span>
          </div>
        </div>
        <div className="p-4">
          <h3 className="font-heading text-base uppercase">{reward.name}</h3>
          <p className="text-muted-foreground text-xs mt-1 line-clamp-2 leading-relaxed">
            {description}
          </p>
          {reward.stock !== null && (
            <p className="text-[10px] text-muted-foreground mt-2">
              {reward.stock} left
            </p>
          )}
          <button
            onClick={handleClick}
            disabled={isLoggedIn && !canAfford}
            className="mt-3 w-full font-heading text-xs uppercase tracking-wide bg-kudoz-yellow text-kudoz-espresso px-4 py-2 rounded-lg border-2 border-kudoz-gold-dark/20 hover:bg-kudoz-gold-glow transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isLoggedIn && !canAfford ? "NOT ENOUGH ₭" : "REQUEST"}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

interface TeamProductCardProps {
  reward: Reward;
  index: number;
  onPurchase?: (rewardId: string) => void;
  userBalance?: number | null;
}

export function TeamProductCard({ reward, index, onPurchase, userBalance }: TeamProductCardProps) {
  const imageUrl = getImageForReward(reward);
  const description = getDescriptionForReward(reward);
  const canAfford = userBalance != null && userBalance >= reward.price;
  const isLoggedIn = userBalance != null;

  function handleClick() {
    if (onPurchase) onPurchase(reward.id);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
    >
      <div className="border-2 border-border rounded-xl overflow-hidden bg-card hover:border-kudoz-yellow transition-colors flex">
        <div className="relative w-40 shrink-0 bg-muted">
          <Image
            src={imageUrl}
            alt={reward.name}
            fill
            className="object-cover"
            sizes="160px"
          />
        </div>
        <div className="p-4 flex flex-col justify-center gap-2 flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-heading text-base uppercase truncate">{reward.name}</h3>
            <span className="font-mono text-xs font-bold bg-kudoz-yellow text-kudoz-espresso px-2.5 py-1 rounded-lg border-2 border-kudoz-gold-dark/20 shrink-0">
              {reward.price} ₭
            </span>
          </div>
          <p className="text-muted-foreground text-xs line-clamp-2 leading-relaxed">
            {description}
          </p>
          <div className="flex items-center gap-2 mt-1">
            {reward.stock !== null && (
              <p className="text-[10px] text-muted-foreground">
                {reward.stock} left
              </p>
            )}
            <button
              onClick={handleClick}
              disabled={isLoggedIn && !canAfford}
              className="ml-auto font-heading text-xs uppercase tracking-wide bg-kudoz-yellow text-kudoz-espresso px-4 py-1.5 rounded-lg border-2 border-kudoz-gold-dark/20 hover:bg-kudoz-gold-glow transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isLoggedIn && !canAfford ? "NOT ENOUGH ₭" : "REQUEST"}
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
