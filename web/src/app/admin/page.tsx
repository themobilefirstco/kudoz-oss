"use client";

import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { COUNTRIES } from "@kudoz/shared";

interface Reward {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image_url: string | null;
  is_active: boolean;
}

interface TeamEvent {
  userId: string;
  displayName: string;
  slackName: string;
  avatarUrl: string | null;
  eventType: "birthday" | "anniversary";
  eventDate: string;
  fullDate: string;
  nextOccurrence: string;
  daysUntil: number;
  years?: number;
  missed?: boolean;
}

interface MissingData {
  userId: string;
  displayName: string;
  slackName: string;
  missingBirthday: boolean;
  missingStartDate: boolean;
}

export default function AdminPage() {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    // Check if user is admin via the API (uses kudoz-user cookie)
    fetch("/api/admin/users")
      .then((res) => {
        setAuthenticated(res.ok);
        setChecking(false);
      })
      .catch(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="text-muted-foreground">Checking access...</p>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="font-heading text-3xl uppercase mb-4">ADMIN ONLY</h1>
        <p className="text-muted-foreground text-sm mb-6">
          Log in with an admin email to access this page.
        </p>
        <a
          href="/login"
          className="inline-block font-heading text-sm uppercase tracking-wide bg-kudoz-yellow text-kudoz-espresso px-6 py-3 rounded-lg border-2 border-kudoz-gold-dark/20 hover:bg-kudoz-gold-glow transition-colors"
        >
          LOG IN
        </a>
      </div>
    );
  }

  return <AdminDashboard />;
}

