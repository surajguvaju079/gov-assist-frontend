import { Fragment, type ReactNode } from "react";

// A deliberately small renderer: no model-supplied HTML or executable links.
function inline(
  text: string,
  onCitation?: (number: number) => void,
  sourceCount = 0,
) {
  return text
    .split(/(\*\*[^*\n]+\*\*|`[^`\n]+`|\[\d+\])/g)
    .map((part, index) => {
      if (part.startsWith("**") && part.endsWith("**"))
        return (
          <strong key={index}>
            {inline(part.slice(2, -2), onCitation, sourceCount)}
          </strong>
        );
      if (part.startsWith("`") && part.endsWith("`"))
        return <code key={index}>{part.slice(1, -1)}</code>;
      const citation = /^\[(\d+)\]$/.exec(part);
      if (
        citation &&
        onCitation &&
        Number(citation[1]) > 0 &&
        Number(citation[1]) <= sourceCount
      )
        return (
          <button
            className="inline-citation"
            key={index}
            onClick={() => onCitation(Number(citation[1]) - 1)}
            aria-label={`Review source ${citation[1]}`}
            title={`Review source ${citation[1]}`}
          >
            {citation[1]}
          </button>
        );
      return <Fragment key={index}>{part}</Fragment>;
    });
}
export default function AnswerContent({
  text,
  onCitation,
  sourceCount = 0,
}: {
  text: string;
  onCitation?: (number: number) => void;
  sourceCount?: number;
}) {
  const blocks: ReactNode[] = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length;) {
    if (!lines[i].trim()) {
      i++;
      continue;
    }
    const heading = /^#{1,4}\s+(.*)$/.exec(lines[i]);
    if (heading) {
      blocks.push(
        <h3 key={i}>{inline(heading[1], onCitation, sourceCount)}</h3>,
      );
      i++;
      continue;
    }
    const list = /^\s*(?:[-*•]\s+|\d+[.)]\s+)(.*)$/.exec(lines[i]);
    if (list) {
      const start = i;
      const ordered = /^\s*\d+[.)]/.test(lines[i]);
      const items: ReactNode[] = [];
      const pattern = ordered ? /^\s*\d+[.)]\s+(.*)$/ : /^\s*[-*•]\s+(.*)$/;
      while (i < lines.length) {
        const match = pattern.exec(lines[i]);
        if (!match) break;
        items.push(
          <li key={i}>{inline(match[1], onCitation, sourceCount)}</li>,
        );
        i++;
      }
      blocks.push(
        ordered ? <ol key={start}>{items}</ol> : <ul key={start}>{items}</ul>,
      );
      continue;
    }
    const start = i;
    const paragraph: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^\s*(?:#{1,4}\s|[-*•]\s|\d+[.)]\s)/.test(lines[i])
    )
      paragraph.push(lines[i++]);
    blocks.push(
      <p key={start}>
        {inline(paragraph.join("\n"), onCitation, sourceCount)}
      </p>,
    );
  }
  return <div className="answer-content">{blocks}</div>;
}
