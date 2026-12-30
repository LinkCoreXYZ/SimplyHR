'use client';

import { Smartphone } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { canInstall, showInstallPrompt, subscribeInstall } from '@/lib/pwa';

export function InstallButton({ compact = false }: { compact?: boolean }) {
  const available = useSyncExternalStore(subscribeInstall, canInstall, () => false);
  if (!available) return null;

  if (compact) {
    return (
      <button
        type="button"
        className="icon-btn install-compact"
        aria-label="Install SimplyHR app"
        title="Install app"
        onClick={() => void showInstallPrompt()}
      >
        <Smartphone size={19} />
      </button>
    );
  }

  return (
    <button type="button" className="side-install" onClick={() => void showInstallPrompt()}>
      <Smartphone size={17} />
      <span>Install app</span>
      <span className="side-install-tag">PWA</span>
    </button>
  );
}
