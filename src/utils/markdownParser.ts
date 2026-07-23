import { marked } from 'marked';
import Prism from 'prismjs';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-markup';
import katex from 'katex';
import mermaid from 'mermaid';
import type {
  Slide,
  Fragment,
  ParsedMarkdown,
  PresentationConfig,
  SlideDirectives,
} from '@/types';
import { parseFrontmatter } from './frontmatter';

mermaid.initialize({
  startOnLoad: false,
  theme: 'default',
  securityLevel: 'loose',
});

const defaultConfig: PresentationConfig = {
  theme: 'business-blue',
  transition: 'fade',
  aspectRatio: '16:9',
  title: '',
  author: '',
};

const noteRegex = /<!--\s*note:\s*([\s\S]*?)\s*-->/g;
const fragmentRegex = /<!--\s*fragment\s*-->/g;
const directiveRegex = /<!--\s*@(\w+):\s*([\s\S]*?)\s*-->/g;
const titleRegex = /^#\s+(.+)$/m;
const h2TitleRegex = /^##\s+(.+)$/m;

const extractNotes = (content: string): { content: string; notes: string } => {
  let notes = '';
  const cleanedContent = content.replace(noteRegex, (_, noteContent) => {
    notes += noteContent.trim() + '\n';
    return '';
  });
  return { content: cleanedContent, notes: notes.trim() };
};

const extractFragments = (content: string): { content: string; fragments: Fragment[] } => {
  const fragments: Fragment[] = [];
  let fragmentId = 0;

  const parts = content.split(fragmentRegex);
  const newContent = parts
    .map((part, index) => {
      if (index === 0) return part;
      const fragment: Fragment = {
        id: fragmentId++,
        content: part,
        visible: false,
      };
      fragments.push(fragment);
      return `<span class="fragment" data-fragment-id="${fragment.id}">${part}</span>`;
    })
    .join('');

  return { content: newContent, fragments };
};

const extractDirectives = (content: string): { content: string; directives: SlideDirectives } => {
  const directives: SlideDirectives = {};

  const cleanedContent = content.replace(directiveRegex, (_, name, value) => {
    const trimmedValue = value.trim();
    switch (name.toLowerCase()) {
      case 'layout':
        if (trimmedValue === 'two-column' || trimmedValue === 'default') {
          directives.layout = trimmedValue;
        }
        break;
      case 'background':
        directives.background = trimmedValue;
        break;
      case 'class':
        directives.class = trimmedValue;
        break;
      case 'time':
      case 'suggestedtime':
        const minutes = parseFloat(trimmedValue);
        if (!isNaN(minutes)) {
          directives.suggestedTime = Math.floor(minutes * 60);
        }
        break;
    }
    return '';
  });

  return { content: cleanedContent, directives };
};

const extractTitle = (content: string): string => {
  const h1Match = content.match(titleRegex);
  if (h1Match) {
    return h1Match[1].trim();
  }
  const h2Match = content.match(h2TitleRegex);
  if (h2Match) {
    return h2Match[1].trim();
  }
  return `第 ${content.slice(0, 20)}...`;
};

const renderKaTeX = (content: string): string => {
  return content
    .replace(/\$\$([\s\S]*?)\$\$/g, (_, math) => {
      try {
        return katex.renderToString(math.trim(), {
          displayMode: true,
          throwOnError: false,
        });
      } catch {
        return `<span class="katex-error">${math}</span>`;
      }
    })
    .replace(/\$([^$\n]+?)\$/g, (_, math) => {
      try {
        return katex.renderToString(math.trim(), {
          displayMode: false,
          throwOnError: false,
        });
      } catch {
        return `<span class="katex-error">${math}</span>`;
      }
    });
};

const renderCodeHighlight = (html: string): string => {
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = html;

  tempDiv.querySelectorAll('pre code').forEach((codeEl) => {
    const codeElement = codeEl as HTMLElement;
    const lang = codeElement.className.replace('language-', '');
    if (lang && Prism.languages[lang]) {
      const grammar = Prism.languages[lang];
      const code = codeElement.textContent || '';
      codeElement.innerHTML = Prism.highlight(code, grammar, lang);
    }
  });

  return tempDiv.innerHTML;
};

const processMermaid = async (html: string): Promise<string> => {
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = html;

  const mermaidBlocks = tempDiv.querySelectorAll('pre code.language-mermaid');

  for (let i = 0; i < mermaidBlocks.length; i++) {
    const codeEl = mermaidBlocks[i] as HTMLElement;
    const code = codeEl.textContent || '';
    const preEl = codeEl.parentElement;

    if (preEl) {
      try {
        const { svg } = await mermaid.render(`mermaid-${Date.now()}-${i}`, code);
        preEl.outerHTML = `<div class="mermaid-diagram">${svg}</div>`;
      } catch {
        preEl.outerHTML = `<div class="mermaid-error">无法渲染Mermaid图表</div>`;
      }
    }
  }

  return tempDiv.innerHTML;
};

marked.setOptions({
  breaks: true,
  gfm: true,
});

export const parseMarkdown = async (markdown: string): Promise<ParsedMarkdown> => {
  const { config: frontmatterConfig, content: contentWithoutFrontmatter } = parseFrontmatter(markdown);

  const config: PresentationConfig = {
    ...defaultConfig,
    ...frontmatterConfig,
  };

  const slideContents = contentWithoutFrontmatter
    .split(/^---\s*$/m)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const slides: Slide[] = [];

  for (let i = 0; i < slideContents.length; i++) {
    const slideContent = slideContents[i];

    const { content: contentWithoutNotes, notes } = extractNotes(slideContent);
    const { content: contentWithoutDirectives, directives } = extractDirectives(contentWithoutNotes);
    const { content: contentWithFragments, fragments } = extractFragments(contentWithoutDirectives);
    const contentWithKaTeX = renderKaTeX(contentWithFragments);
    const title = extractTitle(contentWithoutDirectives);

    let html = marked.parse(contentWithKaTeX) as string;
    html = renderCodeHighlight(html);
    html = await processMermaid(html);

    slides.push({
      id: i,
      content: slideContent,
      notes,
      fragments,
      html,
      directives,
      title,
    });
  }

  return { slides, config };
};

export const splitSlides = (markdown: string): string[] => {
  const { content } = parseFrontmatter(markdown);
  return content
    .split(/^---\s*$/m)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
};
