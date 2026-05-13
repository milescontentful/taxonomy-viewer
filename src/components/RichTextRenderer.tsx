import { css } from 'emotion';

interface RichTextRendererProps {
  document: unknown;
  accentColor?: string;
  textColor?: string;
  secondaryColor?: string;
}

interface RichTextNode {
  nodeType: string;
  content?: RichTextNode[];
  value?: string;
  marks?: Array<{ type: string }>;
  data?: Record<string, unknown>;
}

interface RenderCtx {
  accentColor: string;
  textColor: string;
  secondaryColor: string;
}

const renderNode = (node: RichTextNode, ctx: RenderCtx, key: string): React.ReactNode => {
  const children = node.content?.map((child, i) => renderNode(child, ctx, `${key}-${i}`));
  const { accentColor, textColor, secondaryColor } = ctx;

  switch (node.nodeType) {
    case 'document':
      return (
        <div
          key={key}
          className={css({
            color: textColor,
            fontSize: 'clamp(11px, 1.3vw, 14px)',
            lineHeight: 1.55,
            '& > * + *': { marginTop: '4px' },
          })}
        >
          {children}
        </div>
      );

    case 'paragraph':
      return (
        <p key={key} className={css({ margin: '0 0 6px 0', color: textColor })}>
          {children}
        </p>
      );

    case 'heading-1':
      return (
        <h1
          key={key}
          className={css({
            fontSize: 'clamp(14px, 1.8vw, 20px)',
            fontWeight: 800,
            margin: '8px 0 4px',
            color: accentColor,
            letterSpacing: '-0.01em',
          })}
        >
          {children}
        </h1>
      );

    case 'heading-2':
      return (
        <h2
          key={key}
          className={css({
            fontSize: 'clamp(12px, 1.5vw, 16px)',
            fontWeight: 700,
            margin: '8px 0 4px',
            color: textColor,
            letterSpacing: '-0.005em',
          })}
        >
          {children}
        </h2>
      );

    case 'heading-3':
      return (
        <h3
          key={key}
          className={css({
            fontSize: 'clamp(11px, 1.3vw, 14px)',
            fontWeight: 600,
            margin: '6px 0 3px',
            color: accentColor,
          })}
        >
          {children}
        </h3>
      );

    case 'unordered-list':
      return (
        <ul
          key={key}
          className={css({
            margin: '4px 0',
            paddingLeft: '18px',
            color: textColor,
            '& li': { marginBottom: '3px' },
            // Custom bullet color matching accent
            '& li::marker': { color: accentColor },
          })}
        >
          {children}
        </ul>
      );

    case 'ordered-list':
      return (
        <ol
          key={key}
          className={css({
            margin: '4px 0',
            paddingLeft: '18px',
            color: textColor,
            '& li': { marginBottom: '3px' },
            '& li::marker': { color: accentColor },
          })}
        >
          {children}
        </ol>
      );

    case 'list-item':
      return (
        <li key={key} className={css({ fontSize: 'clamp(10px, 1.2vw, 13px)', color: textColor })}>
          {children}
        </li>
      );

    case 'blockquote':
      return (
        <blockquote
          key={key}
          className={css({
            borderLeft: `3px solid ${accentColor}`,
            paddingLeft: '12px',
            margin: '6px 0',
            color: secondaryColor,
            fontStyle: 'italic',
            fontSize: 'clamp(10px, 1.2vw, 13px)',
          })}
        >
          {children}
        </blockquote>
      );

    case 'hr':
      return (
        <hr
          key={key}
          className={css({
            border: 'none',
            borderTop: `1px solid ${textColor === '#ffffff' ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.12)'}`,
            margin: '10px 0',
          })}
        />
      );

    case 'text': {
      let content: React.ReactNode = node.value ?? '';
      const marks = node.marks ?? [];
      if (marks.some((m) => m.type === 'bold'))
        content = <strong className={css({ color: textColor })}>{content}</strong>;
      if (marks.some((m) => m.type === 'italic')) content = <em>{content}</em>;
      if (marks.some((m) => m.type === 'underline')) content = <u>{content}</u>;
      if (marks.some((m) => m.type === 'code'))
        content = (
          <code
            className={css({
              backgroundColor: textColor === '#ffffff' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.08)',
              color: textColor,
              padding: '1px 4px',
              borderRadius: '3px',
              fontSize: '0.9em',
              fontFamily: 'monospace',
            })}
          >
            {content}
          </code>
        );
      return <span key={key}>{content}</span>;
    }

    case 'hyperlink':
      return (
        <a
          key={key}
          href={String(node.data?.['uri'] ?? '#')}
          className={css({ color: accentColor, textDecoration: 'underline' })}
          target="_blank"
          rel="noopener noreferrer"
        >
          {children}
        </a>
      );

    default:
      return <span key={key}>{children}</span>;
  }
};

export const RichTextRenderer = ({
  document,
  accentColor = '#0082FB',
  textColor = '#1a1a2e',
  secondaryColor = 'rgba(26,26,46,0.60)',
}: RichTextRendererProps) => {
  if (!document) return null;
  const ctx: RenderCtx = { accentColor, textColor, secondaryColor };
  return <>{renderNode(document as RichTextNode, ctx, 'root')}</>;
};
