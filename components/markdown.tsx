import ReactMarkdown from 'react-markdown';

interface MarkdownProps {
  children: string;
}

/**
 * Render de Markdown ligero para directivas y anuncios.
 * Componente de servidor: react-markdown es isomorfo.
 */
export function Markdown({ children }: MarkdownProps) {
  return (
    <ReactMarkdown
      components={{
        h1: ({ children: c }) => <h1 className="mb-2 mt-4 text-lg font-semibold first:mt-0">{c}</h1>,
        h2: ({ children: c }) => <h2 className="mb-2 mt-4 text-base font-semibold first:mt-0">{c}</h2>,
        h3: ({ children: c }) => <h3 className="mb-1 mt-3 text-sm font-semibold first:mt-0">{c}</h3>,
        p: ({ children: c }) => <p className="mb-2 last:mb-0 leading-relaxed">{c}</p>,
        ul: ({ children: c }) => <ul className="mb-2 list-disc space-y-1 pl-5 last:mb-0">{c}</ul>,
        ol: ({ children: c }) => <ol className="mb-2 list-decimal space-y-1 pl-5 last:mb-0">{c}</ol>,
        li: ({ children: c }) => <li className="leading-relaxed">{c}</li>,
        a: ({ href, children: c }) => (
          <a href={href} target="_blank" rel="noreferrer" className="font-medium text-primary underline">
            {c}
          </a>
        ),
        code: ({ children: c }) => (
          <code className="rounded bg-muted px-1 py-0.5 text-xs">{c}</code>
        ),
        blockquote: ({ children: c }) => (
          <blockquote className="mb-2 border-l-2 border-primary/30 pl-3 italic text-muted-foreground last:mb-0">
            {c}
          </blockquote>
        )
      }}
    >
      {children}
    </ReactMarkdown>
  );
}
