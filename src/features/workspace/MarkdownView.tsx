import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

interface Props {
  children: string;
  compact?: boolean;
}

/**
 * Normalisation LaTeX minimale et SÛRE (aucune fusion de segments) :
 * - \( \) -> $ ... $ et \[ \] -> $$ ... $$
 * - dans les lignes de tableau, les | à l'intérieur des maths -> \vert
 * On ne touche à rien d'autre : remark-math gère le reste.
 */
const fixMathSegment = (s: string) => {
  let out = s;
  out = out.replace(/\\\[([\s\S]*?)\\\]/g, (_m, x) => `\n\n$$${String(x).trim()}$$\n\n`);
  out = out.replace(/\\\(([\s\S]*?)\\\)/g, (_m, x) => `$${String(x).trim()}$`);
  return out;
};

/** Remplace les | par \vert à l'intérieur des maths des lignes de tableau. */
const fixTablePipes = (line: string) => {
  if (!/^\s*\|/.test(line)) return line;
  return line.replace(/\$([^$\n]+)\$/g, (_m, body) => `$${String(body).replace(/\|/g, "\\vert ")}$`);
};

const normalizeMath = (src: string) => {
  const text = src ?? "";
  // Ne pas toucher aux blocs de code (``` ... ``` et `inline`)
  const parts = text.split(/(```[\s\S]*?```|`[^`\n]*`)/g);
  return parts
    .map((p, i) => (i % 2 === 1 ? p : fixMathSegment(p)))
    .join("")
    .split("\n")
    .map(fixTablePipes)
    .join("\n");
};



/** Documentation-grade markdown rendering (Perplexity style). */
const MarkdownView = ({ children, compact }: Props) => (
  <div
    className={[
      "max-w-none text-sm leading-relaxed text-foreground",
      "[&_h1]:font-display [&_h1]:text-lg [&_h1]:font-bold [&_h1]:mt-4 [&_h1]:mb-2",
      "[&_h2]:font-display [&_h2]:text-base [&_h2]:font-bold [&_h2]:mt-5 [&_h2]:mb-2 [&_h2]:pb-1 [&_h2]:border-b [&_h2]:border-border/60",
      "[&_h3]:font-display [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:mt-4 [&_h3]:mb-1.5 [&_h3]:text-primary",
      "[&_p]:my-2",
      "[&_ul]:my-2 [&_ul]:space-y-1 [&_ul]:pl-5 [&_ul]:list-disc",
      "[&_ol]:my-2 [&_ol]:space-y-1 [&_ol]:pl-5 [&_ol]:list-decimal",
      "[&_li]:marker:text-primary/70",
      "[&_strong]:font-semibold [&_strong]:text-foreground",
      "[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2",
      "[&_blockquote]:border-l-2 [&_blockquote]:border-accent [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-muted-foreground",
      "[&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[12px]",
      "[&_pre]:my-3 [&_pre]:rounded-lg [&_pre]:border [&_pre]:bg-muted/60 [&_pre]:p-3 [&_pre]:overflow-x-auto",
      "[&_pre_code]:bg-transparent [&_pre_code]:p-0",
      "[&_table]:my-3 [&_table]:w-full [&_table]:text-xs [&_table]:border [&_table]:rounded-lg [&_table]:overflow-hidden",
      "[&_th]:bg-muted [&_th]:text-left [&_th]:font-semibold [&_th]:p-2 [&_th]:border-b",
      "[&_td]:p-2 [&_td]:border-b [&_td]:border-border/60 [&_td]:align-top",
      "[&_hr]:my-4 [&_hr]:border-border",
      "[&_.katex]:text-[1.05em] [&_.katex-display]:my-3 [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden [&_.katex-display]:py-1",
      "[&_.katex_.mord]:text-foreground",
      compact ? "text-[13px]" : "",
    ].join(" ")}
  >
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[[rehypeKatex, { strict: false, throwOnError: false, trust: true }]]}
    >
      {normalizeMath(children)}
    </ReactMarkdown>
  </div>
);

export default MarkdownView;
