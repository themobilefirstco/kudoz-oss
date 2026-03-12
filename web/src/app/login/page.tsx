"use client";

import { useState } from "react";

// TODO: Change this to your company's email domain
const EMAIL_DOMAIN = "@yourcompany.com";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.endsWith(EMAIL_DOMAIN)) {
      setErrorMsg(`Must use a ${EMAIL_DOMAIN} email`);
      setStatus("error");
      return;
    }

    setStatus("loading");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.toLowerCase() }),
    });

    if (!res.ok) {
      const data = await res.json();
      setErrorMsg(data.error || "Something went wrong");
      setStatus("error");
      return;
    }

    setStatus("sent");
  }

  if (status === "sent") {
    return (
      <div className="mx-auto max-w-sm px-4 py-20 text-center">
        <div className="text-5xl mb-6">📬</div>
        <h1 className="font-heading text-3xl uppercase mb-4">CHECK YOUR EMAIL</h1>
        <p className="text-muted-foreground text-sm">
          We sent a login link to <strong>{email}</strong>. Click it to access the Kudoz Shop.
        </p>
        <p className="text-muted-foreground text-xs mt-4">
          Link expires in 15 minutes.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-20">
      <h1 className="font-heading text-4xl uppercase mb-2">LOG IN</h1>
      <p className="text-muted-foreground text-sm mb-8">
        Enter your company email to access the Kudoz Shop.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="email"
          placeholder={`you${EMAIL_DOMAIN}`}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (status === "error") setStatus("idle");
          }}
          className="w-full rounded-lg border-2 border-border bg-card px-4 py-3 text-sm font-mono focus:border-kudoz-yellow focus:outline-none"
          required
        />

        {status === "error" && (
          <p className="text-red-500 text-xs">{errorMsg}</p>
        )}

        <button
          type="submit"
          disabled={status === "loading"}
          className="w-full font-heading text-sm uppercase tracking-wide bg-kudoz-yellow text-kudoz-espresso px-6 py-3 rounded-lg border-2 border-kudoz-gold-dark/20 hover:bg-kudoz-gold-glow transition-colors disabled:opacity-50"
        >
          {status === "loading" ? "SENDING..." : "SEND MAGIC LINK"}
        </button>
      </form>
    </div>
  );
}