function AdminDashboard() {
  const [users, setUsers] = useState<Record<string, unknown>[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [purchases, setPurchases] = useState<Record<string, unknown>[]>([]);
  const [teamEvents, setTeamEvents] = useState<TeamEvent[]>([]);
  const [missingData, setMissingData] = useState<MissingData[]>([]);

  // Bank give form
  const [bankAmount, setBankAmount] = useState("");
  const [bankRecipient, setBankRecipient] = useState("");
  const [bankDescription, setBankDescription] = useState("");

  // New reward form
  const [newReward, setNewReward] = useState({
    name: "",
    description: "",
    price: "",
    category: "personal",
  });

  // Edit reward
  const [editingReward, setEditingReward] = useState<Reward | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const [usersRes, rewardsRes, purchasesRes, eventsRes] = await Promise.all([
      fetch("/api/admin/users"),
      fetch("/api/admin/rewards"),
      fetch("/api/admin/purchases"),
      fetch("/api/admin/events"),
    ]);
    if (usersRes.ok) setUsers(await usersRes.json());
    if (rewardsRes.ok) setRewards(await rewardsRes.json());
    if (purchasesRes.ok) setPurchases(await purchasesRes.json());
    if (eventsRes.ok) {
      const eventsData = await eventsRes.json();
      setTeamEvents(eventsData.events || []);
      setMissingData(eventsData.missingData || []);
    }
  }

  async function sendBankGive() {
    const res = await fetch("/api/admin/bank-give", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: bankRecipient,
        amount: parseInt(bankAmount),
        description: bankDescription,
      }),
    });
    if (res.ok) {
      toast.success("Bank give sent!");
      setBankAmount("");
      setBankRecipient("");
      setBankDescription("");
      loadData();
    } else {
      const data = await res.json();
      toast.error(data.error || "Failed");
    }
  }

  async function addReward() {
    const res = await fetch("/api/admin/rewards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newReward,
        price: parseInt(newReward.price),
      }),
    });
    if (res.ok) {
      toast.success("Reward added!");
      setNewReward({ name: "", description: "", price: "", category: "personal" });
      loadData();
    } else {
      toast.error("Failed to add reward");
    }
  }

  async function fulfillPurchase(purchaseId: string) {
    const res = await fetch("/api/admin/purchases", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ purchaseId, status: "fulfilled" }),
    });
    if (res.ok) {
      toast.success("Purchase fulfilled!");
      loadData();
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-heading text-2xl uppercase mb-6">Admin Panel</h1>

      <Tabs defaultValue="rewards">
        <TabsList className="mb-4">
          <TabsTrigger value="bank">Bank Give</TabsTrigger>
          <TabsTrigger value="rewards">Rewards</TabsTrigger>
          <TabsTrigger value="purchases">
            Purchases ({purchases.filter((p) => p.status === "pending").length})
          </TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="team">Team</TabsTrigger>
        </TabsList>

        {/* Bank Give */}
        <TabsContent value="bank">
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle>Give from the Bank</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <select
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                value={bankRecipient}
                onChange={(e) => setBankRecipient(e.target.value)}
              >
                <option value="">Select recipient...</option>
                {users.map((u) => (
                  <option key={u.id as string} value={u.id as string}>
                    {u.display_name as string} (@{u.slack_name as string})
                  </option>
                ))}
              </select>
              <Input
                type="number"
                placeholder="Amount"
                value={bankAmount}
                onChange={(e) => setBankAmount(e.target.value)}
                className="rounded-xl"
                min={1}
              />
              <Input
                placeholder="Description (e.g., Clean the office)"
                value={bankDescription}
                onChange={(e) => setBankDescription(e.target.value)}
                className="rounded-xl"
              />
              <Button onClick={sendBankGive} className="rounded-xl">
                Send from Bank
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Rewards Management */}
        <TabsContent value="rewards">
          <Card className="rounded-2xl mb-4">
            <CardHeader>
              <CardTitle>Add Reward</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input
                placeholder="Name"
                value={newReward.name}
                onChange={(e) =>
                  setNewReward({ ...newReward, name: e.target.value })
                }
                className="rounded-xl"
              />
              <Input
                placeholder="Description"
                value={newReward.description}
                onChange={(e) =>
                  setNewReward({ ...newReward, description: e.target.value })
                }
                className="rounded-xl"
              />
              <div className="flex gap-3">
                <Input
                  type="number"
                  placeholder="Price (kudoz)"
                  value={newReward.price}
                  onChange={(e) =>
                    setNewReward({ ...newReward, price: e.target.value })
                  }
                  className="rounded-xl"
                  min={1}
                />
                <select
                  className="rounded-xl border border-input bg-background px-3 py-2 text-sm"
                  value={newReward.category}
                  onChange={(e) =>
                    setNewReward({ ...newReward, category: e.target.value })
                  }
                >
                  <option value="personal">Personal</option>
                  <option value="team">Team</option>
                </select>
              </div>
              <Button onClick={addReward} className="rounded-xl">
                Add Reward
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-2">
            {rewards.map((r) => (
              <div
                key={r.id}
                className={`flex items-center justify-between rounded-xl border p-3 ${
                  !r.is_active ? "opacity-50" : ""
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {r.image_url ? (
                    <img
                      src={r.image_url}
                      alt={r.name}
                      className="w-10 h-10 rounded-lg object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-muted shrink-0 flex items-center justify-center text-xs text-muted-foreground">
                      ?
                    </div>
                  )}
                  <div className="min-w-0">
                    <span className="text-sm font-medium">{r.name}</span>
                    <Badge className="ml-2 text-xs" variant="secondary">
                      {r.category}
                    </Badge>
                    {!r.is_active && (
                      <Badge className="ml-1 text-xs" variant="outline">
                        inactive
                      </Badge>
                    )}
                    {r.description && (
                      <p className="text-xs text-muted-foreground truncate max-w-md">
                        {r.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono font-bold text-sm">{r.price} ₭</span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-lg text-xs"
                    onClick={() => setEditingReward({ ...r })}
                  >
                    Edit
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* Purchases */}
        <TabsContent value="purchases">
          <div className="space-y-3">
            {purchases.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No purchases yet
              </p>
            ) : (
              purchases.map((p) => (
                <Card key={p.id as string} className="rounded-xl">
                  <CardContent className="flex items-center justify-between p-4">
                    <div>
                      <p className="text-sm font-medium">
                        {(p.user as Record<string, unknown>)?.display_name as string} purchased{" "}
                        {(p.reward as Record<string, unknown>)?.name as string}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(p.created_at as string).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          p.status === "fulfilled" ? "default" : "secondary"
                        }
                      >
                        {p.status as string}
                      </Badge>
                      {p.status === "pending" && (
                        <Button
                          size="sm"
                          onClick={() => fulfillPurchase(p.id as string)}
                          className="rounded-lg"
                        >
                          Fulfill
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Users */}
        <TabsContent value="users">
          <div className="space-y-2">
            {users.map((u) => (
              <div
                key={u.id as string}
                className="flex items-center justify-between rounded-xl border p-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="min-w-0">
                    <span className="text-sm font-medium">
                      {u.display_name as string}
                    </span>
                    <span className="text-xs text-muted-foreground ml-2">
                      @{u.slack_name as string}
                    </span>
                    {(u.is_admin as boolean) && (
                      <Badge className="ml-2 text-[10px]" variant="secondary">
                        Admin
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <select
                    className="rounded-lg border border-input bg-background px-2 py-1 text-xs w-28"
                    value={(u.country as string) || ""}
                    onChange={async (e) => {
                      const country = e.target.value || null;
                      const res = await fetch("/api/admin/users", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id: u.id, country }),
                      });
                      if (res.ok) {
                        toast.success("Country updated");
                        loadData();
                      } else {
                        toast.error("Failed to update country");
                      }
                    }}
                  >
                    <option value="">No country</option>
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <span className="font-mono font-bold text-sm">
                    {u.balance as number} ₭
                  </span>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* Team Events */}
        <TabsContent value="team">
          <div className="space-y-6">
            {/* Missed Events */}
            {teamEvents.filter((e) => e.missed).length > 0 && (
              <Card className="rounded-2xl border-red-200 bg-red-50/50">
                <CardHeader>
                  <CardTitle className="text-red-700 text-base">
                    Missed Events (no kudoz awarded)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {teamEvents
                    .filter((e) => e.missed)
                    .map((e) => (
                      <div
                        key={`${e.userId}-${e.eventType}`}
                        className="flex items-center justify-between rounded-xl border border-red-200 bg-white p-3"
                      >
                        <div className="flex items-center gap-3">
                          {e.avatarUrl ? (
                            <img
                              src={e.avatarUrl}
                              alt={e.displayName}
                              className="w-8 h-8 rounded-full"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs">
                              ?
                            </div>
                          )}
                          <div>
                            <span className="text-sm font-medium">
                              {e.displayName}
                            </span>
                            <span className="text-xs text-muted-foreground ml-2">
                              @{e.slackName}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="secondary"
                            className="text-xs bg-red-100 text-red-700"
                          >
                            {e.eventType === "birthday" ? "Birthday" : `${e.years}yr Anniversary`}
                          </Badge>
                          <span className="text-xs text-red-600 font-medium">
                            {Math.abs(e.daysUntil)}d ago
                          </span>
                        </div>
                      </div>
                    ))}
                </CardContent>
              </Card>
            )}

            {/* Upcoming Events */}
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-base">
                  Upcoming Events (next 90 days)
                </CardTitle>
              </CardHeader>
              <CardContent>
                {teamEvents.filter((e) => !e.missed && e.daysUntil >= 0).length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No upcoming events in the next 90 days
                  </p>
                ) : (
                  <div className="space-y-2">
                    {teamEvents
                      .filter((e) => !e.missed && e.daysUntil >= 0)
                      .map((e) => (
                        <div
                          key={`${e.userId}-${e.eventType}`}
                          className="flex items-center justify-between rounded-xl border p-3"
                        >
                          <div className="flex items-center gap-3">
                            {e.avatarUrl ? (
                              <img
                                src={e.avatarUrl}
                                alt={e.displayName}
                                className="w-8 h-8 rounded-full"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs">
                                ?
                              </div>
                            )}
                            <div>
                              <span className="text-sm font-medium">
                                {e.displayName}
                              </span>
                              <span className="text-xs text-muted-foreground ml-2">
                                {e.nextOccurrence}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge
                              variant="secondary"
                              className="text-xs"
                            >
                              {e.eventType === "birthday"
                                ? "Birthday"
                                : `${e.years}yr Anniversary`}
                            </Badge>
                            <span
                              className={`text-xs font-medium ${
                                e.daysUntil === 0
                                  ? "text-green-600"
                                  : e.daysUntil <= 7
                                  ? "text-orange-600"
                                  : "text-muted-foreground"
                              }`}
                            >
                              {e.daysUntil === 0
                                ? "Today!"
                                : e.daysUntil === 1
                                ? "Tomorrow"
                                : `in ${e.daysUntil}d`}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Missing Data */}
            {missingData.length > 0 && (
              <Card className="rounded-2xl border-amber-200 bg-amber-50/50">
                <CardHeader>
                  <CardTitle className="text-amber-700 text-base">
                    Missing Data ({missingData.length} members)
                  </CardTitle>
                  <p className="text-xs text-amber-600">
                    Use <code className="bg-amber-100 px-1 rounded">/invite-kudoz @user birthday:YYYY-MM-DD started:YYYY-MM-DD</code> in Slack to set dates
                  </p>
                </CardHeader>
                <CardContent className="space-y-2">
                  {missingData.map((m) => (
                    <div
                      key={m.userId}
                      className="flex items-center justify-between rounded-xl border border-amber-200 bg-white p-3"
                    >
                      <div>
                        <span className="text-sm font-medium">
                          {m.displayName}
                        </span>
                        <span className="text-xs text-muted-foreground ml-2">
                          @{m.slackName}
                        </span>
                      </div>
                      <div className="flex gap-1">
                        {m.missingBirthday && (
                          <Badge
                            variant="outline"
                            className="text-[10px] border-amber-300 text-amber-700"
                          >
                            no birthday
                          </Badge>
                        )}
                        {m.missingStartDate && (
                          <Badge
                            variant="outline"
                            className="text-[10px] border-amber-300 text-amber-700"
                          >
                            no start date
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit Reward Modal */}
      {editingReward && (
        <EditRewardModal
          reward={editingReward}
          onClose={() => setEditingReward(null)}
          onSaved={() => {
            setEditingReward(null);
            loadData();
          }}
        />
      )}
    </div>
  );
}

function EditRewardModal({
  reward,
  onClose,
  onSaved,
}: {
  reward: Reward;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name: reward.name,
    description: reward.description,
    price: String(reward.price),
    category: reward.category,
    is_active: reward.is_active,
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState(reward.image_url);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleSave() {
    setSaving(true);
    const res = await fetch("/api/admin/rewards", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: reward.id,
        name: form.name,
        description: form.description,
        price: parseInt(form.price),
        category: form.category,
        is_active: form.is_active,
        image_url: imageUrl,
      }),
    });
    setSaving(false);

    if (res.ok) {
      toast.success("Reward updated!");
      onSaved();
    } else {
      const data = await res.json();
      toast.error(data.error || "Failed to update");
    }
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("rewardId", reward.id);

    const res = await fetch("/api/admin/upload", {
      method: "POST",
      body: formData,
    });

    setUploading(false);

    if (res.ok) {
      const data = await res.json();
      setImageUrl(data.url);
      toast.success("Image uploaded!");
    } else {
      const data = await res.json();
      toast.error(data.error || "Upload failed");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-card rounded-2xl border-2 border-border w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-xl uppercase">Edit Reward</h2>
            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground text-lg"
            >
              ✕
            </button>
          </div>

          {/* Image */}
          <div>
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Image
            </label>
            <div className="mt-1 flex items-center gap-3">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={form.name}
                  className="w-20 h-20 rounded-lg object-cover"
                />
              ) : (
                <div className="w-20 h-20 rounded-lg bg-muted flex items-center justify-center text-sm text-muted-foreground">
                  No image
                </div>
              )}
              <div className="space-y-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-lg text-xs"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                >
                  {uploading ? "Uploading..." : "Upload Image"}
                </Button>
                {imageUrl && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="rounded-lg text-xs text-red-500"
                    onClick={() => setImageUrl(null)}
                  >
                    Remove
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Name */}
          <div>
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Name
            </label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-xl mt-1"
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Description
            </label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm mt-1 min-h-[80px] resize-y"
            />
          </div>

          {/* Price + Category */}
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Price (₭)
              </label>
              <Input
                type="number"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="rounded-xl mt-1"
                min={1}
              />
            </div>
            <div className="flex-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Category
              </label>
              <select
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm mt-1"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="personal">Personal</option>
                <option value="team">Team</option>
              </select>
            </div>
          </div>

          {/* Active toggle */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_active"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              className="rounded"
            />
            <label htmlFor="is_active" className="text-sm">
              Active (visible in shop)
            </label>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <Button
              onClick={handleSave}
              disabled={saving}
              className="rounded-xl flex-1"
            >
              {saving ? "Saving..." : "Save Changes"}
            </Button>
            <Button
              variant="outline"
              onClick={onClose}
              className="rounded-xl"
            >
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
