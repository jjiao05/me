import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import Markdown, { type Components, type ExtraProps } from "react-markdown";
import remarkGfm from "remark-gfm";

import { Link } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";

type Props = {
  // A note's Markdown, after its header.
  source: string;
};

// A shell language with a line starting with "$ " draws as a terminal: those lines are what was typed, the rest what
// came back. Without one it's a script, and draws as code.
const TERMINAL = new Set(["console", "terminal", "shell", "sh", "bash", "zsh"]);
// A flow block's lines are boxes, joined left to right (top to bottom on a phone). A line starting with → or -> is the
// arrow into the next box, and its words the arrow's label.
const ARROW = /^(?:→|->)\s*/;

const LABEL =
  "mt-6 text-sm font-medium tracking-[.2em] text-[#8DEEE9] first:mt-0";
const LINK =
  "text-[#B2F9EB] underline decoration-[rgba(178,249,235,.5)] underline-offset-4 hover:text-white hover:decoration-current";
// A list's items are grids: the marker in ::before, the item's content in the one div after it (li, below). Numbers
// count 01, 02… in Fraunces italic, whose variable the page sets.
const OL =
  "flex flex-col gap-5 [counter-reset:point] *:grid *:grid-cols-[48px_minmax(0,1fr)] *:items-baseline *:gap-x-1.5 *:[counter-increment:point] *:before:font-[family-name:var(--font-fraunces-italic)] *:before:text-[30px] *:before:leading-none *:before:text-[#8DEEE9] *:before:italic *:before:content-[counter(point,decimal-leading-zero)]";
const UL =
  "flex flex-col gap-3 *:grid *:grid-cols-[24px_minmax(0,1fr)] *:items-start *:before:mt-[.7em] *:before:size-1.5 *:before:rotate-45 *:before:bg-[#8DEEE9]";
const BOX =
  "rounded-[10px] border-[1.5px] border-[#8DEEE9] bg-[rgba(141,238,233,.07)] px-3 py-2 font-medium whitespace-nowrap";

// A fenced block's language, its text, and the words after the language, which caption it.
const fence = (node: ExtraProps["node"]) => {
  const code = node?.children[0];
  if (code?.type !== "element") {
    return;
  }
  const className = code.properties.className;
  return {
    language: Array.isArray(className)
      ? String(className[0]).replace(/^language-/, "")
      : "",
    lines: code.children
      .map((child) => (child.type === "text" ? child.value : ""))
      .join("")
      .replace(/\n$/, "")
      .split("\n"),
    caption: code.data?.meta ?? undefined,
  };
};

const flow = (lines: string[]) => {
  const steps: { arrow: string; box: string }[] = [];
  let arrow = "";
  for (const line of lines.map((l) => l.trim()).filter(Boolean)) {
    if (ARROW.test(line)) {
      arrow = line.replace(ARROW, "");
    } else {
      steps.push({ arrow, box: line });
      arrow = "";
    }
  }
  return (
    <div className="rounded-[14px] border border-[rgba(178,249,235,.26)] bg-[#082231] p-5 text-base leading-normal sm:p-9 sm:text-lg">
      <div className="mx-auto flex w-full max-w-[760px] flex-col items-start sm:flex-row sm:flex-wrap sm:items-end sm:gap-y-2.5">
        {steps.map((step, i) => (
          <span
            className={cn(
              "flex flex-col items-start sm:flex-row sm:items-end",
              i > 0 && "sm:flex-1"
            )}
            key={i}
          >
            {i > 0 && (
              <>
                <span className="flex items-center gap-3 py-1 pl-6 sm:hidden">
                  <svg
                    aria-hidden="true"
                    className="flex-none"
                    height="28"
                    viewBox="0 0 10 28"
                    width="10"
                  >
                    <path
                      d="M5 0v26M1 22l4 4 4-4"
                      fill="none"
                      stroke="#8DEEE9"
                      strokeWidth="1.5"
                    />
                  </svg>
                  <span className="font-mono text-sm text-[#8DEEE9]">
                    {step.arrow}
                  </span>
                </span>
                <span className="hidden min-w-11 flex-1 flex-col items-stretch gap-0.5 px-1 pb-3 sm:flex">
                  <span className="text-center font-mono text-sm whitespace-nowrap text-[#8DEEE9]">
                    {step.arrow}
                  </span>
                  <span className="flex items-center">
                    <span className="flex-1 border-t-[1.5px] border-[#8DEEE9]" />
                    <svg
                      aria-hidden="true"
                      className="-ml-px flex-none"
                      height="10"
                      viewBox="0 0 7 10"
                      width="7"
                    >
                      <path
                        d="M1 1l5 4-5 4"
                        fill="none"
                        stroke="#8DEEE9"
                        strokeWidth="1.5"
                      />
                    </svg>
                  </span>
                </span>
              </>
            )}
            <span className={BOX}>{step.box}</span>
          </span>
        ))}
      </div>
    </div>
  );
};

