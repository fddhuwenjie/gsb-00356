import { useState, useCallback } from 'react';
import { X, FileText, FileImage, Code2, Loader2 } from 'lucide-react';
import { useAppStore } from '@/store';
import { exportToPdf } from '@/utils/exportPdf';
import { exportToHtml } from '@/utils/exportHtml';
import { exportToPng } from '@/utils/exportPng';
import type { ExportFormat, AspectRatio } from '@/types';

const exportOptions: { id: ExportFormat; name: string; icon: typeof FileText; description: string }[] = [
  {
    id: 'pdf',
    name: 'PDF',
    icon: FileText,
    description: '每页一张A4/16:9，适合打印和分享',
  },
  {
    id: 'html',
    name: 'HTML',
    icon: Code2,
    description: '单文件离线演示，包含所有资源',
  },
  {
    id: 'png',
    name: 'PNG',
    icon: FileImage,
    description: '高清图片序列，逐页下载',
  },
];

export const ExportDialog = () => {
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('pdf');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const parsedData = useAppStore((state) => state.parsedData);
  const config = useAppStore((state) => state.config);
  const setExportDialogOpen = useAppStore((state) => state.setExportDialogOpen);

  const handleExport = useCallback(async () => {
    if (!parsedData) return;

    setIsExporting(true);
    setProgress({ current: 0, total: parsedData.slides.length });

    try {
      const onProgress = (current: number, total: number) => {
        setProgress({ current, total });
      };

      switch (selectedFormat) {
        case 'pdf':
          await exportToPdf(parsedData.slides, config.theme, aspectRatio, onProgress);
          break;
        case 'html':
          await exportToHtml(parsedData.slides, config);
          break;
        case 'png':
          await exportToPng(parsedData.slides, config.theme, aspectRatio, onProgress);
          break;
      }
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
      setProgress(null);
      setExportDialogOpen(false);
    }
  }, [parsedData, selectedFormat, config, aspectRatio, setExportDialogOpen]);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-2xl shadow-2xl max-w-lg w-full mx-4 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-700">
          <h2 className="text-white text-lg font-semibold">导出演示文稿</h2>
          <button
            onClick={() => setExportDialogOpen(false)}
            disabled={isExporting}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="text-sm text-gray-400 mb-3">选择导出格式</div>
          <div className="grid grid-cols-3 gap-3 mb-6">
            {exportOptions.map((option) => {
              const Icon = option.icon;
              return (
                <button
                  key={option.id}
                  onClick={() => setSelectedFormat(option.id)}
                  disabled={isExporting}
                  className={`p-4 rounded-xl border-2 transition-all text-center ${
                    selectedFormat === option.id
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-gray-600 hover:border-gray-500 bg-gray-700/50'
                  } disabled:opacity-50`}
                >
                  <Icon
                    className={`w-8 h-8 mx-auto mb-2 ${
                      selectedFormat === option.id ? 'text-blue-400' : 'text-gray-400'
                    }`}
                  />
                  <div
                    className={`font-medium ${
                      selectedFormat === option.id ? 'text-white' : 'text-gray-300'
                    }`}
                  >
                    {option.name}
                  </div>
                </button>
              );
            })}
          </div>

          <p className="text-gray-400 text-sm mb-4">
            {exportOptions.find((o) => o.id === selectedFormat)?.description}
          </p>

          <div className="mb-6">
            <label className="text-sm text-gray-400 mb-2 block">宽高比</label>
            <div className="flex gap-3">
              {(['16:9', '4:3'] as AspectRatio[]).map((ratio) => (
                <button
                  key={ratio}
                  onClick={() => setAspectRatio(ratio)}
                  disabled={isExporting}
                  className={`flex-1 py-2.5 rounded-lg border transition-colors ${
                    aspectRatio === ratio
                      ? 'border-blue-500 bg-blue-500/10 text-white'
                      : 'border-gray-600 text-gray-400 hover:border-gray-500'
                  } disabled:opacity-50`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>

          {progress && (
            <div className="mb-4">
              <div className="flex justify-between text-sm text-gray-400 mb-2">
                <span>正在导出...</span>
                <span>{progress.current} / {progress.total}</span>
              </div>
              <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300"
                  style={{ width: `${(progress.current / progress.total) * 100}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => setExportDialogOpen(false)}
              disabled={isExporting}
              className="flex-1 py-2.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors disabled:opacity-50"
            >
              取消
            </button>
            <button
              onClick={handleExport}
              disabled={isExporting}
              className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  导出中...
                </>
              ) : (
                <>导出</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
