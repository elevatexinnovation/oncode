import { memo } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

function unwrapCodeBlocks(markdown) {
  return String(markdown || "")
    .replace(/```[\w-]*\n?([\s\S]*?)```/g, (_, body) => body)
    .replace(/`([^`\n]+)`/g, (_, t) => t)
}

function MarkdownInner({ children }) {
  const text = unwrapCodeBlocks(children)
  return (
    <div className="prose prose-stone max-w-none prose-sm leading-relaxed [overflow-wrap:anywhere]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ node: _node, ...props }) => (
            <a
              {...props}
              target="_blank"
              rel="noreferrer"
              className="font-medium underline underline-offset-2 transition-colors"
              style={{ color: "var(--accent)", textDecorationColor: "rgba(34,197,94,0.4)" }}
            />
          ),
          code: ({ node: _node, inline, className: _className, children }) => {
            if (inline) {
              return (
                <code
                  className="rounded px-1.5 py-0.5 font-mono text-[0.85em]"
                  style={{ background: "var(--bg-elevated)", color: "var(--accent)", border: "1px solid var(--border-subtle)" }}
                >
                  {children}
                </code>
              )
            }
            return <span className="whitespace-pre-wrap">{children}</span>
          },
          pre: ({ children }) => <>{children}</>,
          table: ({ children }) => (
            <div className="my-3 overflow-x-auto rounded-lg" style={{ border: "1px solid var(--border-default)" }}>
              <table className="w-full text-sm border-collapse">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th
              className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider"
              style={{ background: "var(--bg-tertiary)", color: "var(--text-secondary)", borderBottom: "1px solid var(--border-default)" }}
            >
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td
              className="px-3 py-2 text-sm"
              style={{ color: "var(--text-secondary)", borderBottom: "1px solid var(--border-subtle)" }}
            >
              {children}
            </td>
          ),
          blockquote: ({ children }) => (
            <blockquote
              className="my-3 pl-4"
              style={{ borderLeft: "3px solid var(--accent)", color: "var(--text-secondary)" }}
            >
              {children}
            </blockquote>
          ),
          h1: ({ children }) => <h1 className="text-xl font-bold mt-5 mb-2" style={{ color: "var(--text-primary)" }}>{children}</h1>,
          h2: ({ children }) => <h2 className="text-lg font-bold mt-5 mb-2" style={{ color: "var(--text-primary)" }}>{children}</h2>,
          h3: ({ children }) => <h3 className="text-base font-semibold mt-4 mb-1.5" style={{ color: "var(--text-primary)" }}>{children}</h3>,
          ul: ({ children }) => <ul className="list-disc pl-5 my-2 space-y-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5 my-2 space-y-1">{children}</ol>,
          li: ({ children }) => <li style={{ color: "var(--text-secondary)" }}>{children}</li>,
          p: ({ children }) => <p className="my-2" style={{ color: "var(--text-secondary)" }}>{children}</p>,
          hr: () => <hr className="my-4" style={{ borderColor: "var(--border-subtle)" }} />,
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  )
}

export const Markdown = memo(MarkdownInner)
