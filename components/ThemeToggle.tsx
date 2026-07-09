'use client';

import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import { Sun, Moon } from 'lucide-react';

const emptySubscribe = () => () => {};

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  // Render a placeholder until hydration so the server markup (which can't
  // know the theme) never mismatches the client.
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  if (!mounted) return <div className="w-14 h-7" />;

  const isDark = resolvedTheme === 'dark';

  return (
    <button
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label="Toggle theme"
      className={`
        relative flex items-center w-14 h-7 rounded-full border transition-colors duration-300
        ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-stone-100 border-stone-200'}
      `}
    >
      {/* sliding thumb */}
      <span
        className={`
          absolute flex items-center justify-center w-5 h-5 rounded-full shadow-sm transition-all duration-300
          ${isDark ? 'translate-x-7 bg-slate-600' : 'translate-x-1 bg-white'}
        `}
      >
        {isDark
          ? <Moon className="w-3 h-3 text-slate-300" />
          : <Sun className="w-3 h-3 text-amber-500" />
        }
      </span>

      {/* track icons */}
      <Sun className={`absolute left-1.5 w-3 h-3 transition-opacity duration-200 ${isDark ? 'opacity-20 text-stone-400' : 'opacity-0'}`} />
      <Moon className={`absolute right-1.5 w-3 h-3 transition-opacity duration-200 ${isDark ? 'opacity-60 text-slate-400' : 'opacity-0'}`} />
    </button>
  );
}
