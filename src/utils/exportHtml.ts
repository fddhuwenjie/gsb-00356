import type { Slide, PresentationConfig } from '@/types';

const getThemeStyles = async (): Promise<string> => {
  const styleSheets = Array.from(document.styleSheets);
  let css = '';

  for (const sheet of styleSheets) {
    try {
      const rules = Array.from(sheet.cssRules || []);
      for (const rule of rules) {
        if (rule.cssText.includes('[data-theme')) {
          css += rule.cssText + '\n';
        }
      }
    } catch {
      // Skip cross-origin stylesheets
    }
  }

  return css;
};

const getSlideStyles = (): string => {
  return `
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; height: 100%; overflow: hidden; }
    .presentation-container {
      width: 100vw;
      height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #000;
    }
    .slide {
      width: 100%;
      height: 100%;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 5%;
    }
    .slide.active {
      display: flex;
      animation: fadeIn 0.5s ease;
    }
    .slide-content {
      width: 100%;
      max-width: 1200px;
      height: 100%;
      max-height: 675px;
      overflow: hidden;
    }
    .slide-content img { max-width: 100%; height: auto; }
    .slide-content pre { overflow-x: auto; }
    .fragment { opacity: 1 !important; visibility: visible !important; }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateX(30px); }
      to { opacity: 1; transform: translateX(0); }
    }
    .slide-nav {
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      gap: 12px;
      align-items: center;
      color: #fff;
      font-family: sans-serif;
      font-size: 14px;
      background: rgba(0,0,0,0.5);
      padding: 8px 16px;
      border-radius: 20px;
    }
    .slide-nav button {
      background: rgba(255,255,255,0.2);
      border: none;
      color: #fff;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      cursor: pointer;
      font-size: 16px;
      transition: background 0.2s;
    }
    .slide-nav button:hover {
      background: rgba(255,255,255,0.4);
    }
    .progress-bar {
      position: fixed;
      top: 0;
      left: 0;
      height: 3px;
      background: linear-gradient(90deg, #4fc3f7, #2196f3);
      transition: width 0.3s;
    }
  `;
};

const getScript = (slideCount: number): string => {
  return `
    <script>
      let currentSlide = 0;
      const totalSlides = ${slideCount};
      const slides = document.querySelectorAll('.slide');

      function showSlide(index) {
        currentSlide = Math.max(0, Math.min(index, totalSlides - 1));
        slides.forEach((s, i) => {
          s.classList.toggle('active', i === currentSlide);
        });
        document.getElementById('slide-counter').textContent = (currentSlide + 1) + ' / ' + totalSlides;
        document.getElementById('progress').style.width = ((currentSlide + 1) / totalSlides * 100) + '%';
      }

      function nextSlide() {
        if (currentSlide < totalSlides - 1) showSlide(currentSlide + 1);
      }

      function prevSlide() {
        if (currentSlide > 0) showSlide(currentSlide - 1);
      }

      document.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') nextSlide();
        if (e.key === 'ArrowLeft' || e.key === 'PageUp') prevSlide();
        if (e.key === 'Escape') document.body.classList.toggle('fullscreen');
      });

      let touchStartX = 0;
      document.addEventListener('touchstart', (e) => {
        touchStartX = e.touches[0].clientX;
      });

      document.addEventListener('touchend', (e) => {
        const touchEndX = e.changedTouches[0].clientX;
        const diff = touchStartX - touchEndX;
        if (Math.abs(diff) > 50) {
          if (diff > 0) nextSlide();
          else prevSlide();
        }
      });

      showSlide(0);
    <\/script>
  `;
};

export const exportToHtml = async (
  slides: Slide[],
  config: PresentationConfig
): Promise<void> => {
  const themeStyles = await getThemeStyles();
  const slideStyles = getSlideStyles();
  const script = getScript(slides.length);

  const slidesHtml = slides
    .map((slide) => {
      return `
        <div class="slide" data-theme="${config.theme}" style="background: var(--slide-bg);">
          <div class="slide-content">${slide.html}</div>
        </div>
      `;
    })
    .join('\n');

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${config.title || 'Presentation'}</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/prismjs@1.29.0/themes/prism-tomorrow.min.css">
  <style>${slideStyles}</style>
  <style>${themeStyles}</style>
</head>
<body data-theme="${config.theme}">
  <div class="progress-bar" id="progress"></div>
  <div class="presentation-container">
    ${slidesHtml}
  </div>
  <div class="slide-nav">
    <button onclick="prevSlide()">&#8249;</button>
    <span id="slide-counter">1 / ${slides.length}</span>
    <button onclick="nextSlide()">&#8250;</button>
  </div>
  ${script}
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'presentation.html';
  a.click();
  URL.revokeObjectURL(url);
};
