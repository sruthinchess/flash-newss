'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  Globe,
  Linkedin,
  Menu,
  Moon,
  Rss,
  Search,
  Share2,
  Sun,
  X,
} from 'lucide-react';
import { CATEGORIES, PUBLICATION } from '@/lib/site-constants';
import { useTheme } from './ThemeProvider';
import { BrandLogo } from './BrandLogo';
import { triggerCookiePreferencesModal } from './CookieConsentNotice';
import type { SearchIndexItem } from './ReaderAccountModal';

interface SiteShellProps {
  children: React.ReactNode;
  searchItems?: SearchIndexItem[];
}

export function SiteShell({ children, searchItems = [] }: SiteShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [loadedSearchItems, setLoadedSearchItems] = useState<SearchIndexItem[]>(searchItems);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const searchFetchStartedRef = useRef(searchItems.length > 0);

  const ensureSearchIndex = useCallback(() => {
    if (searchFetchStartedRef.current) return;
    searchFetchStartedRef.current = true;
    fetch('/api/search')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SearchIndexItem[] | null) => {
        if (Array.isArray(data) && data.length > 0) {
          setLoadedSearchItems(data);
        }
      })
      .catch(() => {
        searchFetchStartedRef.current = false;
      });
  }, []);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return loadedSearchItems
      .filter((item) => {
        const hay = [
          item.title,
          item.deck ?? '',
          item.categoryName,
          item.subcategoryName,
          item.location,
          ...item.tags,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 6);
  }, [loadedSearchItems, searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchSuggestions.length > 0) {
      setSearchFocused(false);
      setSearchQuery('');
      router.push(`/article/${searchSuggestions[0].slug}`);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900 transition-colors dark:bg-[#0B0F17] dark:text-slate-100">
      {/* Sticky Editorial Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/[0.98] dark:border-slate-800 dark:bg-[#0B0F17]/[0.98]">
        {/* Top Masthead Bar */}
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          {/* Left: Mobile Menu + Brand Logo */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                ensureSearchIndex();
                setMobileMenuOpen(true);
              }}
              aria-label="Open navigation menu"
              data-testid="mobile-menu-button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition-colors hover:bg-slate-100 lg:hidden dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <Link
              href="/"
              aria-label="Flash Newss home"
              className="flex min-h-[44px] items-center whitespace-nowrap"
            >
              <BrandLogo variant="header" />
            </Link>
          </div>

          {/* Center: Live Search Bar with Instant Suggestions (Desktop) */}
          <div
            ref={searchContainerRef}
            className="relative hidden max-w-md flex-1 md:block"
          >
            <form onSubmit={handleSearchSubmit} role="search">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                data-testid="header-search-input"
                value={searchQuery}
                onFocus={() => {
                  ensureSearchIndex();
                  setSearchFocused(true);
                }}
                onChange={(e) => {
                  ensureSearchIndex();
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setSearchFocused(false);
                }}
                placeholder="Search news, AI, India, Hyderabad, topics..."
                aria-label="Search Flash Newss articles"
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-[#C8102E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C8102E]/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:bg-slate-950"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </form>

            {/* Live Search Suggestions Dropdown */}
            {searchFocused && searchQuery.trim().length > 0 && (
              <div
                data-testid="search-suggestions-dropdown"
                className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-[#111827]"
              >
                {searchSuggestions.length === 0 ? (
                  <div className="p-4 text-xs text-slate-500 dark:text-slate-400">
                    No matching reports for &ldquo;{searchQuery.trim()}&rdquo;. Try searching by city, category, or topic.
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {searchSuggestions.map((item) => (
                      <li key={item.slug}>
                        <Link
                          href={`/article/${item.slug}`}
                          onClick={() => {
                            setSearchFocused(false);
                            setSearchQuery('');
                          }}
                          className="flex items-start justify-between gap-3 px-4 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70"
                        >
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#F87171]">
                              {item.categoryName} · {item.location}
                            </span>
                            <p className="mt-0.5 truncate text-sm font-bold text-slate-950 dark:text-white">
                              {item.title}
                            </p>
                          </div>
                          <ArrowUpRight
                            className="mt-1 h-4 w-4 shrink-0 text-slate-400"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Right: Theme Toggle */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              data-testid="theme-toggle"
              aria-label={
                theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-500"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Primary Section Navigation Bar */}
        <nav
          aria-label="Primary sections"
          className="border-t border-slate-100 bg-white dark:border-slate-800/80 dark:bg-[#0B0F17]"
        >
          <div className="no-scrollbar mx-auto flex max-w-7xl items-center gap-0.5 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
            <Link
              href="/"
              className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                pathname === '/'
                  ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              Home
            </Link>
            <Link
              href="/#latest"
              className="inline-flex min-h-[30px] shrink-0 items-center whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              Latest
            </Link>

            <span
              aria-hidden="true"
              className="mx-1 h-4 w-px shrink-0 bg-slate-200 dark:bg-slate-800"
            />

            {CATEGORIES.map((cat) => {
              const active = pathname.startsWith(`/category/${cat.slug}`);
              const navLabel =
                cat.slug === 'artificial-intelligence'
                  ? 'AI'
                  : cat.slug === 'world'
                    ? 'World'
                    : cat.slug === 'india'
                      ? 'India'
                      : cat.slug === 'telangana'
                        ? 'Telangana'
                        : cat.slug === 'education'
                          ? 'Education'
                          : cat.slug === 'health'
                            ? 'Health'
                            : cat.slug === 'automotive'
                              ? 'Auto & EVs'
                              : cat.slug === 'finance'
                                ? 'Finance'
                                : cat.name;
              return (
                <Link
                  key={cat.slug}
                  href={`/category/${cat.slug}`}
                  className={`inline-flex min-h-[30px] shrink-0 items-center whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
                >
                  {navLabel}
                </Link>
              );
            })}

            <Link
              href="/stories"
              className={`inline-flex min-h-[30px] shrink-0 items-center whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                pathname === '/stories'
                  ? 'bg-[#B91C1C] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              Stories
            </Link>
            <Link
              href="/#daily-engagement"
              className="inline-flex min-h-[30px] shrink-0 items-center whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              Polls
            </Link>
            <Link
              href="/smartphones"
              className={`inline-flex min-h-[30px] shrink-0 items-center whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                pathname === '/smartphones'
                  ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              Smartphones
            </Link>
            <Link
              href="/topics"
              className={`inline-flex min-h-[30px] shrink-0 items-center whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                pathname === '/topics'
                  ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              Topics
            </Link>
            <Link
              href="/archive"
              className={`inline-flex min-h-[30px] shrink-0 items-center whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                pathname === '/archive'
                  ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              Archive
            </Link>
          </div>
        </nav>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="animate-fade-in fixed inset-0 z-50 flex bg-slate-950/60 backdrop-blur-[2px] lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="animate-slide-in-left flex h-full w-80 max-w-[85vw] flex-col bg-white shadow-2xl dark:bg-[#0F1522]">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Flash Newss home"
                  className="inline-flex min-h-[40px] items-center"
                >
                  <BrandLogo variant="drawer" />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close mobile menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {/* Mobile Search */}
              <div className="border-b border-slate-200 p-4 dark:border-slate-800">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onFocus={ensureSearchIndex}
                    onChange={(e) => {
                      ensureSearchIndex();
                      setSearchQuery(e.target.value);
                    }}
                    placeholder="Search reports..."
                    aria-label="Search reports on mobile"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                {searchSuggestions.length > 0 && (
                  <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                    {searchSuggestions.slice(0, 4).map((item) => (
                      <li key={item.slug}>
                        <Link
                          href={`/article/${item.slug}`}
                          onClick={() => {
                            setMobileMenuOpen(false);
                            setSearchQuery('');
                          }}
                          className="block px-3 py-2 text-xs font-medium text-slate-800 hover:text-[#C8102E] dark:text-slate-200"
                        >
                          {item.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex-1 space-y-1 overflow-y-auto px-4 py-4">
                <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  News Desks
                </p>
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  Home
                </Link>
                {CATEGORIES.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/category/${cat.slug}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-[#C8102E] dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {cat.name}
                  </Link>
                ))}
                <Link
                  href="/stories"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-semibold text-[#B91C1C] hover:bg-slate-100 dark:text-[#F87171] dark:hover:bg-slate-800"
                >
                  Vertical News Stories
                </Link>
                <Link
                  href="/#daily-engagement"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-[#C8102E] dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Daily Polls &amp; Quiz
                </Link>
                <Link
                  href="/smartphones"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-[#C8102E] dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Smartphones Hub
                </Link>
                <Link
                  href="/authors"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Authors &amp; Masthead
                </Link>
                <Link
                  href="/topics"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Topics Directory
                </Link>
              </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1">{children}</div>

      {/* Premium International Media Footer */}
      <footer className="cv-auto mt-16 border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C13]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
            {/* Brand Column */}
            <div className="lg:col-span-4">
              <Link href="/" aria-label="Flash Newss home" className="inline-flex items-center">
                <BrandLogo variant="footer" />
              </Link>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {PUBLICATION.description}
              </p>

              {/* Social Links */}
              <div className="mt-5 flex items-center gap-2">
                <a
                  href="https://twitter.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Flash Newss on X Twitter"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-[#C8102E] hover:text-[#C8102E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="https://www.linkedin.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Flash Newss on LinkedIn"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-[#0A66C2] hover:text-[#0A66C2] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  <Linkedin className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="/feed.xml"
                  aria-label="Flash Newss RSS Feed"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-[#C8102E] hover:text-[#C8102E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  <Rss className="h-4 w-4" aria-hidden="true" />
                </a>
                <Link
                  href="/topics"
                  aria-label="Topics Directory"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-[#C8102E] hover:text-[#C8102E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  <Globe className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Sections Grid */}
            <div className="lg:col-span-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-950 dark:text-white">
                Sections
              </h2>
              <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                {CATEGORIES.map((cat) => (
                  <li key={cat.slug}>
                    <Link
                      href={`/category/${cat.slug}`}
                      className="inline-flex h-8 items-center py-1 text-slate-700 transition-colors hover:text-[#B91C1C] dark:text-slate-300 dark:hover:text-[#F87171]"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/smartphones"
                    className="inline-flex h-8 items-center py-1 font-semibold text-slate-800 transition-colors hover:text-[#B91C1C] dark:text-slate-200 dark:hover:text-[#F87171]"
                  >
                    Smartphones Hub
                  </Link>
                </li>
              </ul>
            </div>

            {/* Newsroom & Legal */}
            <div className="lg:col-span-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-950 dark:text-white">
                Company &amp; Standards
              </h2>
              <ul className="mt-4 space-y-1.5 text-sm">
                <li>
                  <Link
                    href="/about"
                    className="inline-flex h-7 items-center py-0.5 text-slate-700 transition-colors hover:text-[#B91C1C] dark:text-slate-300 dark:hover:text-[#F87171]"
                  >
                    About Us
                  </Link>
                </li>
                <li>
                  <Link
                    href="/contact"
                    className="inline-flex h-7 items-center py-0.5 text-slate-700 transition-colors hover:text-[#B91C1C] dark:text-slate-300 dark:hover:text-[#F87171]"
                  >
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link
                    href="/editorial-policy"
                    className="inline-flex h-7 items-center py-0.5 text-slate-700 transition-colors hover:text-[#B91C1C] dark:text-slate-300 dark:hover:text-[#F87171]"
                  >
                    Editorial Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/fact-checking-policy"
                    className="inline-flex h-7 items-center py-0.5 text-slate-700 transition-colors hover:text-[#B91C1C] dark:text-slate-300 dark:hover:text-[#F87171]"
                  >
                    Fact-Checking Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/corrections-policy"
                    className="inline-flex h-7 items-center py-0.5 text-slate-700 transition-colors hover:text-[#B91C1C] dark:text-slate-300 dark:hover:text-[#F87171]"
                  >
                    Corrections Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/ownership-funding"
                    className="inline-flex h-7 items-center py-0.5 text-slate-700 transition-colors hover:text-[#B91C1C] dark:text-slate-300 dark:hover:text-[#F87171]"
                  >
                    Ownership &amp; Funding
                  </Link>
                </li>
                <li>
                  <Link
                    href="/privacy"
                    className="inline-flex h-7 items-center py-0.5 text-slate-700 transition-colors hover:text-[#B91C1C] dark:text-slate-300 dark:hover:text-[#F87171]"
                  >
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/cookie-policy"
                    className="inline-flex h-7 items-center py-0.5 text-slate-700 transition-colors hover:text-[#B91C1C] dark:text-slate-300 dark:hover:text-[#F87171]"
                  >
                    Cookie Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terms"
                    className="inline-flex h-7 items-center py-0.5 text-slate-700 transition-colors hover:text-[#B91C1C] dark:text-slate-300 dark:hover:text-[#F87171]"
                  >
                    Terms and Conditions
                  </Link>
                </li>
                <li>
                  <Link
                    href="/disclaimer"
                    className="inline-flex h-7 items-center py-0.5 text-slate-700 transition-colors hover:text-[#B91C1C] dark:text-slate-300 dark:hover:text-[#F87171]"
                  >
                    Disclaimer &amp; Ads Disclosure
                  </Link>
                </li>
                <li>
                  <Link
                    href="/authors"
                    className="inline-flex h-7 items-center py-0.5 text-slate-700 transition-colors hover:text-[#B91C1C] dark:text-slate-300 dark:hover:text-[#F87171]"
                  >
                    Authors &amp; Masthead
                  </Link>
                </li>
                <li>
                  <Link
                    href="/archive"
                    className="inline-flex h-7 items-center py-0.5 font-semibold text-[#B91C1C] transition-colors hover:underline dark:text-[#F87171]"
                  >
                    News Archive
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-600 sm:flex-row sm:items-center dark:border-slate-800 dark:text-slate-300">
            <p>
              © {new Date().getUTCFullYear()} {PUBLICATION.legalName}. All rights reserved.
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <Link
                href="/archive"
                className="inline-flex h-8 items-center px-2 py-1.5 font-semibold text-slate-700 hover:text-[#C8102E] dark:text-slate-200"
              >
                Archive
              </Link>
              <button
                type="button"
                onClick={triggerCookiePreferencesModal}
                className="inline-flex h-8 cursor-pointer items-center px-2 py-1.5 hover:text-slate-900 dark:hover:text-white"
              >
                Cookie Preferences
              </button>
              <a
                href="/feed.xml"
                className="inline-flex h-8 items-center px-2 py-1.5 hover:text-slate-900 dark:hover:text-white"
              >
                RSS
              </a>
              <a
                href="/atom.xml"
                className="inline-flex h-8 items-center px-2 py-1.5 hover:text-slate-900 dark:hover:text-white"
              >
                Atom
              </a>
              <a
                href="/sitemap.xml"
                className="inline-flex h-8 items-center px-2 py-1.5 hover:text-slate-900 dark:hover:text-white"
              >
                XML Sitemap
              </a>
              <a
                href="/sitemap-index.xml"
                className="inline-flex h-8 items-center px-2 py-1.5 hover:text-slate-900 dark:hover:text-white"
              >
                Sitemap Index
              </a>
              <a
                href="/ads.txt"
                className="inline-flex h-8 items-center px-2 py-1.5 hover:text-slate-900 dark:hover:text-white"
              >
                ads.txt
              </a>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
