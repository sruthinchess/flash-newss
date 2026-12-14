'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  Bookmark,
  CheckCircle2,
  LogOut,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useReadingList } from './ReadingListProvider';

export interface SearchIndexItem {
  slug: string;
  title: string;
  deck?: string;
  category: string;
  categoryName: string;
  subcategoryName: string;
  location: string;
  datePublished: string;
  tags: string[];
}

export interface ReaderProfile {
  name: string;
  email: string;
  signedInAt: string;
}

const PROFILE_STORAGE_KEY = 'flash_newss_reader_profile_v1';

export function readStoredReaderProfile(): ReaderProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ReaderProfile>;
    if (typeof parsed.name === 'string' && typeof parsed.email === 'string') {
      return {
        name: parsed.name,
        email: parsed.email,
        signedInAt: parsed.signedInAt ?? new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

interface ReaderAccountModalProps {
  open: boolean;
  onClose: () => void;
  articles: SearchIndexItem[];
  profile: ReaderProfile | null;
  onProfileChange: (next: ReaderProfile | null) => void;
}

export function ReaderAccountModal({
  open,
  onClose,
  articles,
  profile,
  onProfileChange,
}: ReaderAccountModalProps) {
  const { savedSlugs, toggleSaved } = useReadingList();

  const [nameInput, setNameInput] = useState(profile?.name ?? '');
  const [emailInput, setEmailInput] = useState(profile?.email ?? '');
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const savedArticles = useMemo(() => {
    const map = new Map(articles.map((item) => [item.slug, item]));
    return savedSlugs
      .map((slug) => map.get(slug))
      .filter((item): item is SearchIndexItem => Boolean(item));
  }, [articles, savedSlugs]);

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nameInput.trim();
    const cleanEmail = emailInput.trim();
    if (cleanName.length < 2) {
      setFormError('Enter your name to create a reader profile.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setFormError('Enter a valid email address.');
      return;
    }

    const nextProfile: ReaderProfile = {
      name: cleanName,
      email: cleanEmail,
      signedInAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
    } catch {
      // ignore storage restriction
    }
    onProfileChange(nextProfile);
    setFormError(null);
    setStatusMessage('Signed in. Your bookmarks and reading desk are synced on this device.');
  };

  const handleSignOut = () => {
    try {
      window.localStorage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // ignore
    }
    onProfileChange(null);
    setStatusMessage('You have signed out of your reader profile.');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reader-account-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111827]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                  <User className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="reader-account-title"
                    className="font-serif text-lg font-semibold text-slate-950 dark:text-white"
                  >
                    {profile ? profile.name : 'Reader Account'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {profile
                      ? profile.email
                      : 'Sign in to manage your saved stories on this device'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close reader profile"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              {statusMessage && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{statusMessage}</span>
                </div>
              )}

              {!profile ? (
                <form onSubmit={handleSignIn} noValidate className="space-y-4">
                  <div>
                    <label
                      htmlFor="reader-name"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Full name
                    </label>
                    <input
                      id="reader-name"
                      type="text"
                      value={nameInput}
                      onChange={(e) => {
                        setNameInput(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder="e.g., Aarav Sharma"
                      className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reader-email"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Email address
                    </label>
                    <input
                      id="reader-email"
                      type="email"
                      value={emailInput}
                      onChange={(e) => {
                        setEmailInput(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder="reader@domain.com"
                      className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                  {formError && (
                    <p role="alert" className="text-xs font-medium text-[#C8102E]">
                      {formError}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="inline-flex min-h-[42px] w-full items-center justify-center rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#C8102E] dark:bg-white dark:text-slate-950 dark:hover:bg-[#C8102E] dark:hover:text-white"
                  >
                    Sign in to Flash Newss
                  </button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Active Reader Pass
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-950 dark:text-white">
                      {profile.name}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-[#C8102E] hover:text-[#C8102E] dark:border-slate-700 dark:text-slate-400"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Saved Bookmarks Section */}
              <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    <Bookmark className="h-3.5 w-3.5 text-[#C8102E]" aria-hidden="true" />
                    <span>Saved Stories ({savedArticles.length})</span>
                  </h3>
                </div>

                {savedArticles.length === 0 ? (
                  <p className="mt-3 rounded-lg border border-dashed border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    Bookmark any report across Flash Newss to build your personal reading queue.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
                    {savedArticles.map((article) => (
                      <li
                        key={article.slug}
                        className="flex items-start justify-between gap-3 py-3 first:pt-1"
                      >
                        <div className="min-w-0">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C8102E]">
                            {article.categoryName}
                          </span>
                          <Link
                            href={`/article/${article.slug}`}
                            onClick={onClose}
                            className="mt-0.5 block font-serif text-sm font-semibold leading-snug text-slate-900 hover:text-[#C8102E] dark:text-slate-100"
                          >
                            {article.title}
                          </Link>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <Link
                            href={`/article/${article.slug}`}
                            onClick={onClose}
                            aria-label={`Read ${article.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleSaved(article.slug)}
                            aria-label={`Remove ${article.title} from bookmarks`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-[#C8102E] dark:hover:bg-red-950/40"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
