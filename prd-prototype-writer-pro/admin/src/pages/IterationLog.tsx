import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface TermCandidate {
  date: string;
  name: string;
  code: string;
  summary: string;
  source: string;
  count: string;
  status: string;
}

function parseTermCandidates(content: string): TermCandidate[] {
  const section = content.match(/## 术语候选[\s\S]*?(?=## 流程候选|$)/)?.[0] || '';
  const lines = section.split('\n').filter((l) => l.startsWith('|') && !l.includes('---') && !l.includes('名称'));
  return lines.map((line) => {
    const parts = line.split('|').map((p) => p.trim()).filter(Boolean);
    return {
      date: parts[0] || '',
      name: parts[1] || '',
      code: parts[2] || '',
      summary: parts[3] || '',
      source: parts[4] || '',
      count: parts[5] || '',
      status: parts[6] || '',
    };
  }).filter((t) => t.name);
}

export default function IterationLog() {
  const [content, setContent] = useState('');
  const [active, setActive] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [promoting, setPromoting] = useState<string | null>(null);

  const load = async () => {
    const [log, status] = await Promise.all([api.getCorrectionsLog(), api.getStatus()]);
    setContent(log.content);
    setActive(status.active);
  };

  useEffect(() => {
    load();
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await api.saveCorrectionsLog(content);
      setMsg('已保存');
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const promoteTerm = async (term: TermCandidate) => {
    if (!active) {
      alert('请先激活一个配置');
      return;
    }
    if (!confirm(`将「${term.name}」晋升到当前 Profile 术语表？`)) return;
    setPromoting(term.name);
    try {
      await api.promoteTerm(active, { name: term.name, code: term.code, summary: term.summary }, true);
      await load();
      setMsg(`「${term.name}」已晋升`);
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setPromoting(null);
    }
  };

  const candidates = parseTermCandidates(content);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">规范沉淀</h2>
          <p className="text-sm text-slate-500 mt-1">Skill 自我迭代的记录本（高级功能，日常使用可忽略）</p>
        </div>
        <button onClick={save} disabled={saving} className="px-3 py-2 text-sm bg-brand-600 text-white rounded-lg disabled:opacity-50">
          {saving ? '保存中…' : '保存'}
        </button>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-900 leading-relaxed">
        <p className="font-medium mb-2">这是什么？</p>
        <p>当你用 Agent 写 PRD 时，可能会纠正它的写法（比如「状态叫待审核，不要叫草稿」）或出现新的专业名词。Skill 会把这些记在本页对应的 <code className="bg-blue-100 px-1 rounded">corrections-log.md</code> 里。</p>
        <p className="mt-2">确认有价值的纠正 / 术语，可以「晋升」到当前配置的术语表，下次 Agent 就会按新口径写。大部分时候 Agent 会自动处理，你只需偶尔来看看有没有待晋升的术语。</p>
      </div>

      {msg && <p className="text-sm text-green-600">{msg}</p>}

      {candidates.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold mb-3">待晋升术语</h3>
          <div className="space-y-2">
            {candidates.map((t) => (
              <div key={t.name} className="flex items-center gap-3 text-sm border border-slate-100 rounded-lg px-3 py-2">
                <div className="flex-1">
                  <span className="font-medium">{t.name}</span>
                  {t.code && <span className="text-slate-500 ml-2">({t.code})</span>}
                  <p className="text-xs text-slate-500">{t.summary}</p>
                </div>
                <span className="text-xs text-slate-400">{t.status || '待晋升'}</span>
                {t.status !== '已晋升' && (
                  <button
                    onClick={() => promoteTerm(t)}
                    disabled={promoting === t.name}
                    className="text-xs px-2 py-1 bg-brand-50 text-brand-700 rounded disabled:opacity-50"
                  >
                    {promoting === t.name ? '晋升中…' : '晋升到当前配置'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold mb-3">完整记录（高级编辑）</h3>
        <textarea
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono"
          rows={24}
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
      </div>
    </div>
  );
}
