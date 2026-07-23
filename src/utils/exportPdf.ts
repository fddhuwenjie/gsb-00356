import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import type { Slide, AspectRatio } from '@/types';

const getPageDimensions = (aspectRatio: AspectRatio): { width: number; height: number } => {
  if (aspectRatio === '4:3') {
    return { width: 297, height: 222.75 };
  }
  return { width: 297, height: 167.06 };
};

export const exportToPdf = async (
  slides: Slide[],
  theme: string,
  aspectRatio: AspectRatio,
  onProgress?: (current: number, total: number) => void
): Promise<void> => {
  const { width, height } = getPageDimensions(aspectRatio);
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [width, height],
    compress: true,
  });

  const tempContainer = document.createElement('div');
  tempContainer.style.position = 'absolute';
  tempContainer.style.left = '-9999px';
  tempContainer.style.top = '0';
  tempContainer.style.width = '1280px';
  tempContainer.style.zIndex = '-9999';
  document.body.appendChild(tempContainer);

  try {
    for (let i = 0; i < slides.length; i++) {
      const slide = slides[i];
      const slideEl = document.createElement('div');
      slideEl.setAttribute('data-theme', theme);
      slideEl.style.cssText = `
        width: 1280px;
        height: ${aspectRatio === '4:3' ? '960px' : '720px'};
        background: var(--slide-bg);
        padding: 60px;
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
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: null,
      });

      const imgData = canvas.toDataURL('image/png');

      if (i > 0) {
        pdf.addPage();
      }

      pdf.addImage(imgData, 'PNG', 0, 0, width, height);

      tempContainer.removeChild(slideEl);

      if (onProgress) {
        onProgress(i + 1, slides.length);
      }
    }

    pdf.save('presentation.pdf');
  } finally {
    document.body.removeChild(tempContainer);
  }
};
