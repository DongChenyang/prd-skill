import type { HandoffConfig, InitProgress } from '@/lib/api';
import { HANDOFF_LABELS } from '@/lib/api';

export default function HandoffChecklist({ handoff, paths }: { handoff: HandoffConfig; paths?: { docs_dir?: string; prototype_dir?: string } }) {
  const docsDir = paths?.docs_dir || 'docs';
  const protoDir = paths?.prototype_dir || 'prototype';

  const items = [
    { key: 'prd', label: HANDOFF_LABELS.prd, path: `${docsDir}/PRD-*.md`, enabled: handoff.prd },
    { key: 'api_contract', label: HANDOFF_LABELS.api_contract, path: `${docsDir}/接口契约-*.md`, enabled: handoff.api_contract },
    { key: 'handoff_map', label: HANDOFF_LABELS.handoff_map, path: `${docsDir}/研发移交映射.md`, enabled: handoff.handoff_map },
    { key: 'prototype_mobile', label: HANDOFF_LABELS.prototype_mobile, path: `${protoDir}/demo/`, enabled: handoff.prototype_mobile },
    { key: 'prototype_admin', label: HANDOFF_LABELS.prototype_admin, path: `${protoDir}/admin/`, enabled: handoff.prototype_admin },
  ];

  return (
    <div className="space-y-2">
      <h3 className="font-semibold text-sm">Handoff 交付物清单</h3>
      {items.map((item) => (
        <div
          key={item.key}
          className={`flex items-center gap-3 px-3 py-2 rounded-lg border text-sm ${
            item.enabled ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-200 opacity-50'
          }`}
        >
          <span>{item.enabled ? '✓' : '○'}</span>
          <span className="font-medium">{item.label}</span>
          <code className="text-xs text-slate-500 ml-auto">{item.path}</code>
        </div>
      ))}
    </div>
  );
}

export function InitProgressBar({ progress }: { progress: InitProgress | Record<string, boolean> }) {
  const labels: Record<string, string> = { identity: '身份', business: '业务', prdTemplate: 'PRD模板', prototype: '原型' };
  return (
    <div className="flex gap-3 flex-wrap">
      {Object.entries(progress).map(([key, done]) => (
        <span
          key={key}
          className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full ${
            done ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'
          }`}
        >
          {done ? '✓' : '○'} {labels[key] || key}
        </span>
      ))}
    </div>
  );
}
