import React, { useMemo, useRef, useState } from 'react';
import { Plus, Upload, Play, Trash2, Edit3, BookOpen, X } from 'lucide-react';
import type { PracticePage, TypingSession } from '../types';

interface PagesLibraryProps {
  pages: PracticePage[];
  sessions: TypingSession[];
  onStartPage: (page: PracticePage) => void;
  onSaveCustomPage: (page: Partial<PracticePage> & { title: string; content: string }) => Promise<void>;
  onDeleteCustomPage: (dbId: number) => Promise<void>;
}

export const PagesLibrary: React.FC<PagesLibraryProps> = ({
  pages,
  sessions,
  onStartPage,
  onSaveCustomPage,
  onDeleteCustomPage,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingPage, setEditingPage] = useState<PracticePage | null>(null);
  const [title, setTitle] = useState<string>('');
  const [category, setCategory] = useState<string>('Custom');
  const [content, setContent] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    pages.forEach((p) => set.add(p.category || 'Custom'));
    return Array.from(set);
  }, [pages]);

  const pageStats = useMemo(() => {
    const map = new Map<string, { bestWpm: number; count: number }>();
    for (const s of sessions) {
      if (s.mode === 'page' && s.textTitle) {
        const prev = map.get(s.textTitle) || { bestWpm: 0, count: 0 };
        map.set(s.textTitle, {
          bestWpm: Math.max(prev.bestWpm, s.wpm),
          count: prev.count + 1,
        });
      }
    }
    return map;
  }, [sessions]);

  const filtered = useMemo(() => {
    if (categoryFilter === 'All') return pages;
    return pages.filter((p) => (p.category || 'Custom') === categoryFilter);
  }, [categoryFilter, pages]);

  const openCreate = () => {
    setEditingPage(null);
    setTitle('');
    setCategory('Custom');
    setContent('');
    setIsModalOpen(true);
  };

  const openEdit = (page: PracticePage) => {
    setEditingPage(page);
    setTitle(page.title);
    setCategory(page.category || 'Custom');
    setContent(page.content);
    setIsModalOpen(true);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const cleanedTitle = file.name.replace(/\.(txt|md)$/i, '').replace(/[_-]+/g, ' ');
    setEditingPage(null);
    setTitle(cleanedTitle);
    setCategory('Imported');
    setContent(text.trim());
    setIsModalOpen(true);
    e.target.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      await onSaveCustomPage({
        dbId: editingPage?.dbId,
        title: title.trim(),
        category: category.trim() || 'Custom',
        content: content.trim(),
      });
      setIsModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-screen h-full overflow-y-auto px-6 py-5">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 pb-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Page Practice Library
            </h1>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Long-form multi-paragraph passages, or paste and import your own .txt / .md pages
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <Upload className="h-3.5 w-3.5" />
              Import .txt
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-slate-950 transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Plus className="h-3.5 w-3.5" />
              New Custom Page
            </button>
          </div>
        </div>

        {/* Category pills */}
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className="cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: categoryFilter === cat ? 'var(--accent-soft)' : 'var(--bg-surface)',
                borderColor: categoryFilter === cat ? 'transparent' : 'var(--border-subtle)',
                color: categoryFilter === cat ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Grid of pages */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((page) => {
            const stat = pageStats.get(page.title);
            const preview = page.content.replace(/\s+/g, ' ').slice(0, 155);

            return (
              <div
                key={page.id}
                className="page-panel flex flex-col justify-between rounded-2xl border p-5 transition-colors"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <div>
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <span
                      className="rounded-lg px-2 py-0.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor: page.isCustom ? 'rgba(16, 185, 129, 0.14)' : 'var(--accent-soft)',
                        color: page.isCustom ? 'var(--emerald)' : 'var(--accent)',
                      }}
                    >
                      {page.isCustom ? 'Custom' : page.category}
                    </span>
                    <span className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {page.wordCount} words · ~{Math.max(1, Math.round(page.wordCount / 55))}m
                    </span>
                  </div>

                  <h3 className="mb-2 text-base font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                    {page.title}
                  </h3>
                  <p className="mb-4 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {preview}{page.content.length > 155 ? '…' : ''}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {stat ? (
                      <>
                        Best <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{stat.bestWpm.toFixed(0)} WPM</span> · {stat.count}×
                      </>
                    ) : (
                      <span className="flex items-center gap-1">
                        <BookOpen className="h-3 w-3" /> Not practiced yet
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {page.isCustom && page.dbId && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEdit(page)}
                          className="cursor-pointer rounded-lg p-1.5 transition-colors hover:bg-slate-500/15"
                          style={{ color: 'var(--text-muted)' }}
                          title="Edit page"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomPage(page.dbId!)}
                          className="cursor-pointer rounded-lg p-1.5 text-rose-400 transition-colors hover:bg-rose-500/15"
                          title="Delete page"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onStartPage(page)}
                      className="flex cursor-pointer items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-950 transition-opacity hover:opacity-90"
                      style={{ backgroundColor: 'var(--accent)' }}
                    >
                      <Play className="h-3 w-3" />
                      Practice
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add/Edit modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => setIsModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-2xl flex-col gap-4 rounded-3xl border p-6 shadow-2xl"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                {editingPage ? 'Edit Custom Page' : 'Create Custom Page'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="cursor-pointer rounded-xl p-1.5"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Page Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Chapter 1 Notes"
                  className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Category
                </label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Custom"
                  className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Passage Text
                </label>
                <span className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {content.trim() ? content.trim().split(/\s+/).length : 0} words
                </span>
              </div>
              <textarea
                required
                rows={9}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste any article, book page, essay, or notes you want to practice typing..."
                className="w-full resize-none rounded-xl border p-3 text-sm leading-relaxed outline-none"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="cursor-pointer rounded-xl border px-4 py-2 text-xs font-semibold"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="cursor-pointer rounded-xl px-5 py-2 text-xs font-semibold text-slate-950"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                {saving ? 'Saving...' : 'Save to SQLite'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
