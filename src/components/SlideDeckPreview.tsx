/**
 * SlideDeckPreview — vertical scroll layout.
 * All slides are stacked top-to-bottom, each labeled with its number and title.
 * The container scrolls naturally; no horizontal carousel or pagination needed.
 */
import { css } from 'emotion';
import { Text, Badge } from '@contentful/f36-components';
import type { SlideDeckFields } from '../types';
import { SlidePreview } from './SlidePreview';

interface SlideDeckPreviewProps {
  deck: SlideDeckFields;
  locale?: string;
}

export const SlideDeckPreview = ({ deck, locale = 'en-US' }: SlideDeckPreviewProps) => {
  const total = deck.slides.length;

  if (total === 0) {
    return (
      <div
        className={css({
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '200px',
          border: '2px dashed #d0d0d0',
          borderRadius: '10px',
          color: '#aaa',
          fontSize: '14px',
        })}
      >
        No slides in this deck yet. Add slides using the entry editor.
      </div>
    );
  }

  return (
    <div className={css({ display: 'flex', flexDirection: 'column', gap: '0' })}>
      {/* Deck header */}
      <div className={css({ marginBottom: '24px' })}>
        <div className={css({ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' })}>
          <h2
            className={css({
              margin: 0,
              fontSize: 'clamp(16px, 2vw, 22px)',
              fontWeight: 700,
              color: '#1a1a2e',
              lineHeight: 1.3,
            })}
          >
            {deck.title}
          </h2>
          <Badge variant="secondary" className={css({ flexShrink: 0 })}>
            {total} slide{total !== 1 ? 's' : ''}
          </Badge>
        </div>
        {deck.description && (
          <Text fontColor="gray600" className={css({ fontSize: '14px', lineHeight: 1.5 })}>
            {deck.description}
          </Text>
        )}
      </div>

      {/* Vertical slide stack */}
      <div className={css({ display: 'flex', flexDirection: 'column', gap: '32px' })}>
        {deck.slides.map((slide, i) => (
          <div key={i}>
            {/* Slide label row */}
            <div
              className={css({
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '8px',
              })}
            >
              {/* Slide number chip */}
              <span
                className={css({
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '24px',
                  height: '24px',
                  borderRadius: '50%',
                  backgroundColor: '#0082FB',
                  color: '#fff',
                  fontSize: '11px',
                  fontWeight: 700,
                  flexShrink: 0,
                })}
              >
                {i + 1}
              </span>

              {/* Slide title */}
              <span
                className={css({
                  fontSize: '13px',
                  fontWeight: 600,
                  color: '#333',
                  overflow: 'hidden',
                  whiteSpace: 'nowrap',
                  textOverflow: 'ellipsis',
                })}
              >
                {slide.title}
              </span>

              {/* Slide type pill */}
              <span
                className={css({
                  fontSize: '10px',
                  fontWeight: 600,
                  color: '#888',
                  backgroundColor: '#f0f0f0',
                  borderRadius: '999px',
                  padding: '2px 8px',
                  flexShrink: 0,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                })}
              >
                {slide.slideType.replace(/-/g, ' ')}
              </span>
            </div>

            {/* Slide card */}
            <SlidePreview slide={slide} index={i} locale={locale} />
          </div>
        ))}
      </div>

      {/* Footer */}
      <div
        className={css({
          marginTop: '32px',
          paddingTop: '16px',
          borderTop: '1px solid #e8e8e8',
          display: 'flex',
          justifyContent: 'flex-end',
        })}
      >
        <Text fontColor="gray400" className={css({ fontSize: '12px' })}>
          {total} slide{total !== 1 ? 's' : ''} · Meta Slide Library
        </Text>
      </div>
    </div>
  );
};
