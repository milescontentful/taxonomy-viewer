import { css } from 'emotion';
import { ContentfulLivePreview } from '@contentful/live-preview';
import type { SlideFields, DesignTokens } from '../types';
import { DEFAULT_DESIGN_TOKENS } from '../types';
import { RichTextRenderer } from './RichTextRenderer';

interface SlidePreviewProps {
  slide: SlideFields;
  index?: number;
  locale?: string;
}

// Compute whether a hex background is dark so we can choose the right text color
function getTextColor(hex: string): string {
  const clean = (hex ?? '#ffffff').replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55 ? '#1a1a2e' : '#ffffff';
}

// Slightly dim or lighten the base text color for subtitles/secondary text
function secondaryTextColor(textColor: string): string {
  return textColor === '#ffffff' ? 'rgba(255,255,255,0.72)' : 'rgba(26,26,46,0.60)';
}

export const SlidePreview = ({ slide, index, locale = 'en-US' }: SlidePreviewProps) => {
  const tokens: DesignTokens = { ...DEFAULT_DESIGN_TOKENS, ...(slide.designTokens ?? {}) };
  const textColor = getTextColor(tokens.backgroundColor);
  const secondaryColor = secondaryTextColor(textColor);
  const { entryId } = slide;

  // Inspector mode helpers — clicking annotated elements jumps to the field in the editor
  const inspectTitle = entryId
    ? ContentfulLivePreview.getProps({ entryId, fieldId: 'title', locale })
    : {};
  const inspectSubtitle = entryId
    ? ContentfulLivePreview.getProps({ entryId, fieldId: 'subtitle', locale })
    : {};
  const inspectBody = entryId
    ? ContentfulLivePreview.getProps({ entryId, fieldId: 'body', locale })
    : {};
  const inspectMedia = entryId
    ? ContentfulLivePreview.getProps({ entryId, fieldId: 'media', locale })
    : {};

  // ── image-full ─────────────────────────────────────────────────────────────
  if (slide.slideType === 'image-full' && slide.mediaUrl) {
    return (
      <div
        className={css({
          position: 'relative',
          aspectRatio: '16/9',
          borderRadius: '10px',
          overflow: 'hidden',
          boxShadow: '0 8px 32px rgba(0,0,0,0.20)',
        })}
      >
        <img
          {...inspectMedia}
          src={slide.mediaUrl}
          alt={slide.mediaAlt ?? slide.title}
          className={css({ width: '100%', height: '100%', objectFit: 'cover' })}
        />
        <div
          className={css({
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            padding: '32px 40px',
            background: 'linear-gradient(transparent, rgba(0,0,0,0.75))',
          })}
        >
          <h1
            {...inspectTitle}
            className={css({
              margin: 0,
              fontSize: 'clamp(20px, 3vw, 36px)',
              fontWeight: 800,
              color: '#ffffff',
              lineHeight: 1.2,
            })}
          >
            {slide.title}
          </h1>
          {slide.subtitle && (
            <p
              {...inspectSubtitle}
              className={css({ margin: '6px 0 0', fontSize: 'clamp(13px, 1.6vw, 18px)', color: 'rgba(255,255,255,0.85)' })}
            >
              {slide.subtitle}
            </p>
          )}
        </div>
      </div>
    );
  }

  // ── section-break ──────────────────────────────────────────────────────────
  if (slide.slideType === 'section-break') {
    const sectionTextColor = getTextColor(tokens.accentColor);
    return (
      <div
        className={css({
          backgroundColor: tokens.accentColor,
          borderRadius: '10px',
          aspectRatio: '16/9',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '48px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
          position: 'relative',
          overflow: 'hidden',
        })}
      >
        {/* Decorative rings */}
        <div className={css({ position: 'absolute', width: '300px', height: '300px', borderRadius: '50%', border: `1px solid ${sectionTextColor}20`, top: '-80px', right: '-80px' })} />
        <div className={css({ position: 'absolute', width: '200px', height: '200px', borderRadius: '50%', border: `1px solid ${sectionTextColor}15`, bottom: '-40px', left: '-40px' })} />

        <h2
          {...inspectTitle}
          className={css({
            margin: '0 0 12px',
            fontSize: 'clamp(22px, 3.5vw, 42px)',
            fontWeight: 800,
            color: sectionTextColor,
            textAlign: 'center',
            letterSpacing: '-0.01em',
            position: 'relative',
          })}
        >
          {slide.title}
        </h2>
        {slide.subtitle && (
          <p
            {...inspectSubtitle}
            className={css({
              margin: 0,
              fontSize: 'clamp(13px, 1.8vw, 20px)',
              color: sectionTextColor === '#ffffff' ? 'rgba(255,255,255,0.80)' : 'rgba(26,26,46,0.65)',
              textAlign: 'center',
              position: 'relative',
            })}
          >
            {slide.subtitle}
          </p>
        )}
      </div>
    );
  }

  // ── title-slide ────────────────────────────────────────────────────────────
  if (slide.slideType === 'title-slide') {
    return (
      <div
        className={css({
          backgroundColor: tokens.backgroundColor,
          borderRadius: '10px',
          aspectRatio: '16/9',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '48px 64px',
          borderTop: `8px solid ${tokens.accentColor}`,
          boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
          position: 'relative',
          overflow: 'hidden',
        })}
      >
        {/* Subtle background accent glow */}
        <div className={css({ position: 'absolute', width: '500px', height: '500px', borderRadius: '50%', background: `radial-gradient(circle, ${tokens.accentColor}18 0%, transparent 70%)`, top: '50%', left: '50%', transform: 'translate(-50%, -50%)', pointerEvents: 'none' })} />

        <h1
          {...inspectTitle}
          className={css({
            margin: '0 0 16px',
            fontSize: 'clamp(24px, 4vw, 48px)',
            fontWeight: 800,
            color: textColor,
            textAlign: 'center',
            letterSpacing: '-0.02em',
            lineHeight: 1.15,
            position: 'relative',
          })}
        >
          {slide.title}
        </h1>
        {slide.subtitle && (
          <p
            {...inspectSubtitle}
            className={css({
              margin: 0,
              fontSize: 'clamp(14px, 2vw, 22px)',
              color: secondaryColor,
              textAlign: 'center',
              fontWeight: 400,
              position: 'relative',
            })}
          >
            {slide.subtitle}
          </p>
        )}

        {/* Footer accent */}
        <div className={css({ position: 'absolute', bottom: '20px', right: '28px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: tokens.accentColor })}>
          META
        </div>
      </div>
    );
  }

  // ── quote ──────────────────────────────────────────────────────────────────
  if (slide.slideType === 'quote') {
    return (
      <div
        className={css({
          backgroundColor: tokens.backgroundColor,
          borderRadius: '10px',
          aspectRatio: '16/9',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '48px 80px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
          position: 'relative',
        })}
      >
        <div className={css({ fontSize: '80px', color: tokens.accentColor, lineHeight: 0.8, marginBottom: '16px', fontFamily: 'Georgia, serif' })}>
          "
        </div>
        <blockquote
          {...inspectBody}
          className={css({
            margin: 0,
            fontSize: 'clamp(16px, 2.2vw, 26px)',
            fontStyle: 'italic',
            color: textColor,
            textAlign: 'center',
            lineHeight: 1.5,
            fontFamily: 'Georgia, serif',
          })}
        >
          {slide.title}
        </blockquote>
        {slide.subtitle && (
          <p className={css({ marginTop: '20px', fontSize: 'clamp(12px, 1.4vw, 16px)', color: tokens.accentColor, fontWeight: 600, letterSpacing: '0.05em' })}>
            — {slide.subtitle}
          </p>
        )}
      </div>
    );
  }

  // ── statistics ─────────────────────────────────────────────────────────────
  if (slide.slideType === 'statistics') {
    return (
      <div
        className={css({
          backgroundColor: tokens.backgroundColor,
          borderRadius: '10px',
          aspectRatio: '16/9',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
          overflow: 'hidden',
          position: 'relative',
          fontFamily: tokens.fontFamily === 'serif' ? 'Georgia, serif' : 'Inter, system-ui, sans-serif',
        })}
      >
        {/* Top accent bar */}
        <div className={css({ height: '5px', backgroundColor: tokens.accentColor, flexShrink: 0 })} />

        {index !== undefined && (
          <span className={css({ position: 'absolute', top: '14px', right: '16px', fontSize: '10px', color: secondaryColor, fontWeight: 500 })}>
            {index + 1}
          </span>
        )}

        {/* STATISTICS label badge */}
        <div className={css({ position: 'absolute', top: '16px', left: '20px', backgroundColor: tokens.accentColor, color: '#fff', fontSize: '9px', fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', padding: '3px 8px', borderRadius: '3px' })}>
          Statistics
        </div>

        {/* Two-panel layout: stat hero left, body right */}
        <div className={css({ flex: 1, display: 'flex', flexDirection: 'row', overflow: 'hidden' })}>
          {/* Left: large stat */}
          <div
            className={css({
              flex: '0 0 40%',
              background: `linear-gradient(135deg, ${tokens.accentColor}22 0%, ${tokens.accentColor}08 100%)`,
              borderRight: `3px solid ${tokens.accentColor}40`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px 20px',
            })}
          >
            <h2
              {...inspectTitle}
              className={css({
                margin: 0,
                fontSize: 'clamp(32px, 6vw, 72px)',
                fontWeight: 900,
                color: tokens.accentColor,
                lineHeight: 1,
                letterSpacing: '-0.03em',
                textAlign: 'center',
              })}
            >
              {slide.title}
            </h2>
            {slide.subtitle && (
              <p
                {...inspectSubtitle}
                className={css({
                  margin: '10px 0 0',
                  fontSize: 'clamp(10px, 1.4vw, 15px)',
                  color: textColor,
                  fontWeight: 600,
                  textAlign: 'center',
                  opacity: 0.85,
                })}
              >
                {slide.subtitle}
              </p>
            )}
          </div>

          {/* Right: body copy */}
          <div
            className={css({
              flex: 1,
              padding: '28px 28px 16px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              overflow: 'hidden',
            })}
          >
            {slide.body && (
              <div {...inspectBody} className={css({ overflow: 'hidden' })}>
                <RichTextRenderer
                  document={slide.body}
                  accentColor={tokens.accentColor}
                  textColor={textColor}
                  secondaryColor={secondaryColor}
                />
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div
          className={css({
            padding: '6px 28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: tokens.logoPosition?.includes('right') ? 'flex-end' : 'flex-start',
            borderTop: `1px solid ${textColor === '#ffffff' ? 'rgba(255,255,255,0.12)' : 'rgba(26,26,46,0.10)'}`,
            flexShrink: 0,
          })}
        >
          <span className={css({ fontSize: '10px', fontWeight: 700, color: tokens.accentColor, letterSpacing: '0.12em', textTransform: 'uppercase' })}>
            META
          </span>
        </div>
      </div>
    );
  }

  // ── case-study ─────────────────────────────────────────────────────────────
  if (slide.slideType === 'case-study') {
    return (
      <div
        className={css({
          backgroundColor: tokens.backgroundColor,
          borderRadius: '10px',
          aspectRatio: '16/9',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
          overflow: 'hidden',
          position: 'relative',
          fontFamily: tokens.fontFamily === 'serif' ? 'Georgia, serif' : 'Inter, system-ui, sans-serif',
          borderLeft: `6px solid ${tokens.accentColor}`,
        })}
      >
        {/* Top accent bar */}
        <div className={css({ height: '5px', backgroundColor: tokens.accentColor, flexShrink: 0 })} />

        {index !== undefined && (
          <span className={css({ position: 'absolute', top: '14px', right: '16px', fontSize: '10px', color: secondaryColor, fontWeight: 500 })}>
            {index + 1}
          </span>
        )}

        <div
          className={css({
            flex: 1,
            padding: '20px 32px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            overflow: 'hidden',
          })}
        >
          {/* CASE STUDY pill label */}
          <div className={css({ display: 'inline-flex', alignItems: 'center', gap: '6px', width: 'fit-content' })}>
            <div className={css({ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: tokens.accentColor })} />
            <span className={css({ fontSize: '10px', fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: tokens.accentColor })}>
              Case Study
            </span>
          </div>

          {/* Title with left rule */}
          <div className={css({ display: 'flex', gap: '0', flexDirection: 'column' })}>
            <h2
              {...inspectTitle}
              className={css({
                margin: 0,
                fontSize: 'clamp(16px, 2.4vw, 28px)',
                fontWeight: 700,
                color: textColor,
                lineHeight: 1.25,
                letterSpacing: '-0.01em',
              })}
            >
              {slide.title}
            </h2>
            {slide.subtitle && (
              <p
                {...inspectSubtitle}
                className={css({
                  margin: '6px 0 0',
                  fontSize: 'clamp(11px, 1.3vw, 15px)',
                  color: secondaryColor,
                  fontWeight: 400,
                  fontStyle: 'italic',
                })}
              >
                {slide.subtitle}
              </p>
            )}
          </div>

          {/* Accent divider */}
          <div className={css({ height: '2px', width: '60px', backgroundColor: tokens.accentColor })} />

          {/* Body */}
          {slide.body && (
            <div {...inspectBody} className={css({ flex: 1, overflow: 'hidden', minHeight: 0 })}>
              <RichTextRenderer
                document={slide.body}
                accentColor={tokens.accentColor}
                textColor={textColor}
                secondaryColor={secondaryColor}
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className={css({
            padding: '6px 28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: tokens.logoPosition?.includes('right') ? 'flex-end' : 'flex-start',
            borderTop: `1px solid ${textColor === '#ffffff' ? 'rgba(255,255,255,0.12)' : 'rgba(26,26,46,0.10)'}`,
            flexShrink: 0,
          })}
        >
          <span className={css({ fontSize: '10px', fontWeight: 700, color: tokens.accentColor, letterSpacing: '0.12em', textTransform: 'uppercase' })}>
            META
          </span>
        </div>
      </div>
    );
  }

  // ── body (default) ─────────────────────────────────────────────────────────
  const hasTwoCol = tokens.layout === 'two-column' && slide.mediaUrl;

  return (
    <div
      className={css({
        backgroundColor: tokens.backgroundColor,
        borderRadius: '10px',
        aspectRatio: '16/9',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
        overflow: 'hidden',
        position: 'relative',
        fontFamily: tokens.fontFamily === 'serif' ? 'Georgia, serif' : 'Inter, system-ui, sans-serif',
      })}
    >
      {/* Top accent bar */}
      <div className={css({ height: '5px', backgroundColor: tokens.accentColor, flexShrink: 0 })} />

      {/* Slide number */}
      {index !== undefined && (
        <span className={css({ position: 'absolute', top: '14px', right: '16px', fontSize: '10px', color: secondaryColor, fontWeight: 500 })}>
          {index + 1}
        </span>
      )}

      {/* Main content area */}
      <div
        className={css({
          flex: 1,
          padding: hasTwoCol ? '20px 28px' : '22px 36px',
          display: 'flex',
          flexDirection: hasTwoCol ? 'row' : 'column',
          gap: '20px',
          overflow: 'hidden',
        })}
      >
        {/* Left/main column */}
        <div
          className={css({
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            overflow: 'hidden',
            minWidth: 0,
          })}
        >
          {/* Title */}
          <h2
            {...inspectTitle}
            className={css({
              margin: 0,
              fontSize: 'clamp(15px, 2vw, 22px)',
              fontWeight: 700,
              color: textColor,
              lineHeight: 1.25,
              letterSpacing: '-0.01em',
            })}
          >
            {slide.title}
          </h2>

          {/* Subtitle */}
          {slide.subtitle && (
            <p
              {...inspectSubtitle}
              className={css({
                margin: 0,
                fontSize: 'clamp(11px, 1.3vw, 14px)',
                color: secondaryColor,
                fontWeight: 400,
              })}
            >
              {slide.subtitle}
            </p>
          )}

          {/* Body rich text */}
          {slide.body && (
            <div
              {...inspectBody}
              className={css({ flex: 1, overflow: 'hidden', minHeight: 0 })}
            >
              <RichTextRenderer
                document={slide.body}
                accentColor={tokens.accentColor}
                textColor={textColor}
                secondaryColor={secondaryColor}
              />
            </div>
          )}
        </div>

        {/* Media column (two-col layout) */}
        {hasTwoCol && slide.mediaUrl && (
          <div
            className={css({
              flex: '0 0 38%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              borderRadius: '6px',
            })}
          >
            <img
              {...inspectMedia}
              src={slide.mediaUrl}
              alt={slide.mediaAlt ?? ''}
              className={css({ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '6px' })}
            />
          </div>
        )}

        {/* Inline media (one-col layout) */}
        {!hasTwoCol && slide.mediaUrl && (
          <div className={css({ flexShrink: 0, maxHeight: '100px', overflow: 'hidden', borderRadius: '6px' })}>
            <img
              {...inspectMedia}
              src={slide.mediaUrl}
              alt={slide.mediaAlt ?? ''}
              className={css({ width: '100%', height: '100%', objectFit: 'cover' })}
            />
          </div>
        )}
      </div>

      {/* Footer */}
      <div
        className={css({
          padding: '6px 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: tokens.logoPosition?.includes('right') ? 'flex-end' : 'flex-start',
          borderTop: `1px solid ${textColor === '#ffffff' ? 'rgba(255,255,255,0.12)' : 'rgba(26,26,46,0.10)'}`,
          flexShrink: 0,
        })}
      >
        <span
          className={css({
            fontSize: '10px',
            fontWeight: 700,
            color: tokens.accentColor,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
          })}
        >
          META
        </span>
      </div>
    </div>
  );
};
