'use client';

import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SignInButton, SignUpButton, UserButton, useAuth } from '@clerk/nextjs';
import { ThemeToggle } from '@/components/ThemeToggle';

export function Navbar() {
  const { isSignedIn } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-stone-100 bg-white/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 font-semibold text-stone-800 hover:text-stone-900 transition-colors">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-sm">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg tracking-tight">Roomly</span>
        </Link>

        {/* Nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm text-stone-500">
          <Link href="/#how-it-works" className="hover:text-stone-800 transition-colors">How it works</Link>
          <Link href="/pricing" className="hover:text-stone-800 transition-colors">Pricing</Link>
          <Link href="/editor" className="hover:text-stone-800 transition-colors">Try free</Link>
        </nav>

        {/* Auth */}
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {isSignedIn ? (
            <>
              <Link href="/editor">
                <Button size="sm" variant="ghost" className="text-stone-600">Editor</Button>
              </Link>
              <Link href="/account">
                <Button size="sm" variant="ghost" className="text-stone-600">Account</Button>
              </Link>
              <UserButton />
            </>
          ) : (
            <>
              <SignInButton mode="modal">
                <Button variant="ghost" size="sm" className="text-stone-600">Sign in</Button>
              </SignInButton>
              <SignUpButton mode="modal">
                <Button size="sm" className="bg-amber-500 hover:bg-amber-600 text-white shadow-sm">
                  Get started free
                </Button>
              </SignUpButton>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
