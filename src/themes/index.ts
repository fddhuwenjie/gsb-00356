import './business-blue.css';
import './academic-white.css';
import './dark-neon.css';
import './gradient.css';
import './minimal.css';
import type { Theme } from '@/types';

export const themes: Theme[] = [
  {
    id: 'business-blue',
    name: '商务蓝',
    description: '深蓝渐变背景，专业稳重',
  },
  {
    id: 'academic-white',
    name: '学术白',
    description: '纯白背景，简洁清晰',
  },
  {
    id: 'dark-neon',
    name: '暗黑霓虹',
    description: '黑色背景，霓虹色强调',
  },
  {
    id: 'gradient',
    name: '渐变',
    description: '彩色渐变背景，现代活泼',
  },
  {
    id: 'minimal',
    name: '极简',
    description: '大量留白，极致简约',
  },
];

export const applyTheme = (themeId: string): void => {
  document.documentElement.setAttribute('data-theme', themeId);
  localStorage.setItem('slide-theme', themeId);
};

export const getSavedTheme = (): string => {
  return localStorage.getItem('slide-theme') || 'business-blue';
};
