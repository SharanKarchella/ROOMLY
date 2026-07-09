'use client';

import { useRef, useState, useCallback } from 'react';
import { Upload, ImageIcon } from 'lucide-react';

interface UploadZoneProps {
  onFile: (file: File) => void;
  className?: string;
  compact?: boolean;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic'];
const MAX_MB = 20;

export function UploadZone({ onFile, className = '', compact = false }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validate = useCallback((file: File): string | null => {
    if (!ACCEPTED_TYPES.includes(file.type)) return 'Please upload a JPG, PNG, or WebP image.';
    if (file.size > MAX_MB * 1024 * 1024) return `File must be under ${MAX_MB} MB.`;
    return null;
  }, []);

  const handleFile = useCallback(
    (file: File) => {
      const err = validate(file);
      if (err) {
        setError(err);
        return;
      }
      setError(null);
      onFile(file);
    },
    [validate, onFile]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback(() => setIsDragging(false), []);

  const onInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
      e.target.value = '';
    },
    [handleFile]
  );

  if (compact) {
    return (
      <div className={className}>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex items-center gap-2 text-sm text-stone-500 hover:text-stone-700 transition-colors"
        >
          <ImageIcon className="w-4 h-4" />
          Change photo
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={onInputChange}
        />
      </div>
    );
  }

  return (
    <div className={className}>
      <div
        onClick={() => inputRef.current?.click()}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        className={`
          relative border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-200
          flex flex-col items-center justify-center gap-4 p-10 text-center min-h-[280px]
          ${isDragging
            ? 'border-amber-400 bg-amber-50/60 scale-[1.01]'
            : 'border-stone-200 bg-stone-50/50 hover:border-stone-300 hover:bg-stone-50'
          }
        `}
      >
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-colors ${isDragging ? 'bg-amber-100' : 'bg-stone-100'}`}>
          <Upload className={`w-7 h-7 transition-colors ${isDragging ? 'text-amber-600' : 'text-stone-400'}`} />
        </div>
        <div>
          <p className="text-stone-700 font-medium text-base">
            {isDragging ? 'Drop your photo here' : 'Upload a room photo'}
          </p>
          <p className="text-stone-400 text-sm mt-1">Drag & drop or tap to browse · JPG, PNG, WebP up to 20 MB</p>
        </div>
        <p className="text-xs text-stone-400">Or use your phone camera — tap the button above</p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={onInputChange}
      />

      {error && (
        <p className="mt-2 text-sm text-red-500 text-center">{error}</p>
      )}
    </div>
  );
}
