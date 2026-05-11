'use client';

import { useState } from 'react';
import {
  entityTypeLabels,
  reviewStatusLabels,
  type ISA95Entity,
  type ReviewStatus,
} from '@/lib/isa95-types';

interface ModelEditorProps {
  entities: ISA95Entity[];
  onUpdate: (entity: ISA95Entity) => void;
  onApprove: (entityId: string) => void;
  onReject: (entityId: string) => void;
}

const confidenceColor = (c: number) => {
  if (c >= 0.7) return 'bg-brand-green';
  if (c >= 0.4) return 'bg-brand-yellow';
  return 'bg-semantic-error';
};

export default function ModelEditor({
  entities,
  onUpdate,
  onApprove,
  onReject,
}: ModelEditorProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<ISA95Entity>>({});

  const startEdit = (entity: ISA95Entity) => {
    setEditingId(entity.id);
    setEditForm({ ...entity });
  };

  const saveEdit = () => {
    if (!editingId || !editForm.name) return;
    const original = entities.find((e) => e.id === editingId);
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

  const entityMap = new Map(entities.map((e) => [e.id, e]));

  const getParentName = (parentId?: string) => {
    if (!parentId) return '—';
    const parent = entityMap.get(parentId);
    return parent
      ? `${parent.name} (${parent.equipmentId || '无位号'})`
      : parentId;
  };

  const entityTypeStyle = (type: string) => {
    switch (type) {
      case 'UNIT':
        return 'bg-card-tint-lavender text-brand-purple-800';
      case 'EQUIPMENT_MODULE':
        return 'bg-card-tint-sky text-link-blue';
      case 'CONTROL_MODULE':
        return 'bg-card-tint-mint text-brand-green';
      default:
        return 'bg-card-tint-gray text-slate';
    }
  };

  return (
    <div className="space-y-4">
      {entities.length === 0 && (
        <div className="text-center py-16 bg-surface rounded-md">
          <p className="text-body-md text-slate">暂无实体</p>
          <p className="text-body-sm text-steel mt-1">
            上传文档并运行提取后将显示 ISA-95 实体
          </p>
        </div>
      )}

      {entities.map((entity) => {
        const isEditing = editingId === entity.id;

        const cardBorderStyle =
          entity.reviewStatus === 'PENDING' && entity.confidence < 0.7
            ? 'border-brand-yellow bg-card-tint-yellow/30'
            : entity.reviewStatus === 'APPROVED'
              ? 'border-hairline-soft bg-card-tint-mint/30'
              : entity.reviewStatus === 'REJECTED'
                ? 'border-hairline-soft bg-card-tint-rose/30'
                : 'border-hairline bg-canvas';

        return (
          <div
            key={entity.id}
            className={`border rounded-md p-5 transition-all ${cardBorderStyle}`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <span
                  className={`px-2 py-1 rounded-sm text-caption-bold ${entityTypeStyle(entity.entityType)}`}
                >
                  {entityTypeLabels[entity.entityType]}
                </span>
                {entity.equipmentId && (
                  <span className="font-mono text-body-sm text-slate">
                    {entity.equipmentId}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-12 h-1.5 bg-hairline rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${confidenceColor(entity.confidence)}`}
                      style={{ width: `${entity.confidence * 100}%` }}
                    />
                  </div>
                  <span className="text-body-sm text-slate">
                    {Math.round(entity.confidence * 100)}%
                  </span>
                </div>
                <span
                  className={`text-caption-bold rounded-full px-2 py-0.5 ${
                    entity.reviewStatus === 'APPROVED'
                      ? 'bg-card-tint-mint text-brand-green'
                      : entity.reviewStatus === 'REJECTED'
                        ? 'bg-card-tint-rose text-semantic-error'
                        : entity.reviewStatus === 'MODIFIED'
                          ? 'bg-card-tint-sky text-link-blue'
                          : 'bg-card-tint-gray text-slate'
                  }`}
                >
                  {reviewStatusLabels[entity.reviewStatus]}
                </span>
              </div>
            </div>

            {isEditing ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-caption-bold text-slate mb-1">
                      名称
                    </label>
                    <input
                      type="text"
                      value={editForm.name || ''}
                      onChange={(e) =>
                        setEditForm({ ...editForm, name: e.target.value })
                      }
                      className="text-input w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-caption-bold text-slate mb-1">
                      位号
                    </label>
                    <input
                      type="text"
                      value={(editForm.equipmentId as string) || ''}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          equipmentId: e.target.value,
                        })
                      }
                      className="text-input w-full"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-caption-bold text-slate mb-1">
                    属性 (JSON)
                  </label>
                  <textarea
                    value={JSON.stringify(editForm.attributes || {}, null, 2)}
                    onChange={(e) => {
                      try {
                        setEditForm({
                          ...editForm,
                          attributes: JSON.parse(e.target.value),
                        });
                      } catch {
                        /* ignore invalid JSON while typing */
                      }
                    }}
                    rows={4}
                    className="text-input w-full font-mono"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={saveEdit}
                    className="btn-primary text-button-md"
                  >
                    保存
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="btn-secondary text-button-md"
                  >
                    取消
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h3 className="text-body-sm-medium text-ink mb-2">
                  {entity.name}
                </h3>
                {entity.parentId && (
                  <p className="text-body-sm text-slate mb-2">
                    父节点: {getParentName(entity.parentId)}
                  </p>
                )}
                {Object.keys(entity.attributes).length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {Object.entries(entity.attributes)
                      .filter(([, value]) => Boolean(value))
                      .map(([key, value]) => (
                        <span
                          key={key}
                          className="px-2 py-1 bg-surface text-slate rounded-sm text-body-sm"
                        >
                          {key}: {String(value)}
                        </span>
                      ))}
                  </div>
                )}
                <div className="flex gap-4">
                  <button
                    onClick={() => startEdit(entity)}
                    className="text-body-sm-medium text-link-blue hover:text-link-blue-pressed transition-colors"
                  >
                    编辑
                  </button>
                  {entity.reviewStatus !== 'APPROVED' && (
                    <button
                      onClick={() => onApprove(entity.id)}
                      className="text-body-sm-medium text-brand-green hover:opacity-80 transition-opacity"
                    >
                      确认
                    </button>
                  )}
                  {entity.reviewStatus !== 'REJECTED' && (
                    <button
                      onClick={() => onReject(entity.id)}
                      className="text-body-sm-medium text-semantic-error hover:opacity-80 transition-opacity"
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
