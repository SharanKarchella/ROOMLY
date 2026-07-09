'use client';

import { useRouter } from 'next/navigation';
import { Zap } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
  reason?: 'insufficient_credits' | 'daily_limit';
}

export function UpgradeModal({ open, onClose, reason }: UpgradeModalProps) {
  const router = useRouter();

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-950 flex items-center justify-center mb-2">
            <Zap className="w-6 h-6 text-amber-500" />
          </div>
          <DialogTitle>
            {reason === 'insufficient_credits' ? 'Out of credits' : 'Daily limit reached'}
          </DialogTitle>
          <DialogDescription>
            {reason === 'insufficient_credits'
              ? "You've used all your credits. Upgrade or buy a credit pack to keep redesigning."
              : 'Free tier allows 6 renders per day. Upgrade for unlimited monthly renders.'}
          </DialogDescription>
        </DialogHeader>
        <div className="flex gap-3 pt-2">
          <Button
            className="flex-1 bg-amber-500 hover:bg-amber-600 text-white"
            onClick={() => { onClose(); router.push('/pricing'); }}
          >
            View plans
          </Button>
          <Button variant="outline" onClick={onClose}>Dismiss</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
