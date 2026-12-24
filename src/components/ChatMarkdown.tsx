"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { isVerifiedHref } from "@/lib/assistant/schema";

interface ChatMarkdownProps {
  text: string;
  onInternalNavigate?: () => void;
}

function isSafeLink(href: string): boolean {
  if (!href) return false;
  if (isVerifiedHref(href)) return true;
  if (/^\/(#[a-z0-9-]+)?$/i.test(href)) return true;
  return false;
}

function renderLink(
  label: string,
  href: string,
  key: string,
  onInternalNavigate?: () => void,
): ReactNode {
  if (!isSafeLink(href)) {
    return <span key={key}>{label}</span>;
  }
  const isAsset = /\.(pdf|png|webp|jpg)$/i.test(href);
  if (href.startsWith("/") && !isAsset) {
    return (
      <Link
        key={key}
        href={href}
        className="chatLink"
        onClick={() => onInternalNavigate?.()}
      >
        {label}
      </Link>
    );
  }
  if (href.startsWith("mailto:")) {
    return (
      <a key={key} href={href} className="chatLink">
        {label}
      </a>
    );
  }
  return (
    <a
      key={key}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="chatLink"
    >
      {label}
    </a>
  );
}

// Safe inline parser for **bold**, *italic*, `code`, and [label](url).
function renderInline(
  text: string,
  keyPrefix: string,
  onInternalNavigate?: () => void,
): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern =
    /(\[[^\]]+\]\([^)]+\)|`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let partIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${partIdx++}`;

    if (token.startsWith("[")) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        nodes.push(
          renderLink(linkMatch[1], linkMatch[2].trim(), key, onInternalNavigate),
        );
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith("`")) {
      nodes.push(
        <code key={key} className="chatCode">
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("**")) {
      nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("*")) {
      nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
    } else {
      nodes.push(token);
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export default function ChatMarkdown({
  text,
  onInternalNavigate,
}: ChatMarkdownProps) {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let blockIdx = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(
        <pre key={`b-${blockIdx++}`} className="chatPre">
          <code>{codeLines.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    // Heading
    const headingMatch = trimmed.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      blocks.push(
        <p key={`b-${blockIdx++}`} className="chatHeading">
          {renderInline(headingMatch[1], `h-${blockIdx}`, onInternalNavigate)}
        </p>,
      );
      i++;
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: ReactNode[] = [];
      let itemIdx = 0;
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        const content = lines[i].trim().replace(/^[-*•]\s+/, "");
        items.push(
          <li key={`li-${itemIdx++}`}>
            {renderInline(content, `ul-${blockIdx}-${itemIdx}`, onInternalNavigate)}
          </li>,
        );
        i++;
      }
      blocks.push(
        <ul key={`b-${blockIdx++}`} className="chatList">
          {items}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: ReactNode[] = [];
      let itemIdx = 0;
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const content = lines[i].trim().replace(/^\d+\.\s+/, "");
        items.push(
          <li key={`oli-${itemIdx++}`}>
            {renderInline(content, `ol-${blockIdx}-${itemIdx}`, onInternalNavigate)}
          </li>,
        );
        i++;
      }
      blocks.push(
        <ol key={`b-${blockIdx++}`} className="chatList">
          {items}
        </ol>,
      );
      continue;
    }

    // Regular paragraph (group consecutive plain lines)
    const paraLines: string[] = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("```") &&
      !/^#{1,3}\s+/.test(lines[i].trim()) &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p key={`b-${blockIdx++}`} className="chatPara">
        {renderInline(
          paraLines.join(" "),
          `p-${blockIdx}`,
          onInternalNavigate,
        )}
      </p>,
    );
  }

  return <div className="chatMarkdown">{blocks}</div>;
}
