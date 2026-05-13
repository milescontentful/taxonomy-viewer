import { useState } from 'react';
import { css } from 'emotion';
import {
  Flex,
  Box,
  Text,
  Subheading,
  Button,
  Badge,
} from '@contentful/f36-components';
import { ChevronLeftIcon, ChevronRightIcon } from '@contentful/f36-icons';
import type { SlideDeckFields } from '../types';
import { SlidePreview } from './SlidePreview';

interface SlideDeckPreviewProps {
  deck: SlideDeckFields;
}

export const SlideDeckPreview = ({ deck }: SlideDeckPreviewProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const total = deck.slides.length;
  const currentSlide = deck.slides[currentIndex];

  if (total === 0) {
    return (
      <Flex justifyContent="center" alignItems="center" className={css({ height: '200px', border: '2px dashed #ccc', borderRadius: '8px' })}>
        <Text fontColor="gray400">No slides in this deck yet.</Text>
      </Flex>
    );
  }

  return (
    <Box>
      {/* Deck header */}
      <Flex justifyContent="space-between" alignItems="center" marginBottom="spacingS">
        <Box>
          <Subheading marginBottom="none">{deck.title}</Subheading>
          {deck.description && (
            <Text fontColor="gray500" className={css({ display: 'block', marginTop: '2px' })}>{deck.description}</Text>
          )}
        </Box>
        <Badge variant="secondary">{total} slide{total !== 1 ? 's' : ''}</Badge>
      </Flex>

      {/* Slide preview */}
      {currentSlide && <SlidePreview slide={currentSlide} index={currentIndex} />}

      {/* Navigation controls */}
      <Flex justifyContent="center" alignItems="center" gap="spacingM" marginTop="spacingM">
        <Button
          variant="secondary"
          size="small"
          startIcon={<ChevronLeftIcon />}
          isDisabled={currentIndex === 0}
          onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
        >
          Prev
        </Button>

        <Text fontColor="gray600" className={css({ minWidth: '80px', textAlign: 'center' })}>
          {currentIndex + 1} / {total}
        </Text>

        <Button
          variant="secondary"
          size="small"
          endIcon={<ChevronRightIcon />}
          isDisabled={currentIndex === total - 1}
          onClick={() => setCurrentIndex((i) => Math.min(total - 1, i + 1))}
        >
          Next
        </Button>
      </Flex>

      {/* Thumbnail strip */}
      {total > 1 && (
        <Flex gap="spacingXs" marginTop="spacingM" className={css({ overflowX: 'auto', paddingBottom: '4px' })}>
          {deck.slides.map((slide, i) => (
            <button
              key={i}
              onClick={() => setCurrentIndex(i)}
              className={css({
                flexShrink: 0,
                width: '80px',
                padding: '6px 8px',
                borderRadius: '4px',
                border: i === currentIndex ? '2px solid #0082FB' : '2px solid #e0e0e0',
                backgroundColor: i === currentIndex ? '#e8f4ff' : '#fafafa',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'border-color 0.15s',
                ':hover': { borderColor: '#0082FB' },
              })}
            >
              <Text
                fontSize="fontSizeS"
                fontColor={i === currentIndex ? 'blue600' : 'gray700'}
                className={css({ display: 'block', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', fontWeight: i === currentIndex ? 600 : 400 })}
              >
                {i + 1}. {slide.title}
              </Text>
            </button>
          ))}
        </Flex>
      )}
    </Box>
  );
};
