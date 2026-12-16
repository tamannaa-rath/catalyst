"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/ui";

export function ShareLink({ link, message }: { link: string; message: string }) {
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this link:", link); // older phones / non-https pages block the clipboard
    }
  }

  return (
    <>
      <div className="flex items-center gap-2 rounded-2xl border-2 border-line bg-white p-2 pl-4">
        {/* On a narrow phone the start of the address is cut, never the code itself. */}
        <span className="flex min-w-0 flex-1 font-extrabold" title={link}>
          <span className="truncate text-muted">{link.replace(/^https?:\/\//, "").replace(/[^/]+$/, "")}</span>
          <span className="shrink-0 text-brand">{link.split("/").pop()}</span>
        </span>
        <button
          type="button"
          onClick={copy}
          className={`min-h-11 shrink-0 rounded-xl px-4 font-extrabold text-white ${copied ? "bg-go" : "bg-brand"}`}
        >
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>

      <p className="rounded-2xl bg-mint-wash p-3 text-sm font-semibold">{message}</p>

      <ButtonLink
        tone="go"
        href={`https://wa.me/?text=${encodeURIComponent(message)}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => setShared(true)}
      >
        {shared ? "Opened WhatsApp ✓ Share again" : "Share on WhatsApp"}
      </ButtonLink>
    </>
  );
}
