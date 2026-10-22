import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, HANDOFF_LABELS, type ProfileMeta } from '@/lib/api';
import { InitProgressBar } from '@/components/HandoffChecklist';
import AgentCommandPanel, { buildAgentCommands } from '@/components/AgentCommandPanel';

export default function Dashboard() {
  const [status, setStatus] = useState<{ version: string; activeProfile: ProfileMeta | null } | null>(null);
  const [profiles, setProfiles] = useState<ProfileMeta[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [s, p] = await Promise.all([api.getStatus(), api.getProfiles()]);
      setStatus(s);
      setProfiles(p.filter((x) => !x.isExample));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleQuickInit = async () => {
    if (!confirm('将创建并激活「默认产品配置」，是否继续？')) return;
    await api.quickDefault();
    load();
  };

  if (loading) return <div className="text-slate-500">加载中…</div>;

  const active = status?.activeProfile;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">总览</h2>
          <p className="text-sm text-slate-500 mt-1">Skill 版本 {status?.version}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleQuickInit} className="px-3 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50">
            快速初始化
          </button>
          <Link to="/profiles/new" className="px-3 py-2 text-sm bg-brand-600 text-white rounded-lg hover:bg-brand-700">
            + 新建配置
          </Link>
        </div>
      </div>

      {active ? (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-brand-600 font-medium">当前激活</p>
              <h3 className="text-lg font-bold mt-1">{active.displayName}</h3>
              <p className="text-sm text-slate-500 mt-1">作者：{active.authorDefault} · 术语 {active.termCount} 条</p>
            </div>
            <Link
              to={`/profiles/${encodeURIComponent(active.name)}/edit`}
              className="px-3 py-1.5 text-sm bg-brand-50 text-brand-700 rounded-lg hover:bg-brand-100"
            >
              编辑 Profile
            </Link>
          </div>
          <div className="mt-4">
            <p className="text-xs text-slate-500 mb-2">初始化完成度</p>
            <InitProgressBar progress={active.initProgress} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {(Object.entries(active.handoff) as [keyof typeof HANDOFF_LABELS, boolean][]).map(([k, v]) =>
              v ? (
                <span key={k} className="text-xs bg-slate-100 px-2 py-1 rounded">
                  {HANDOFF_LABELS[k]}
                </span>
              ) : null,
            )}
          </div>
          {!active.initProgress.prdTemplate || !active.initProgress.prototype ? (
            <Link to={`/profiles/${encodeURIComponent(active.name)}/edit`} className="inline-block mt-4 text-sm text-brand-600 hover:underline">
              进入配置编辑补全 →
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
          <h3 className="font-semibold text-amber-800">尚未初始化配置</h3>
          <p className="text-sm text-amber-700 mt-1">请先完成初始化，Agent 才会编写业务 PRD / 原型。</p>
          <div className="flex gap-2 mt-3">
            <button onClick={handleQuickInit} className="px-3 py-2 text-sm bg-amber-600 text-white rounded-lg">
              快速初始化（全默认）
            </button>
            <Link to="/profiles/new" className="px-3 py-2 text-sm border border-amber-300 rounded-lg text-amber-800">
              新建配置
            </Link>
          </div>
        </div>
      )}

      <div>
        <h3 className="font-semibold mb-3">配置列表</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {profiles.map((p) => (
            <div key={p.name} className={`bg-white rounded-xl border p-4 ${p.isActive ? 'border-brand-300 ring-1 ring-brand-100' : 'border-slate-200'}`}>
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-medium">{p.displayName}</h4>
                  <p className="text-xs text-slate-500 mt-1">{p.name}</p>
                </div>
                {p.isActive && <span className="text-xs bg-brand-100 text-brand-700 px-2 py-0.5 rounded-full">激活</span>}
              </div>
              <div className="mt-3 text-xs text-slate-500">
                视口 {p.viewport.mobile} / {p.viewport.admin}
              </div>
              <div className="mt-2">
                <InitProgressBar progress={p.initProgress} />
              </div>
              <div className="mt-3 flex gap-2">
                {!p.isActive && (
                  <button
                    onClick={async () => {
                      await api.activateProfile(p.name);
                      load();
                    }}
                    className="text-xs px-2 py-1 bg-brand-50 text-brand-700 rounded"
                  >
                    激活
                  </button>
                )}
                <Link to={`/profiles/${encodeURIComponent(p.name)}/edit`} className="text-xs px-2 py-1 border border-slate-200 rounded">
                  编辑
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {active && (
        <AgentCommandPanel
          commands={buildAgentCommands({ profileName: active.displayName, action: 'write_prd', moduleName: 'XXX' })}
        />
      )}
    </div>
  );
}
