'use client';

import { useState } from 'react';
import { entityTypeLabels, reviewStatusLabels, type ISA95Entity, type EntityType, type ReviewStatus } from '@/lib/isa95-types';

interface ModelEditorProps {
  entities: ISA95Entity[];
  onUpdate: (entity: ISA95Entity) => void;
  onApprove: (entityId: string) => void;
  onReject: (entityId: string) => void;
}

const confidenceColor = (c: number) => {
  if (c >= 0.7) return 'bg-green-500';
  if (c >= 0.4) return 'bg-yellow-500';
  return 'bg-red-500';
};

export default function ModelEditor({ entities, onUpdate, onApprove, onReject }: ModelEditorProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<ISA95Entity>>({});

  const startEdit = (entity: ISA95Entity) => {
    setEditingId(entity.id);
    setEditForm({ ...entity });
  };

  const saveEdit = () => {
    if (!editingId || !editForm.name) return;
    const original = entities.find(e => e.id === editingId);
    if (!original) return;
    onUpdate({
      ...original,
      ...editForm,
      id: editingId,
      reviewStatus: 'MODIFIED' as ReviewStatus,
    } as ISA95Entity);
    setEditingId(null);
    setEditForm({});
  };

  const entityMap = new Map(entities.map(e => [e.id, e]));

  const getParentName = (parentId?: string) => {
    if (!parentId) return '—';
    const parent = entityMap.get(parentId);
    return parent ? `${parent.name} (${parent.equipmentId || '无位号'})` : parentId;
  };

  return (
    <div className="space-y-4">
      {entities.length === 0 && (
        <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-lg">
          <p>暂无实体</p>
          <p className="text-sm mt-1">上传文档并运行提取后将显示 ISA-95 实体</p>
        </div>
      )}

      {entities.map(entity => {
        const isEditing = editingId === entity.id;

        return (
          <div
            key={entity.id}
            className={`border rounded-lg p-4 transition-all ${
              entity.reviewStatus === 'PENDING' && entity.confidence < 0.7
                ? 'border-warning-300 bg-warning-50'
                : entity.reviewStatus === 'APPROVED'
                ? 'border-green-200 bg-green-50'
                : entity.reviewStatus === 'REJECTED'
                ? 'border-red-200 bg-red-50'
                : 'border-gray-200 bg-white'
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  entity.entityType === 'UNIT' ? 'bg-purple-100 text-purple-700' :
                  entity.entityType === 'EQUIPMENT_MODULE' ? 'bg-blue-100 text-blue-700' :
                  entity.entityType === 'CONTROL_MODULE' ? 'bg-teal-100 text-teal-700' :
                  'bg-gray-100 text-gray-700'
                }`}>
                  {entityTypeLabels[entity.entityType]}
                </span>
                {entity.equipmentId && (
                  <span className="font-mono text-sm text-gray-600">
                    {entity.equipmentId}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-12 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${confidenceColor(entity.confidence)}`}
                      style={{ width: `${entity.confidence * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500">
                    {Math.round(entity.confidence * 100)}%
                  </span>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                  entity.reviewStatus === 'APPROVED' ? 'bg-green-100 text-green-700' :
                  entity.reviewStatus === 'REJECTED' ? 'bg-red-100 text-red-700' :
                  entity.reviewStatus === 'MODIFIED' ? 'bg-blue-100 text-blue-700' :
                  'bg-gray-100 text-gray-700'
                }`}>
                  {reviewStatusLabels[entity.reviewStatus]}
                </span>
              </div>
            </div>

            {isEditing ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">名称</label>
                    <input
                      type="text"
                      value={editForm.name || ''}
                      onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">位号</label>
                    <input
                      type="text"
                      value={(editForm.equipmentId as string) || ''}
                      onChange={e => setEditForm({ ...editForm, equipmentId: e.target.value })}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">属性 (JSON)</label>
                  <textarea
                    value={JSON.stringify(editForm.attributes || {}, null, 2)}
                    onChange={e => {
                      try {
                        setEditForm({ ...editForm, attributes: JSON.parse(e.target.value) });
                      } catch { /* ignore invalid JSON while typing */ }
                    }}
                    rows={4}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm font-mono"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={saveEdit}
                    className="px-3 py-1.5 bg-brand-600 text-white rounded text-sm hover:bg-brand-700"
                  >
                    保存
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="px-3 py-1.5 bg-white text-gray-700 border border-gray-300 rounded text-sm hover:bg-gray-50"
                  >
                    取消
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h3 className="font-medium text-gray-900 mb-2">{entity.name}</h3>
                {entity.parentId && (
                  <p className="text-sm text-gray-500 mb-2">
                    父节点: {getParentName(entity.parentId)}
                  </p>
                )}
                {Object.keys(entity.attributes).length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {Object.entries(entity.attributes)
                      .filter(([, value]) => Boolean(value))
                      .map(([key, value]) => (
                        <span key={key} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                          {key}: {String(value)}
                        </span>
                      ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => startEdit(entity)}
                    className="text-sm text-brand-600 hover:text-brand-700 font-medium"
                  >
                    编辑
                  </button>
                  {entity.reviewStatus !== 'APPROVED' && (
                    <button
                      onClick={() => onApprove(entity.id)}
                      className="text-sm text-green-600 hover:text-green-700 font-medium"
                    >
                      确认
                    </button>
                  )}
                  {entity.reviewStatus !== 'REJECTED' && (
                    <button
                      onClick={() => onReject(entity.id)}
                      className="text-sm text-red-600 hover:text-red-700 font-medium"
                    >
                      拒绝
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
