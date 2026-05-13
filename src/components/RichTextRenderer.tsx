import { css } from 'emotion';
import { Text } from '@contentful/f36-components';

interface RichTextRendererProps {
  document: unknown;
  accentColor?: string;
}

interface RichTextNode {
  nodeType: string;
  content?: RichTextNode[];
  value?: string;
  marks?: Array<{ type: string }>;
  data?: Record<string, unknown>;
}

const renderNode = (node: RichTextNode, accentColor: string, key: string): React.ReactNode => {
  const children = node.content?.map((child, i) => renderNode(child, accentColor, `${key}-${i}`));

  switch (node.nodeType) {
    case 'document':
      return <div key={key}>{children}</div>;

    case 'paragraph':
      return (
        <p key={key} className={css({ margin: '0 0 8px 0', fontSize: '14px', lineHeight: 1.6 })}>
          {children}
        </p>
      );

    case 'heading-1':
      return <h1 key={key} className={css({ fontSize: '20px', fontWeight: 700, margin: '0 0 8px 0', color: accentColor })}>{children}</h1>;

    case 'heading-2':
      return <h2 key={key} className={css({ fontSize: '17px', fontWeight: 700, margin: '0 0 6px 0' })}>{children}</h2>;

    case 'heading-3':
      return <h3 key={key} className={css({ fontSize: '15px', fontWeight: 600, margin: '0 0 6px 0' })}>{children}</h3>;

    case 'unordered-list':
      return <ul key={key} className={css({ margin: '0 0 8px 0', paddingLeft: '20px' })}>{children}</ul>;

    case 'ordered-list':
      return <ol key={key} className={css({ margin: '0 0 8px 0', paddingLeft: '20px' })}>{children}</ol>;

    case 'list-item':
      return <li key={key} className={css({ marginBottom: '4px', fontSize: '14px' })}>{children}</li>;

    case 'blockquote':
      return (
        <blockquote key={key} className={css({ borderLeft: `3px solid ${accentColor}`, paddingLeft: '12px', margin: '0 0 8px 0', color: '#555', fontStyle: 'italic' })}>
          {children}
        </blockquote>
      );

    case 'hr':
      return <hr key={key} className={css({ border: 'none', borderTop: `1px solid ${accentColor}33`, margin: '12px 0' })} />;

    case 'text': {
      let content: React.ReactNode = node.value ?? '';
      const marks = node.marks ?? [];
      if (marks.some((m) => m.type === 'bold')) content = <strong>{content}</strong>;
      if (marks.some((m) => m.type === 'italic')) content = <em>{content}</em>;
      if (marks.some((m) => m.type === 'underline')) content = <u>{content}</u>;
      if (marks.some((m) => m.type === 'code'))
        content = <code className={css({ backgroundColor: '#f4f4f4', padding: '1px 4px', borderRadius: '3px', fontSize: '12px' })}>{content}</code>;
      return <span key={key}>{content}</span>;
    }

    case 'hyperlink':
      return (
        <a key={key} href={String(node.data?.['uri'] ?? '#')} className={css({ color: accentColor })} target="_blank" rel="noopener noreferrer">
          {children}
        </a>
      );

    default:
      return <span key={key}>{children}</span>;
  }
};

export const RichTextRenderer = ({ document, accentColor = '#0082FB' }: RichTextRendererProps) => {
  if (!document) return <Text fontColor="gray400">No content</Text>;
  return <>{renderNode(document as RichTextNode, accentColor, 'root')}</>;
};
