'use client';

import { useMemo } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  Node,
  Edge,
  Handle,
  Position,
} from 'reactflow';
import 'reactflow/dist/style.css';
import type { ISA95Entity } from '@/lib/isa95-types';

interface GraphViewerProps {
  entities: ISA95Entity[];
}

const nodeColors: Record<string, string> = {
  ENTERPRISE: '#0c4a6e',
  SITE: '#0369a1',
  AREA: '#0284c7',
  UNIT: '#7c3aed',
  EQUIPMENT_MODULE: '#2563eb',
  CONTROL_MODULE: '#0d9488',
};

function CustomNode({ data }: { data: ISA95Entity }) {
  return (
    <div
      className="px-4 py-2 rounded-lg border-2 shadow-sm min-w-[140px]"
      style={{
        borderColor: nodeColors[data.entityType] || '#6b7280',
        backgroundColor: `${nodeColors[data.entityType]}10` || '#f9fafb',
      }}
    >
      <Handle type="target" position={Position.Top} className="w-2 h-2" />
      <div className="text-xs font-medium text-gray-500 mb-1">
        {data.equipmentId || data.entityType}
      </div>
      <div className="text-sm font-semibold text-gray-900 truncate">
        {data.name}
      </div>
      <Handle type="source" position={Position.Bottom} className="w-2 h-2" />
    </div>
  );
}

const nodeTypes = {
  isa95Node: CustomNode,
};

export default function GraphViewer({ entities }: GraphViewerProps) {
  const { nodes, edges } = useMemo(() => {
    const entityMap = new Map(entities.map(e => [e.id, e]));

    // Build tree structure for layout
    const rootNodes = entities.filter(e => !e.parentId);
    const childrenMap = new Map<string, ISA95Entity[]>();
    entities.forEach(e => {
      if (e.parentId) {
        const siblings = childrenMap.get(e.parentId) || [];
        siblings.push(e);
        childrenMap.set(e.parentId, siblings);
      }
    });

    const layoutNodes: Node[] = [];
    const layoutEdges: Edge[] = [];
    let yOffset = 0;

    function layoutTree(
      entity: ISA95Entity,
      x: number,
      y: number,
      level: number
    ): number {
      const node: Node = {
        id: entity.id,
        type: 'isa95Node',
        position: { x, y: y + yOffset },
        data: entity,
      };
      layoutNodes.push(node);

      const children = childrenMap.get(entity.id) || [];
      let childX = x - ((children.length - 1) * 180) / 2;
      let maxChildY = y + yOffset;

      children.forEach(child => {
        layoutEdges.push({
          id: `${entity.id}-${child.id}`,
          source: entity.id,
          target: child.id,
          type: 'smoothstep',
          animated: true,
          style: { stroke: nodeColors[entity.entityType] || '#9ca3af' },
        });

        const childY = layoutTree(child, childX, y + 120, level + 1);
        maxChildY = Math.max(maxChildY, childY);
        childX += 180;
      });

      return maxChildY;
    }

    let currentX = 0;
    rootNodes.forEach(root => {
      layoutTree(root, currentX, 0, 0);
      currentX += 400;
    });

    return { nodes: layoutNodes, edges: layoutEdges };
  }, [entities]);

  if (entities.length === 0) {
    return (
      <div className="flex items-center justify-center h-[500px] bg-gray-50 rounded-lg border border-gray-200">
        <p className="text-gray-500">暂无数据可可视化</p>
      </div>
    );
  }

  return (
    <div className="h-[600px] bg-white rounded-lg border border-gray-200 overflow-hidden">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-left"
      >
        <Background color="#e5e7eb" gap={16} />
        <Controls />
        <MiniMap
          nodeColor={(node) => nodeColors[node.data?.entityType] || '#9ca3af'}
          maskColor="rgba(255, 255, 255, 0.8)"
        />
      </ReactFlow>
    </div>
  );
}
