"use client";

import { Fragment } from "react";
import { openExternalAuthUrl } from "@/lib/apiClient";

const CODE_FENCE_SPLIT = /(```[\s\S]*?```)/g;
const INLINE_TOKEN_SPLIT = /(`[^`\n]+`|https?:\/\/[^\s<>"']+)/g;

interface ChatRichTextProps {
  readonly content: string;
}

export function ChatRichText({ content }: ChatRichTextProps) {
  if (!content) {
    return null;
  }

  const blocks = content.split(CODE_FENCE_SPLIT);

  return (
    <div className="space-y-1.5 text-xs leading-relaxed break-words whitespace-pre-wrap text-sky-50/95">
      {blocks.map((block, blockIdx) => {
        if (block.startsWith("```") && block.endsWith("```") && block.length >= 6) {
          const inner = block.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, "");
          return (
            <pre
              key={blockIdx}
              className="spatial-scroll overflow-x-auto rounded-xl border border-white/14 bg-slate-950/65 px-3 py-2 font-mono text-[11px] text-sky-200"
            >
              <code>{inner}</code>
            </pre>
          );
        }

        const tokens = block.split(INLINE_TOKEN_SPLIT);
        return (
          <Fragment key={blockIdx}>
            {tokens.map((token, idx) => {
              if (token.startsWith("`") && token.endsWith("`") && token.length >= 2) {
                return (
                  <code
                    key={idx}
                    className="rounded-md border border-white/15 bg-slate-950/55 px-1.5 py-0.5 font-mono text-[11px] text-sky-200"
                  >
                    {token.slice(1, -1)}
                  </code>
                );
              }

              if (token.startsWith("http://") || token.startsWith("https://")) {
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => openExternalAuthUrl(token)}
                    className="inline text-left font-medium text-sky-300 underline decoration-sky-400/55 underline-offset-2 hover:text-sky-200"
                  >
                    {token}
                  </button>
                );
              }

              return <Fragment key={idx}>{token}</Fragment>;
            })}
          </Fragment>
        );
      })}
    </div>
  );
}
