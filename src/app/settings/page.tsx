'use client';

import Link from 'next/link';
import { ArrowLeft, Settings as SettingsIcon } from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="min-h-screen bg-primary-bg">
      {/* Header */}
      <div className="border-b border-border">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="p-2 rounded-lg hover:bg-secondary-bg text-text-secondary hover:text-text-primary transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="flex items-center gap-3">
              <SettingsIcon className="w-6 h-6 text-accent" />
              <h1 className="text-xl font-bold text-text-primary">Settings</h1>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="bg-secondary-bg rounded-xl p-8 border border-border">
          <p className="text-text-secondary text-center">
            Settings page coming soon...
          </p>
        </div>
      </div>
    </div>
  );
}
