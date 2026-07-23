import type { PresentationConfig } from '@/types';

export const parseFrontmatter = (markdown: string): {
  config: Partial<PresentationConfig>;
  content: string;
} => {
  const frontmatterRegex = /^---\s*\n([\s\S]*?)\n---\s*\n/;
  const match = markdown.match(frontmatterRegex);

  if (!match) {
    return {
      config: {},
      content: markdown,
    };
  }

  const frontmatterContent = match[1];
  const content = markdown.slice(match[0].length);

  const config: Partial<PresentationConfig> = {};
  const lines = frontmatterContent.split('\n');

  for (const line of lines) {
    const colonIndex = line.indexOf(':');
    if (colonIndex > 0) {
      const key = line.slice(0, colonIndex).trim();
      const value = line.slice(colonIndex + 1).trim().replace(/^["']|["']$/g, '');

      if (key === 'theme') config.theme = value;
      if (key === 'transition') config.transition = value as PresentationConfig['transition'];
      if (key === 'aspectRatio') config.aspectRatio = value as PresentationConfig['aspectRatio'];
      if (key === 'title') config.title = value;
      if (key === 'author') config.author = value;
    }
  }

  return { config, content };
};

export const stringifyFrontmatter = (config: Partial<PresentationConfig>): string => {
  const entries = Object.entries(config).filter(([, value]) => value !== undefined);
  if (entries.length === 0) return '';

  const lines = entries.map(([key, value]) => `${key}: ${value}`);
  return `---\n${lines.join('\n')}\n---\n\n`;
};
