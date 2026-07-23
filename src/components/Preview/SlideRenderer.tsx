import { useMemo } from 'react';
import type { Slide, TransitionType } from '@/types';
import clsx from 'clsx';

interface SlideRendererProps {
  slide: Slide | null;
  currentFragment: number;
  transition: TransitionType;
  direction?: 'next' | 'prev';
  isAnimating?: boolean;
  aspectRatio?: '16:9' | '4:3';
}

const splitTwoColumnContent = (html: string): { left: string; right: string } => {
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = html;

  const children = Array.from(tempDiv.children);
  const midPoint = Math.ceil(children.length / 2);

  const leftDiv = document.createElement('div');
  const rightDiv = document.createElement('div');

  children.forEach((child, index) => {
    if (index < midPoint) {
      leftDiv.appendChild(child.cloneNode(true));
    } else {
      rightDiv.appendChild(child.cloneNode(true));
    }
  });

  return {
    left: leftDiv.innerHTML,
    right: rightDiv.innerHTML,
  };
};

export const SlideRenderer = ({
  slide,
  currentFragment,
  transition,
  direction = 'next',
  isAnimating = false,
  aspectRatio = '16:9',
}: SlideRendererProps) => {
  const getTransitionClasses = useMemo(() => {
    const baseClasses = 'transition-all duration-500 ease-out';

    if (!isAnimating) {
      return `${baseClasses} opacity-100 transform-none`;
    }

    switch (transition) {
      case 'fade':
        return `${baseClasses} ${direction === 'next' ? 'opacity-0' : 'opacity-0'}`;
      case 'slide':
        return `${baseClasses} ${
          direction === 'next'
            ? 'opacity-0 translate-x-full'
            : 'opacity-0 -translate-x-full'
        }`;
      case 'zoom':
        return `${baseClasses} ${
          direction === 'next'
            ? 'opacity-0 scale-95'
            : 'opacity-0 scale-105'
        }`;
      default:
        return `${baseClasses} opacity-100`;
    }
  }, [transition, direction, isAnimating]);

  const paddingStyle = useMemo(() => {
    return aspectRatio === '4:3' ? 'p-12' : 'p-16';
  }, [aspectRatio]);

  const { processedHtml, leftColumn, rightColumn } = useMemo(() => {
    if (!slide) return { processedHtml: '', leftColumn: '', rightColumn: '' };
    let html = slide.html;

    slide.fragments.forEach((fragment) => {
      const isVisible = fragment.id <= currentFragment;
      const regex = new RegExp(
        `<span class="fragment" data-fragment-id="${fragment.id}">([\\s\\S]*?)</span>`,
        'g'
      );
      html = html.replace(
        regex,
        `<span class="fragment inline-block transition-all duration-300 ${
          isVisible
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-4 invisible'
        }" data-fragment-id="${fragment.id}">$1</span>`
      );
    });

    if (slide.directives.layout === 'two-column') {
      const { left, right } = splitTwoColumnContent(html);
      return { processedHtml: html, leftColumn: left, rightColumn: right };
    }

    return { processedHtml: html, leftColumn: '', rightColumn: '' };
  }, [slide, currentFragment]);

  const backgroundStyle = useMemo(() => {
    if (!slide?.directives.background) {
      return { background: 'var(--slide-bg)' };
    }

    const bg = slide.directives.background;
    if (bg.startsWith('url(') || bg.startsWith('http') || bg.startsWith('/')) {
      return {
        backgroundImage: `url(${bg.replace(/^url\(['"]?|['"]?\)$/g, '')})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      };
    }

    return { background: bg };
  }, [slide?.directives.background]);

  if (!slide) {
    return (
      <div className="w-full h-full flex items-center justify-center text-gray-500">
        <p>暂无幻灯片内容</p>
      </div>
    );
  }

  const slideClass = clsx(
    'w-full h-full flex items-center justify-center',
    getTransitionClasses,
    slide.directives.class
  );

  const isTwoColumn = slide.directives.layout === 'two-column';

  return (
    <div className={slideClass} style={backgroundStyle}>
      <div className={`w-full h-full ${paddingStyle} max-w-7xl`}>
        {isTwoColumn ? (
          <div className="slide-content w-full h-full overflow-hidden flex gap-8">
            <div
              className="flex-1 overflow-hidden"
              dangerouslySetInnerHTML={{ __html: leftColumn }}
            />
            <div
              className="flex-1 overflow-hidden"
              dangerouslySetInnerHTML={{ __html: rightColumn }}
            />
          </div>
        ) : (
          <div
            className="slide-content w-full h-full overflow-hidden"
            dangerouslySetInnerHTML={{ __html: processedHtml }}
          />
        )}
      </div>
    </div>
  );
};
