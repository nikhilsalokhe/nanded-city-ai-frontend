import { Fragment, type ReactNode } from "react";

/** Minimal, safe text renderer: paragraphs, bullet/numbered lists and **bold**. No HTML is injected. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i} className="font-semibold text-ink">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

export function MessageText({ text }: { text: string }) {
  const lines = text.replace(/\r/g, "").split("\n");
  const out: ReactNode[] = [];
  let list: string[] = [];

  const flush = () => {
    if (!list.length) return;
    out.push(
      <ul key={`l${out.length}`} className="my-1 flex list-none flex-col gap-1 pl-0">
        {list.map((item, i) => (
          <li key={i} className="flex gap-2">
            <span className="mt-[9px] size-1 shrink-0 rounded-full bg-gold" />
            <span>{inline(item)}</span>
          </li>
        ))}
      </ul>,
    );
    list = [];
  };

  for (const raw of lines) {
    const line = raw.trim();
    const bullet = line.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (bullet) {
      list.push(bullet[1]);
      continue;
    }
    flush();
    if (line) out.push(<p key={`p${out.length}`}>{inline(line)}</p>);
  }
  flush();
  return <div className="flex flex-col gap-2">{out}</div>;
}
