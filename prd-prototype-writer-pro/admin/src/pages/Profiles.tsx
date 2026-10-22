import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, type ProfileMeta } from '@/lib/api';
import { InitProgressBar } from '@/components/HandoffChecklist';
import InitWizard from '@/components/InitWizard';

export default function Profiles() {
  const navigate = useNavigate();
  const location = useLocation();
  const [profiles, setProfiles] = useState<ProfileMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const showNew = location.pathname.endsWith('/new');

  const load = async () => {
    setLoading(true);
    try {
      setProfiles(await api.getProfiles());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDuplicate = async (name: string) => {
    const newName = prompt('新配置名称（中文）：');
    if (!newName) return;
    await api.duplicateProfile(name, newName);
    load();
  };

  const handleRename = async (name: string) => {
    const newName = prompt('新名称：', name);
    if (!newName || newName === name) return;
    await api.renameProfile(name, newName);
    load();
  };

  const handleDelete = async (name: string) => {
    if (!confirm(`确定删除配置「${name}」？此操作不可撤销。`)) return;
    try {
      await api.deleteProfile(name);
      load();
    } catch (e) {
      alert((e as Error).message);
    }
  };

  if (showNew) {
    return (
      <InitWizard
        onCancel={() => {
          navigate('/profiles');
        }}
      />
    );
  }

  if (loading) return <div className="text-slate-500">加载中…</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">配置列表</h2>
        <Link to="/profiles/new" className="px-3 py-2 text-sm bg-brand-600 text-white rounded-lg hover:bg-brand-700">
          + 新建配置
        </Link>
      </div>

      {profiles.length === 0 ? (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center">
          <p className="text-slate-600">还没有配置，点击「新建配置」开始初始化。</p>
          <Link to="/profiles/new" className="inline-block mt-4 px-4 py-2 text-sm bg-brand-600 text-white rounded-lg">
            新建配置
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {profiles.map((p) => (
            <div
              key={p.name}
              className={`bg-white rounded-xl border p-4 flex items-center gap-4 ${p.isActive ? 'border-brand-300' : 'border-slate-200'}`}
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-medium">{p.displayName}</h3>
                  {p.isActive && <span className="text-xs bg-brand-100 text-brand-700 px-2 py-0.5 rounded-full">激活</span>}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {p.authorDefault} · 术语 {p.termCount} 条 · {p.paths.docs_dir}/{p.paths.prototype_dir}
                </p>
                <div className="mt-2">
                  <InitProgressBar progress={p.initProgress} />
                </div>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                {!p.isActive && (
                  <button onClick={() => api.activateProfile(p.name).then(load)} className="text-xs px-2 py-1 bg-brand-50 text-brand-700 rounded">
                    激活
                  </button>
                )}
                <Link to={`/profiles/${encodeURIComponent(p.name)}/edit`} className="text-xs px-2 py-1 border border-slate-200 rounded">
                  编辑
                </Link>
                <button onClick={() => handleDuplicate(p.name)} className="text-xs px-2 py-1 border border-slate-200 rounded">
                  复制
                </button>
                <button onClick={() => handleRename(p.name)} className="text-xs px-2 py-1 border border-slate-200 rounded">
                  重命名
                </button>
                <button onClick={() => handleDelete(p.name)} className="text-xs px-2 py-1 text-red-600 border border-red-200 rounded">
                  删除
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
