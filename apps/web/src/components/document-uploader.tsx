'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';

interface DocumentUploaderProps {
  projectId: string;
}

export default function DocumentUploader({
  projectId,
}: DocumentUploaderProps) {
  const router = useRouter();
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const files = Array.from(e.dataTransfer.files);
      await uploadFiles(files);
    },
    [projectId]
  );

  const handleFileInput = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files ? Array.from(e.target.files) : [];
      await uploadFiles(files);
    },
    [projectId]
  );

  async function uploadFiles(files: File[]) {
    setUploading(true);
    setError(null);

    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('projectId', projectId);
        formData.append('type', detectDocumentType(file.name));

        const res = await fetch('/api/documents', {
          method: 'POST',
          body: formData,
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || `Upload failed for ${file.name}`);
        }
      }

      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  function detectDocumentType(filename: string): string {
    const lower = filename.toLowerCase();
    if (lower.includes('工艺路线') || lower.includes('route')) return 'PROCESS_ROUTE';
    if (lower.includes('工艺卡片') || lower.includes('card')) return 'PROCESS_CARD';
    if (lower.includes('设备清单') || lower.includes('equipment')) return 'EQUIPMENT_LIST';
    return 'OTHER';
  }

  return (
    <div className="space-y-4">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          border-2 border-dashed rounded-xl p-8 text-center transition-colors
          ${isDragging
            ? 'border-brand-500 bg-brand-50'
            : 'border-gray-300 hover:border-gray-400'
          }
          ${uploading ? 'opacity-50 cursor-wait' : 'cursor-pointer'}
        `}
      >
        <input
          type="file"
          multiple
          accept=".pdf,.docx,.xlsx,.xls"
          onChange={handleFileInput}
          disabled={uploading}
          className="hidden"
          id="file-upload"
        />
        <label htmlFor="file-upload" className="cursor-pointer">
          <div className="text-4xl mb-3">📄</div>
          <p className="text-sm font-medium text-gray-700 mb-1">
            {uploading ? '上传中...' : '点击或拖拽文件到此处上传'}
          </p>
          <p className="text-xs text-gray-500">
            支持 PDF, Word, Excel · 最大 50MB
          </p>
        </label>
      </div>

      {error && (
        <div className="p-3 bg-danger-50 border border-danger-200 rounded-lg text-sm text-danger-700">
          ⚠️ {error}
        </div>
      )}
    </div>
  );
}
