"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { contactApi } from "@/lib/api/contact";

const EMPTY = { name: "", email: "", subject: "", message: "", website: "" };

/**
 * Contact form → POST /contact (backend emails the site inbox, Reply-To the
 * visitor). The hidden "website" field is a honeypot for bots. If sending
 * fails, the visitor is pointed to the plain email address instead.
 */
export function ContactForm({ to }: { to: string }) {
  const [values, setValues] = useState(EMPTY);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  function set<K extends keyof typeof values>(key: K, v: string) {
    setValues((prev) => ({ ...prev, [key]: v }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setError("");
    try {
      const res = await contactApi.send(values);
      setStatus("sent");
      setValues(EMPTY);
      toast.success(res.message);
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="rounded-lg border border-[var(--color-border)] p-6">
        <p className="font-medium">Thanks — your message has been sent.</p>
        <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
          We&rsquo;ll reply to the email address you gave us.
        </p>
        <Button variant="outline" className="mt-4" onClick={() => setStatus("idle")}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            required
            maxLength={100}
            autoComplete="name"
            value={values.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            required
            maxLength={200}
            autoComplete="email"
            value={values.email}
            onChange={(e) => set("email", e.target.value)}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="subject">Subject</Label>
        <Input
          id="subject"
          maxLength={150}
          value={values.subject}
          onChange={(e) => set("subject", e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="message">Message</Label>
        <textarea
          id="message"
          required
          minLength={10}
          maxLength={5000}
          rows={6}
          value={values.message}
          onChange={(e) => set("message", e.target.value)}
          className="flex w-full rounded-md border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
        />
      </div>
      {/* Honeypot: invisible to people and screen readers; bots tend to fill it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">Website</label>
        <input
          id="website"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={(e) => set("website", e.target.value)}
        />
      </div>
      {status === "error" && (
        <p role="alert" className="text-sm text-red-600">
          {error} You can also email us directly at{" "}
          <a href={`mailto:${to}`} className="underline">
            {to}
          </a>
          .
        </p>
      )}
      <Button type="submit" size="lg" disabled={status === "sending"}>
        <Send className="h-4 w-4" />
        {status === "sending" ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
