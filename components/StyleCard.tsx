'use client';

import { cn } from '@/lib/utils';
import type { StyleDefinition } from '@/lib/styles-data';

interface StyleCardProps {
  style: StyleDefinition;
  selected: boolean;
  onSelect: (slug: string) => void;
}

const STYLE_GRADIENTS: Record<string, string> = {
  modern: 'from-slate-200 via-stone-100 to-zinc-200',
  scandinavian: 'from-amber-50 via-stone-100 to-orange-50',
  minimalist: 'from-white via-stone-50 to-gray-100',
  industrial: 'from-zinc-600 via-stone-500 to-neutral-600',
  japandi: 'from-stone-300 via-amber-100 to-green-100',
  coastal: 'from-sky-200 via-blue-100 to-cyan-100',
  bohemian: 'from-amber-300 via-orange-200 to-red-200',
  luxury: 'from-yellow-800 via-stone-700 to-neutral-800',
};

const STYLE_PATTERN: Record<string, string> = {
  modern: 'text-slate-500',
  scandinavian: 'text-amber-700',
  minimalist: 'text-stone-400',
  industrial: 'text-zinc-300',
  japandi: 'text-stone-600',
  coastal: 'text-sky-600',
  bohemian: 'text-amber-700',
  luxury: 'text-yellow-400',
};

export function StyleCard({ style, selected, onSelect }: StyleCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(style.slug)}
      className={cn(
        'relative flex flex-col rounded-xl overflow-hidden border-2 transition-all duration-200 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400',
        selected
          ? 'border-amber-500 shadow-md scale-[1.02]'
          : 'border-transparent hover:border-stone-200 hover:shadow-sm'
      )}
    >
      {/* Preview swatch */}
      <div
        className={cn(
          'h-20 bg-gradient-to-br',
          STYLE_GRADIENTS[style.slug] ?? 'from-stone-200 to-stone-300'
        )}
      >
        {/* Texture pattern suggestion */}
        <div className="w-full h-full flex items-center justify-center opacity-40">
          <span className={cn('text-3xl', STYLE_PATTERN[style.slug])}>
            {styleIcon(style.slug)}
          </span>
        </div>
      </div>

      {/* Label */}
      <div className={cn('px-2.5 py-2 bg-white', selected && 'bg-amber-50')}>
        <p className={cn('text-xs font-semibold', selected ? 'text-amber-700' : 'text-stone-700')}>
          {style.name}
        </p>
        <p className="text-[10px] text-stone-400 mt-0.5 line-clamp-1">{style.description}</p>
      </div>

      {selected && (
        <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-amber-500 flex items-center justify-center shadow">
          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
            <path d="M1 4l2.5 2.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}
    </button>
  );
}

function styleIcon(slug: string): string {
  const icons: Record<string, string> = {
    modern: '▬',
    scandinavian: '◇',
    minimalist: '○',
    industrial: '⬡',
    japandi: '◉',
    coastal: '〰',
    bohemian: '✦',
    luxury: '◈',
  };
  return icons[slug] ?? '◻';
}
