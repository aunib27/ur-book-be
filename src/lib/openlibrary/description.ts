// Open Library descriptions are free text that often contains a little
// Markdown: reference links ("[text][1]" plus a "[1]: https://..." line),
// "---" separators, "**bold**". We show them as plain text, so this tidies
// them up for DISPLAY. The stored text is never changed.
//
// Safe by design: the output is plain text that React prints as text (never
// as HTML), no links are created, and every pattern is bounded so a hostile
// string cannot make it slow.

const MAX_LABEL = 300; // longest link text / reference label we look at
// The "(url)" part of an inline link. One level of inner parentheses is allowed,
// e.g. "(javascript:alert(1))" or a Wikipedia address ending in "_(novel)".
const LINK_TARGET = "\\((?:[^()\\n]|\\([^()\\n]{0,500}\\)){0,2000}\\)";

/** "[1]: https://example.com/x" -> { "1": "example.com" } and the text without those lines. */
function takeReferenceLines(lines: string[]): { rest: string[]; hosts: Map<string, string> } {
  const hosts = new Map<string, string>();
  const rest: string[] = [];
  for (const line of lines) {
    const m = /^\s{0,10}\[([^\]\n]{1,100})\]:\s*(\S{1,2000})(?:\s.{0,300})?$/.exec(line);
    if (!m) {
      rest.push(line);
      continue;
    }
    hosts.set(m[1].toLowerCase(), hostOf(m[2]));
  }
  return { rest, hosts };
}

function hostOf(url: string): string {
  const m = /^(?:https?:\/\/)?(?:www\.)?([^/?#\s]{1,253})/i.exec(url);
  return m ? m[1] : "";
}

const isSeparator = (line: string) => /^\s{0,10}([-*_=])(\s{0,3}\1){2,}\s*$/.test(line);

// "([Source][1])", "[Source][1]" or "(Source)" on a line of its own.
const ATTRIBUTION = /^\(?\s{0,10}\[(source|via|from|wikipedia)\](?:\[([^\]\n]{0,100})\]|\([^()\n]{0,2000}\))?\s{0,10}\)?$/i;

export function cleanDescription(input: string | null | undefined): string {
  if (!input) return "";
  const text = input.replace(/\r\n?/g, "\n").slice(0, 20000);
  const { rest, hosts } = takeReferenceLines(text.split("\n"));

  const out: string[] = [];
  for (const line of rest) {
    if (isSeparator(line)) {
      out.push(""); // a separator is just a paragraph break
      continue;
    }
    const attribution = ATTRIBUTION.exec(line.trim());
    if (attribution) {
      const host = hosts.get((attribution[2] || attribution[1]).toLowerCase());
      if (host) out.push(`Source: ${host}`);
      continue;
    }
    out.push(inlineToText(line));
  }

  return out
    .map((line) => line.trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** One line: links and light formatting become plain text. */
function inlineToText(line: string): string {
  return line
    .replace(new RegExp(`!\\[([^\\]\\n]{0,${MAX_LABEL}})\\]${LINK_TARGET}`, "g"), "$1") // image -> alt
    .replace(new RegExp(`\\[([^\\]\\n]{1,${MAX_LABEL}})\\]${LINK_TARGET}`, "g"), "$1") // [text](url) -> text
    .replace(new RegExp(`\\[([^\\]\\n]{1,${MAX_LABEL}})\\]\\[[^\\]\\n]{0,100}\\]`, "g"), "$1") // [text][n] -> text
    .replace(/<br\s{0,5}\/?>/gi, "\n")
    .replace(/<\/?(?:p|i|b|em|strong|u|span|div|a)(?:\s[^<>\n]{0,300})?>/gi, "")
    .replace(/(\*\*|__)(?=\S)([^\n]{1,2000}?)(?<=\S)\1/g, "$2") // **bold** -> bold
    .replace(/(^|[^\w*])\*(?=\S)([^*\n]{1,1000}?)(?<=\S)\*(?!\w)/g, "$1$2"); // *italic* -> italic
}
