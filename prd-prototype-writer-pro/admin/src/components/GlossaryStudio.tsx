import { useEffect, useState } from 'react';
import { api, type GlossaryData } from '@/lib/api';
import MermaidBlock from './MermaidBlock';
import FileUploadButton from './FileUploadButton';

interface Props {
  profileName: string;
}

function EditableTable<T extends Record<string, string>>({
  columns,
  rows,
  onChange,
  keys,
}: {
  columns: string[];
  rows: T[];
  keys: (keyof T)[];
  onChange: (rows: T[]) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c} className="border border-slate-200 bg-slate-50 px-2 py-1 text-left">
                {c}
              </th>
            ))}
            <th className="border border-slate-200 bg-slate-50 px-2 py-1 w-16">操作</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri}>
              {keys.map((k) => (
                <td key={String(k)} className="border border-slate-200 p-0">
                  <input
                    className="w-full px-2 py-1 text-sm border-0"
                    value={row[k]}
                    onChange={(e) => {
                      const next = [...rows];
                      next[ri] = { ...row, [k]: e.target.value };
                      onChange(next);
                    }}
                  />
                </td>
              ))}
              <td className="border border-slate-200 px-2 text-center">
                <button onClick={() => onChange(rows.filter((_, i) => i !== ri))} className="text-red-500 text-xs">
                  删
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button
        onClick={() => onChange([...rows, Object.fromEntries(keys.map((k) => [k, ''])) as T])}
        className="mt-2 text-xs text-brand-600"
      >
        + 添加行
      </button>
    </div>
  );
}

function isPlaceholder(row: { domain?: string; name?: string }) {
  return row.domain === '（待沉淀）' || row.name === '（待沉淀）';
}

function mergeGlossary(current: GlossaryData, uploaded: GlossaryData): GlossaryData {
  const domains = [...current.domains.filter((d) => !isPlaceholder(d))];
  for (const d of uploaded.domains) {
    if (!isPlaceholder(d) && d.domain && !domains.some((x) => x.domain === d.domain)) {
      domains.push(d);
    }
  }

  const terms = [...current.terms.filter((t) => !isPlaceholder(t))];
  for (const t of uploaded.terms) {
    if (!isPlaceholder(t) && t.name && !terms.some((x) => x.name === t.name)) {
      terms.push(t);
    }
  }

  return {
    ...current,
    domains: domains.length ? domains : current.domains,
    terms: terms.length ? terms : current.terms,
    mermaid: uploaded.mermaid.includes('flowchart') && !uploaded.mermaid.includes('start[开始] --> endNode[结束]') ? uploaded.mermaid : current.mermaid,
    flowDetail: uploaded.flowDetail !== '（待沉淀）' ? uploaded.flowDetail : current.flowDetail,
    docEco: uploaded.docEco.length ? uploaded.docEco : current.docEco,
  };
}

export default function GlossaryStudio({ profileName }: Props) {
  const [data, setData] = useState<GlossaryData | null>(null);
  const [mtime, setMtime] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const load = async () => {
    const res = await api.getGlossary(profileName);
    setData(res.data);
    setMtime(res.mtime);
  };

  useEffect(() => {
    load();
  }, [profileName]);

  const save = async () => {
    if (!data) return;
    setSaving(true);
    setMsg('');
    try {
      const res = await api.saveGlossary(profileName, data, mtime);
      setMtime(res.mtime);
      setMsg('已保存');
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (file: File) => {
    const content = await file.text();
    const { data: parsed } = await api.parseGlossary(content);
    if (!data) return;
    setData(mergeGlossary(data, parsed));
    setMsg(`已从「${file.name}」合并术语与流程，请确认后保存`);
  };

  if (!data) return <div className="text-slate-500">加载中…</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <FileUploadButton label="上传术语/流程文档" onFile={handleUpload} />
        <span className="text-xs text-slate-500">支持 domain-glossary.md 格式或含术语表的 Markdown，将合并到当前配置</span>
      </div>

      <section>
        <h3 className="font-semibold text-sm mb-2">§1 业务域地图</h3>
        <EditableTable
          columns={['域', '一句话', '详述文档']}
          keys={['domain', 'summary', 'docLink']}
          rows={data.domains}
          onChange={(domains) => setData({ ...data, domains })}
        />
      </section>

      <section>
        <h3 className="font-semibold text-sm mb-2">§2 核心名词表</h3>
        <EditableTable
          columns={['名称', '英文码', '一句话', '详见']}
          keys={['name', 'code', 'summary', 'detail']}
          rows={data.terms}
          onChange={(terms) => setData({ ...data, terms })}
        />
      </section>

      <section>
        <h3 className="font-semibold text-sm mb-2">§3 标准流程摘要</h3>
        <textarea
          className="w-full border rounded-lg px-3 py-2 text-sm font-mono mb-3"
          rows={6}
          value={data.mermaid}
          onChange={(e) => setData({ ...data, mermaid: e.target.value })}
          placeholder="Mermaid flowchart…"
        />
        <MermaidBlock chart={data.mermaid} className="mb-3 border rounded-lg p-4 bg-white" />
        <label className="block">
          <span className="text-xs text-slate-500">详述</span>
          <textarea className="mt-1 w-full border rounded-lg px-3 py-2 text-sm" rows={3} value={data.flowDetail} onChange={(e) => setData({ ...data, flowDetail: e.target.value })} />
        </label>
      </section>

      <section>
        <h3 className="font-semibold text-sm mb-2">§4 文档生态</h3>
        <EditableTable
          columns={['文档', '职责']}
          keys={['doc', 'responsibility']}
          rows={data.docEco}
          onChange={(docEco) => setData({ ...data, docEco })}
        />
      </section>

      <div className="flex items-center gap-3">
        <button onClick={save} disabled={saving} className="px-4 py-2 text-sm bg-brand-600 text-white rounded-lg disabled:opacity-50">
          {saving ? '保存中…' : '保存术语表'}
        </button>
        {msg && <span className={`text-sm ${msg.startsWith('CONFLICT') ? 'text-red-600' : 'text-green-600'}`}>{msg}</span>}
      </div>
    </div>
  );
}
