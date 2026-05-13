import { css } from 'emotion';
import { Badge, Text, Subheading, DisplayText } from '@contentful/f36-components';
import type { SlideFields, DesignTokens } from '../types';
import { DEFAULT_DESIGN_TOKENS } from '../types';
import { RichTextRenderer } from './RichTextRenderer';

interface SlidePreviewProps {
  slide: SlideFields;
  index?: number;
}

const getSlideStyles = (tokens: DesignTokens) => ({
  wrapper: css({
    backgroundColor: tokens.backgroundColor,
    borderRadius: '8px',
    border: `1px solid ${tokens.accentColor}22`,
    boxShadow: '0 4px 24px rgba(0,0,0,0.10)',
    padding: '0',
    overflow: 'hidden',
    aspectRatio: '16 / 9',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    fontFamily: tokens.fontFamily === 'sans-serif' ? 'system-ui, sans-serif' : 'Georgia, serif',
  }),
  accentBar: css({
    height: '6px',
    backgroundColor: tokens.accentColor,
    flexShrink: 0,
  }),
  content: css({
    flex: 1,
    padding: tokens.layout === 'two-column' ? '28px 32px' : '32px 40px',
    display: 'flex',
    flexDirection: tokens.layout === 'two-column' ? 'row' : 'column',
    gap: '24px',
    overflow: 'hidden',
  }),
  mainCol: css({
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    overflow: 'hidden',
  }),
  mediaCol: css({
    flex: '0 0 40%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: '6px',
    backgroundColor: `${tokens.accentColor}11`,
  }),
  mediaImg: css({
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    borderRadius: '6px',
  }),
  footer: css({
    padding: '8px 32px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: tokens.logoPosition.includes('right') ? 'flex-end' : 'flex-start',
    borderTop: `1px solid ${tokens.accentColor}22`,
    flexShrink: 0,
  }),
  logo: css({
    fontSize: '11px',
    fontWeight: 700,
    color: tokens.accentColor,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
  }),
  slideNumber: css({
    position: 'absolute',
    top: '14px',
    right: '16px',
    fontSize: '11px',
    color: '#999',
  }),
});

const SLIDE_TYPE_BADGE: Record<string, 'primary' | 'secondary' | 'positive' | 'warning' | 'negative'> = {
  'title-slide': 'primary',
  'section-break': 'secondary',
  body: 'secondary',
  statistics: 'positive',
  quote: 'secondary',
  'case-study': 'positive',
  'image-full': 'warning',
};

export const SlidePreview = ({ slide, index }: SlidePreviewProps) => {
  const tokens: DesignTokens = { ...DEFAULT_DESIGN_TOKENS, ...(slide.designTokens ?? {}) };
  const styles = getSlideStyles(tokens);
  const hasMedia = Boolean(slide.mediaUrl);
  const showTwoCol = tokens.layout === 'two-column' && hasMedia;

  if (slide.slideType === 'image-full' && hasMedia) {
    return (
      <div className={css({ position: 'relative', aspectRatio: '16/9', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.10)' })}>
        <img src={slide.mediaUrl} alt={slide.mediaAlt ?? slide.title} className={css({ width: '100%', height: '100%', objectFit: 'cover' })} />
        <div className={css({ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '24px 32px', background: 'linear-gradient(transparent, rgba(0,0,0,0.6))' })}>
          <DisplayText as="h2" fontColor="white" marginBottom="none">{slide.title}</DisplayText>
          {slide.subtitle && <Text fontColor="white">{slide.subtitle}</Text>}
        </div>
      </div>
    );
  }

  if (slide.slideType === 'section-break') {
    return (
      <div className={css({ backgroundColor: tokens.accentColor, borderRadius: '8px', aspectRatio: '16/9', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px', boxShadow: '0 4px 24px rgba(0,0,0,0.10)' })}>
        <DisplayText as="h2" fontColor="white" marginBottom="spacingS" className={css({ textAlign: 'center' })}>{slide.title}</DisplayText>
        {slide.subtitle && <Text fontColor="white" className={css({ textAlign: 'center', opacity: 0.85 })}>{slide.subtitle}</Text>}
      </div>
    );
  }

  if (slide.slideType === 'title-slide') {
    return (
      <div className={css({ backgroundColor: tokens.backgroundColor, borderRadius: '8px', aspectRatio: '16/9', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px', borderTop: `8px solid ${tokens.accentColor}`, boxShadow: '0 4px 24px rgba(0,0,0,0.10)' })}>
        <DisplayText as="h1" marginBottom="spacingS" className={css({ textAlign: 'center' })}>{slide.title}</DisplayText>
        {slide.subtitle && <Subheading className={css({ textAlign: 'center', color: '#666', fontWeight: 400 })}>{slide.subtitle}</Subheading>}
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.accentBar} />
      {index !== undefined && <span className={styles.slideNumber}>{index + 1}</span>}

      <div className={styles.content}>
        <div className={styles.mainCol}>
          <div>
            <Subheading marginBottom="none">{slide.title}</Subheading>
            {slide.subtitle && (
              <Text fontColor="gray500" className={css({ marginTop: '4px', display: 'block' })}>{slide.subtitle}</Text>
            )}
          </div>

          <Badge variant={SLIDE_TYPE_BADGE[slide.slideType] ?? 'secondary'}>
            {slide.slideType.replace(/-/g, ' ')}
          </Badge>

          {slide.body && (
            <div className={css({ flex: 1, overflow: 'hidden', fontSize: '14px', lineHeight: 1.6 })}>
              <RichTextRenderer document={slide.body} accentColor={tokens.accentColor} />
            </div>
          )}
        </div>

        {showTwoCol && slide.mediaUrl && (
          <div className={styles.mediaCol}>
            <img src={slide.mediaUrl} alt={slide.mediaAlt ?? ''} className={styles.mediaImg} />
          </div>
        )}

        {!showTwoCol && hasMedia && slide.mediaUrl && (
          <div className={css({ borderRadius: '6px', overflow: 'hidden', maxHeight: '160px' })}>
            <img src={slide.mediaUrl} alt={slide.mediaAlt ?? ''} className={css({ width: '100%', height: '100%', objectFit: 'cover' })} />
          </div>
        )}
      </div>

      {tokens.logoPosition !== 'none' && (
        <div className={styles.footer}>
          <span className={styles.logo}>Meta</span>
        </div>
      )}
    </div>
  );
};
