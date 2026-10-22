import type { HandoffConfig, ProfileYaml } from '@/lib/api';
import { HANDOFF_LABELS } from '@/lib/api';

interface Props {
  data: ProfileYaml;
  onChange: (data: ProfileYaml) => void;
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="rounded border-slate-300 text-brand-600" />
      <span className="text-sm">{label}</span>
    </label>
  );
}

export default function YamlForm({ data, onChange }: Props) {
  const update = (patch: Partial<ProfileYaml>) => onChange({ ...data, ...patch });
  const updateHandoff = (key: keyof HandoffConfig, value: boolean) =>
    update({ handoff: { ...data.handoff!, [key]: value } });
  const updatePaths = (key: string, value: string) => update({ paths: { ...data.paths, [key]: value } });
  const updateViewport = (key: string, value: string) => update({ viewport: { ...data.viewport, [key]: value } });

  const [mobileW, mobileH] = (data.viewport?.mobile || '390x780').split('x');
  const [adminW, adminH] = (data.viewport?.admin || '1440x900').split('x');

  return (
    <div className="space-y-6">
      <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-800">
        合并优先级：用户编辑 &gt; 当前 Profile &gt; defaults.yaml &gt; references 方法论
      </div>

      <section>
        <h3 className="font-semibold text-sm mb-3">基础信息</h3>
        <div className="grid grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs text-slate-500">配置名称</span>
            <input
              className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              value={data.display_name || data.配置名称 || ''}
              onChange={(e) => update({ display_name: e.target.value, 配置名称: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="text-xs text-slate-500">默认作者</span>
            <input
              className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              value={data.author_default || ''}
              onChange={(e) => update({ author_default: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="text-xs text-slate-500">语言</span>
            <input
              className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              value={data.locale || 'zh-CN'}
              onChange={(e) => update({ locale: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="text-xs text-slate-500">状态（固定兜底）</span>
            <input className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50" value="待审核" disabled />
          </label>
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-sm mb-3">Handoff 交付开关</h3>
        <div className="flex flex-wrap gap-4">
          {(Object.keys(HANDOFF_LABELS) as (keyof HandoffConfig)[]).map((key) => (
            <Toggle
              key={key}
              label={HANDOFF_LABELS[key]}
              checked={data.handoff?.[key] ?? true}
              onChange={(v) => updateHandoff(key, v)}
            />
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-sm mb-3">路径与布局</h3>
        <div className="grid grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs text-slate-500">文档目录</span>
            <input
              className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              value={data.paths?.docs_dir || 'docs'}
              onChange={(e) => updatePaths('docs_dir', e.target.value)}
            />
          </label>
          <label className="block">
            <span className="text-xs text-slate-500">原型目录</span>
            <input
              className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              value={data.paths?.prototype_dir || 'prototype'}
              onChange={(e) => updatePaths('prototype_dir', e.target.value)}
            />
          </label>
          <label className="block col-span-2">
            <span className="text-xs text-slate-500">版本布局</span>
            <select
              className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              value={data.layout?.versioning || 'flat_module'}
              onChange={(e) => update({ layout: { versioning: e.target.value } })}
            >
              <option value="flat_module">每需求一文件夹 (flat_module)</option>
              <option value="version_folder">最外层=版本 (version_folder)</option>
            </select>
          </label>
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-sm mb-3">视口</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className="text-xs text-slate-500">移动端</span>
            <div className="flex gap-2 mt-1">
              <input
                type="number"
                className="w-20 border border-slate-200 rounded-lg px-2 py-2 text-sm"
                value={mobileW}
                onChange={(e) => updateViewport('mobile', `${e.target.value}x${mobileH}`)}
              />
              <span className="self-center text-slate-400">×</span>
              <input
                type="number"
                className="w-20 border border-slate-200 rounded-lg px-2 py-2 text-sm"
                value={mobileH}
                onChange={(e) => updateViewport('mobile', `${mobileW}x${e.target.value}`)}
              />
            </div>
          </div>
          <div>
            <span className="text-xs text-slate-500">后台</span>
            <div className="flex gap-2 mt-1">
              <input
                type="number"
                className="w-20 border border-slate-200 rounded-lg px-2 py-2 text-sm"
                value={adminW}
                onChange={(e) => updateViewport('admin', `${e.target.value}x${adminH}`)}
              />
              <span className="self-center text-slate-400">×</span>
              <input
                type="number"
                className="w-20 border border-slate-200 rounded-lg px-2 py-2 text-sm"
                value={adminH}
                onChange={(e) => updateViewport('admin', `${adminW}x${e.target.value}`)}
              />
            </div>
          </div>
        </div>
      </section>

      {data.prd?.chapter_order && (
        <section>
          <h3 className="font-semibold text-sm mb-3">PRD 章节顺序</h3>
          <ul className="text-sm space-y-1">
            {data.prd.chapter_order.map((ch, i) => (
              <li key={i} className="flex items-center gap-2 bg-slate-50 px-2 py-1 rounded">
                <span className="text-slate-400 w-5">{i + 1}.</span>
                <span>{ch}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
