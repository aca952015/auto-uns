'use client';

import { useEffect, useState, useCallback } from 'react';

interface KnowledgeStats {
  totalEntries: number;
  documentCoverage: number;
  byType: Record<string, number>;
}

interface SearchResult {
  id: string;
  entryType: string;
  content: string;
  metadata: Record<string, any>;
  similarity: number;
}

export default function KnowledgePage() {
  const [stats, setStats] = useState<KnowledgeStats | null>(null);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/knowledge')
      .then((res) => res.json())
      .then((data) => {
        setStats(data);
        setLoading(false);
      })
      .catch(() => {
        setStats({ totalEntries: 0, documentCoverage: 0, byType: {} });
        setLoading(false);
      });
  }, []);

  const handleSearch = useCallback(async () => {
    if (!query.trim()) return;
    setSearching(true);
    try {
      const res = await fetch('/api/ai/knowledge/retrieve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, k: 8 }),
      });
      const data = await res.json();
      setResults(data.results || []);
    } catch (err) {
      console.error('Search failed:', err);
    } finally {
      setSearching(false);
    }
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  if (loading) {
    return (
      <div className="p-8 max-w-container mx-auto animate-pulse space-y-6">
        <div className="h-8 bg-gray-200 rounded w-1/4" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-gray-200 rounded" />
          ))}
        </div>
      </div>
    );
  }

  const typeLabels: Record<string, string> = {
    DOCUMENT_CHUNK: '文档片段',
    ENTITY: '实体',
    CORRECTION: '修正记录',
  };

  return (
    <div className="p-8 max-w-container mx-auto">
      <div className="mb-8">
        <h1 className="text-heading-2">知识库</h1>
        <p className="text-body-md text-slate mt-1">
          积累历史提取结果与人工修正，通过语义检索增强新文档提取质量
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="card-base bg-card-tint-mint">
          <p className="text-caption-bold text-slate uppercase">总条目数</p>
          <p className="text-display-sm text-ink mt-1">{stats?.totalEntries || 0}</p>
        </div>
        <div className="card-base bg-card-tint-lavender">
          <p className="text-caption-bold text-slate uppercase">已索引文档</p>
          <p className="text-display-sm text-ink mt-1">{stats?.documentCoverage || 0}</p>
        </div>
        <div className="card-base bg-card-tint-peach">
          <p className="text-caption-bold text-slate uppercase">修正记录</p>
          <p className="text-display-sm text-ink mt-1">
            {stats?.byType?.CORRECTION || 0}
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="mb-8">
        <label className="block text-body-sm-medium text-ink mb-2">语义检索</label>
        <div className="flex gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入关键词或文档片段，检索相似历史提取..."
            className="text-input flex-1"
          />
          <button
            onClick={handleSearch}
            disabled={searching || !query.trim()}
            className="btn-primary disabled:opacity-50"
          >
            {searching ? '检索中...' : '检索'}
          </button>
        </div>
      </div>

      {/* Results */}
      {results.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-heading-5">检索结果 ({results.length})</h2>
          {results.map((r) => (
            <div
              key={r.id}
              className="card-base border-l-4 border-l-brand-purple"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="badge-tag-purple">{typeLabels[r.entryType] || r.entryType}</span>
                <span className="text-caption text-steel">相似度 {(r.similarity * 100).toFixed(1)}%</span>
              </div>
              <p className="text-body-sm text-ink whitespace-pre-wrap">{r.content}</p>
              {r.metadata && Object.keys(r.metadata).length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {Object.entries(r.metadata).map(([k, v]) => (
                    <span key={k} className="text-caption text-steel bg-canvas rounded px-1.5 py-0.5">
                      {k}: {String(v)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {results.length === 0 && query && !searching && (
        <div className="text-center py-12 text-body-md text-steel">
          未找到相似记录。尝试上传更多文档以丰富知识库。
        </div>
      )}
    </div>
  );
}
