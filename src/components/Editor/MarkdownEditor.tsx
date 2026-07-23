import { useCallback } from 'react';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  currentSlideLine?: number;
}

export const MarkdownEditor = ({ value, onChange }: MarkdownEditorProps) => {
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      onChange(e.target.value);
    },
    [onChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const target = e.target as HTMLTextAreaElement;
        const start = target.selectionStart;
        const end = target.selectionEnd;
        const newValue = value.substring(0, start) + '  ' + value.substring(end);
        onChange(newValue);
        setTimeout(() => {
          target.selectionStart = target.selectionEnd = start + 2;
        }, 0);
      }
    },
    [value, onChange]
  );

  const lineCount = value.split('\n').length;

  return (
    <div className="h-full flex flex-col bg-gray-900">
      <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700">
        <span className="text-sm text-gray-400 font-medium">Markdown 编辑器</span>
        <span className="text-xs text-gray-500">{lineCount} 行</span>
      </div>
      <div className="flex-1 flex overflow-hidden">
        <div className="w-12 bg-gray-800 text-right pr-3 pt-4 select-none overflow-hidden">
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i} className="text-xs text-gray-600 leading-6">
              {i + 1}
            </div>
          ))}
        </div>
        <textarea
          className="flex-1 bg-gray-900 text-gray-100 p-4 font-mono text-sm leading-6 resize-none outline-none border-none"
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          placeholder="在这里输入Markdown内容，用---分隔每页幻灯片..."
        />
      </div>
    </div>
  );
};
