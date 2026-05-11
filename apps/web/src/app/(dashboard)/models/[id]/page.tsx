'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import ModelEditor from '@/components/model-editor';
import type { ISA95Entity } from '@/lib/isa95-types';

export default function ModelDetailPage() {
  const params = useParams();
  const modelId = params.id as string;

  const [entities, setEntities] = useState<ISA95Entity[]>([]);
  const [modelName, setModelName] = useState('');
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved'>('all');

  useEffect(() => {
    async function loadModel() {
      try {
        const res = await fetch(`/api/models/${modelId}`);
        if (!res.ok) throw new Error('Failed to load model');
        const data = await res.json();
        setModelName(data.name);
        setEntities(data.entities || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadModel();
  }, [modelId]);

  const filteredEntities = entities.filter(e => {
    if (filter === 'pending') return e.reviewStatus === 'PENDING';
    if (filter === 'approved') return e.reviewStatus === 'APPROVED';
    return true;
  });

  const pendingCount = entities.filter(e => e.reviewStatus === 'PENDING').length;
  const approvedCount = entities.filter(e => e.reviewStatus === 'APPROVED').length;

  async function handleUpdate(entity: ISA95Entity) {
    try {
      const res = await fetch(`/api/models/${modelId}/entities/${entity.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entity),
      });
      if (res.ok) {
        setEntities(prev => prev.map(e => e.id === entity.id ? entity : e));
      }
    } catch (err) {
      console.error('Update failed:', err);
    }
  }

  async function handleApprove(entityId: string) {
    await handleUpdate({ ...entities.find(e => e.id === entityId)!, reviewStatus: 'APPROVED' });
  }

  async function handleReject(entityId: string) {
    await handleUpdate({ ...entities.find(e => e.id === entityId)!, reviewStatus: 'REJECTED' });
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{modelName}</h1>
          <p className="text-sm text-gray-500 mt-1">
            共 {entities.length} 个实体 · 待审阅: {pendingCount} · 已确认: {approvedCount}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
              filter === 'all' ? 'bg-brand-100 text-brand-700' : 'bg-gray-100 text-gray-700'
            }`}
          >
            全部
          </button>
          <button
            onClick={() => setFilter('pending')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
              filter === 'pending' ? 'bg-warning-100 text-warning-700' : 'bg-gray-100 text-gray-700'
            }`}
          >
            待审阅
          </button>
          <button
            onClick={() => setFilter('approved')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
              filter === 'approved' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
            }`}
          >
            已确认
          </button>
        </div>
      </div>

      <ModelEditor
        entities={filteredEntities}
        onUpdate={handleUpdate}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    </div>
  );
}
