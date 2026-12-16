import type { ChatReactionKey } from "@/types/contracts";

interface IconProps {
  readonly className?: string;
}

export const REACTION_ORDER: readonly {
  readonly key: ChatReactionKey;
  readonly label: string;
}[] = [
  { key: "heart", label: "Нравится" },
  { key: "fire", label: "Огонь" },
  { key: "like", label: "Поддерживаю" },
  { key: "laugh", label: "Радость" },
  { key: "wow", label: "Искры" },
  { key: "check", label: "Принято" },
];

export function ReactionSvg({
  reaction,
  className = "h-3.5 w-3.5",
}: {
  readonly reaction: ChatReactionKey;
  readonly className?: string;
}) {
  switch (reaction) {
    case "heart":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 20.5s-7.5-4.7-9.2-9.3C1.4 7.4 4.1 4 7.7 4c2 0 3.4 1 4.3 2.4C12.9 5 14.3 4 16.3 4c3.6 0 6.3 3.4 4.9 7.2-1.7 4.6-9.2 9.3-9.2 9.3Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "fire":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12.5 2.5c.6 3.5-2 5.2-2 8 0 1.6 1.2 2.8 2.7 2.8 1.9 0 2.8-1.6 2.8-3.3 2.3 1.7 3.5 4.1 3.5 6.5a7.5 7.5 0 1 1-15 0c0-3.7 2.4-6.9 5.5-9 .3 1.5 1.1 2.4 2.1 2.7-.2-2.6.1-5.3.4-7.7Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "like":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3Zm0 0 4.2-6.6a1.8 1.8 0 0 1 3.3 1.2L13.8 10h5.4a2 2 0 0 1 1.9 2.5l-1.6 6A2 2 0 0 1 17.6 20H7"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "laugh":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M8 14.2c.9 1.8 2.3 2.8 4 2.8s3.1-1 4-2.8M8.5 9.5h.01M15.5 9.5h.01"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case "wow":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="m12 2.5 2.1 5.9 5.9 2.1-5.9 2.1-2.1 5.9-2.1-5.9-5.9-2.1 5.9-2.1L12 2.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "check":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="m8.2 12.3 2.5 2.5 5.2-5.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

export function ReplyArrowIcon({ className = "h-3.5 w-3.5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M9 14 4 9l5-5M4 9h10.5A5.5 5.5 0 0 1 20 14.5V19"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EditPencilIcon({ className = "h-3.5 w-3.5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M15.5 5.5 18.5 8.5M4 20l3.8-.8L19.2 7.8a1.5 1.5 0 0 0 0-2.1l-.9-.9a1.5 1.5 0 0 0-2.1 0L4.8 16.2 4 20Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PinIcon({ className = "h-3.5 w-3.5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="m15 4 5 5-3.5 3.5.5 4.5-4.5-4.5L7 18l-1-1 5.5-5.5L7 7l4.5.5L15 4Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PaperclipMediaIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="m21.4 11.1-8.5 8.5a5.5 5.5 0 0 1-7.8-7.8l8.5-8.5a3.7 3.7 0 0 1 5.2 5.2l-8.5 8.5a1.8 1.8 0 0 1-2.6-2.6l7.8-7.8"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SmilePlusIcon({ className = "h-3.5 w-3.5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M19 3v4M17 5h4M20.8 13a9 9 0 1 1-7.8-9.9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M8.5 14.5c.9 1.3 2.1 2 3.5 2s2.6-.7 3.5-2M9 10h.01M15 10h.01"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