const code = (lines: string[], language: string) => (
  <div className="overflow-hidden rounded-[10px] border border-[rgba(178,249,235,.26)] bg-[#051823]">
    {language && (
      <div className="border-b border-[rgba(178,249,235,.26)] px-3 py-1.5 font-mono text-xs text-[#9CC9C2]">
        {language}
      </div>
    )}
    <pre className="py-2.5 font-mono text-[13px] leading-[1.7] sm:text-sm">
      <code>
        {lines.map((line, i) => (
          <span className="flex gap-3 pr-3.5 pl-2" key={i}>
            <span
              className="flex-none text-right text-[#9CC9C2] select-none"
              style={{ width: `${String(lines.length).length + 1}ch` }}
            >
              {i + 1}
            </span>
            <span className="min-w-0 whitespace-pre-wrap text-[#E4FFFA] [overflow-wrap:anywhere]">
              {line || " "}
            </span>
          </span>
        ))}
      </code>
    </pre>
  </div>
);

// A note's body. Fenced blocks are its pictures, as the design draws them: a terminal, a file, or a flow of boxes.
export async function NoteMarkdown({ source }: Props) {
  const t = await getTranslations("notes");

  const terminal = (lines: string[]) => (
    <div className="overflow-hidden rounded-[10px] border border-[#1B3A45] bg-[#03121A]">
      <div className="bg-[#0A2230] px-3 py-1.5 text-xs text-[#8FB5AF]">
        {t("terminal")}
      </div>
      <pre className="px-3.5 py-3 font-mono text-[13px] leading-[1.7] whitespace-pre-wrap [overflow-wrap:anywhere] sm:text-sm">
        <code>
          {lines.map((line, i) =>
            line.startsWith("$ ") ? (
              <span className="block text-[#DDF7F3]" key={i}>
                <span className="text-[#8DEEE9] select-none">$ </span>
                {line.slice(2)}
              </span>
            ) : (
              <span className="block text-[#8FB5AF]" key={i}>
                {line || " "}
              </span>
            )
          )}
        </code>
      </pre>
    </div>
  );

  const figure = (node: ExtraProps["node"]) => {
    const block = fence(node);
    if (!block) {
      return null;
    }
    let picture: ReactNode;
    if (block.language === "flow") {
      picture = flow(block.lines);
    } else if (
      TERMINAL.has(block.language) &&
      block.lines.some((line) => line.startsWith("$ "))
    ) {
      picture = terminal(block.lines);
    } else {
      picture = code(block.lines, block.language);
    }
    return (
      <figure className="my-3 flex flex-col gap-2.5">
        {picture}
        {block.caption && (
          <figcaption className="text-sm leading-normal text-[#9CC9C2]">
            {block.caption}
          </figcaption>
        )}
      </figure>
    );
  };

  const components: Components = {
    h1: ({ children }) => <h2 className={LABEL}>{children}</h2>,
    h2: ({ children }) => <h2 className={LABEL}>{children}</h2>,
    h3: ({ children }) => (
      <h3 className="mt-2 text-xl font-semibold text-white">{children}</h3>
    ),
    // A path on this site keeps the visitor's language; //host is another site.
    a: ({ href = "", children }) =>
      href.startsWith("/") && !href.startsWith("//") ? (
        <Link className={LINK} href={href}>
          {children}
        </Link>
      ) : (
        <a
          className={LINK}
          href={href}
          {...(/^https?:/.test(href)
            ? { rel: "noreferrer", target: "_blank" }
            : {})}
        >
          {children}
        </a>
      ),
    // A list that starts past 1, as the rest of one a figure cut in two does, counts on from there.
    ol: ({ children, start }) => (
      <ol
        className={OL}
        style={
          start === undefined
            ? undefined
            : { counterReset: `point ${start - 1}` }
        }
      >
        {children}
      </ol>
    ),
    ul: ({ children }) => <ul className={UL}>{children}</ul>,
    // A plain block, not flex: a tight list's item is a line of text, words and code side by side. Only a loose list's
    // paragraphs take the space between them.
    li: ({ children }) => (
      <li>
        <div className="min-w-0 space-y-3">{children}</div>
      </li>
    ),
    // Only code in a line reaches here: a fenced block is a figure (pre).
    code: ({ children }) => (
      <code className="rounded-md bg-[rgba(141,238,233,.12)] px-1.5 py-0.5 font-mono text-[.88em] text-[#E4FFFA]">
        {children}
      </code>
    ),
    pre: ({ node }) => figure(node),
    blockquote: ({ children }) => (
      <blockquote className="flex flex-col gap-3 rounded-[18px] border border-[rgba(141,238,233,.3)] bg-[rgba(141,238,233,.07)] px-7 py-6">
        {children}
      </blockquote>
    ),
    hr: () => <hr className="border-[rgba(178,249,235,.2)]" />,
    strong: ({ children }) => (
      <strong className="font-semibold text-white">{children}</strong>
    ),
    table: ({ children }) => (
      <div className="my-3 overflow-x-auto rounded-[10px] border border-[rgba(178,249,235,.26)]">
        <table className="w-full border-collapse text-[15px] leading-normal">
          {children}
        </table>
      </div>
    ),
    th: ({ children, style }) => (
      <th
        className="bg-[rgba(141,238,233,.16)] px-3 py-2 text-left font-semibold"
        style={style}
      >
        {children}
      </th>
    ),
    td: ({ children, style }) => (
      <td
        className="border-t border-[rgba(178,249,235,.26)] px-3 py-2 align-top"
        style={style}
      >
        {children}
      </td>
    ),
  };

  return (
    <Markdown components={components} remarkPlugins={[remarkGfm]}>
      {source}
    </Markdown>
  );
}
