import html2canvas from 'html2canvas';
import type { Slide, AspectRatio } from '@/types';

const downloadBlob = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export const exportToPng = async (
  slides: Slide[],
  theme: string,
  aspectRatio: AspectRatio,
  onProgress?: (current: number, total: number) => void
): Promise<void> => {
  const tempContainer = document.createElement('div');
  tempContainer.style.position = 'absolute';
  tempContainer.style.left = '-9999px';
  tempContainer.style.top = '0';
  tempContainer.style.width = '1920px';
  tempContainer.style.zIndex = '-9999';
  document.body.appendChild(tempContainer);

  try {
    const blobs: { blob: Blob; filename: string }[] = [];

    for (let i = 0; i < slides.length; i++) {
      const slide = slides[i];
      const slideEl = document.createElement('div');
      slideEl.setAttribute('data-theme', theme);
      slideEl.style.cssText = `
        width: 1920px;
        height: ${aspectRatio === '4:3' ? '1440px' : '1080px'};
        background: var(--slide-bg);
        padding: 80px;
        box-sizing: border-box;
        display: flex;
        align-items: center;
        justify-content: center;
      `;

      const contentEl = document.createElement('div');
      contentEl.className = 'slide-content';
      contentEl.style.cssText = `
        width: 100%;
        height: 100%;
        overflow: hidden;
      `;
      contentEl.innerHTML = slide.html;

      const fragments = contentEl.querySelectorAll('.fragment');
      fragments.forEach((f) => {
        (f as HTMLElement).style.opacity = '1';
        (f as HTMLElement).style.visibility = 'visible';
      });

      slideEl.appendChild(contentEl);
      tempContainer.appendChild(slideEl);

      await new Promise((resolve) => setTimeout(resolve, 100));

      const canvas = await html2canvas(slideEl, {
        scale: 1,
        useCORS: true,
        allowTaint: true,
        backgroundColor: null,
      });

      const blob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((b) => {
          resolve(b as Blob);
        }, 'image/png');
      });

      blobs.push({
        blob,
        filename: `slide-${String(i + 1).padStart(3, '0')}.png`,
      });

      tempContainer.removeChild(slideEl);

      if (onProgress) {
        onProgress(i + 1, slides.length);
      }
    }

    for (const { blob, filename } of blobs) {
      downloadBlob(blob, filename);
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  } finally {
    document.body.removeChild(tempContainer);
  }
};
