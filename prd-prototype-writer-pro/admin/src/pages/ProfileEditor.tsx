import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, copyToClipboard, type ProfileYaml } from '@/lib/api';
import YamlForm from '@/components/YamlForm';
import MarkdownEditor from '@/components/MarkdownEditor';
import GlossaryStudio from '@/components/GlossaryStudio';
import AgentCommandPanel, { buildAgentCommands } from '@/components/AgentCommandPanel';
import FileUploadButton, { TabHint } from '@/components/FileUploadButton';

const TABS = [
  { id: 'basic', label: '基础配置', file: null, hint: null },
  { id: 'role', label: '角色定位', file: 'role.md', hint: '定义 Agent 在本配置下的角色与协作口径。' },
  {
    id: 'prd-template',
    label: 'PRD 模板',
    file: 'prd-template.md',
    hint: 'PRD 正文的章节骨架与表头结构。可上传公司空白模板或现有 PRD（Agent 可进一步提取）。',
  },
  {
    id: 'prd-overrides',
    label: 'PRD 公司差异',
    file: 'prd-overrides.md',
    hint: '记录相对通用 PRD 规范的公司特殊约定：模板来源、强制章节、元信息列、口径差异等（不是写具体业务需求）。',
  },
  { id: 'prototype', label: '原型规范', file: 'prototype-overrides.md', hint: '视口、主色、导航方式、状态变体等原型约定。' },
  { id: 'glossary', label: '术语流程', file: null, hint: '行业术语与标准流程，Agent 写 PRD/原型时优先对齐此处口径。' },
] as const;

export default function ProfileEditor() {
  const { name } = useParams<{ name: string }>();
  const profileName = decodeURIComponent(name || '');
  const [tab, setTab] = useState('basic');
  const [yaml, setYaml] = useState<ProfileYaml | null>(null);
  const [yamlMtime, setYamlMtime] = useState(0);
  const [mdContent, setMdContent] = useState('');
  const [mdMtime, setMdMtime] = useState(0);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [importHint, setImportHint] = useState<string | null>(null);

  const currentTab = TABS.find((t) => t.id === tab)!;

  useEffect(() => {
    if (!profileName) return;
    api.getProfileYaml(profileName).then((r) => {
      setYaml(r.data);
      setYamlMtime(r.mtime);
    });
  }, [profileName]);

  useEffect(() => {
    if (!profileName || !currentTab.file) return;
    api.getProfileFile(profileName, currentTab.file).then((r) => {
      setMdContent(r.content);
      setMdMtime(r.mtime);
    });
    setImportHint(null);
  }, [profileName, tab, currentTab.file]);

  const saveYaml = async () => {
    if (!yaml) return;
    setSaving(true);
    setMsg('');
    try {
      const res = await api.saveProfileYaml(profileName, yaml, yamlMtime);
      setYamlMtime(res.mtime);
      setMsg('已保存');
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const saveMd = async () => {
    if (!currentTab.file) return;
    setSaving(true);
    setMsg('');
    try {
      const res = await api.saveProfileFile(profileName, currentTab.file, mdContent, mdMtime);
      setMdMtime(res.mtime);
      setMsg('已保存');
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handlePrdTemplateUpload = async (file: File) => {
    const content = await file.text();
    setMdContent(content);
    const result = await api.importMarkdown(content, file.name);
    setImportHint(`已导入「${file.name}」。建议保留 ${result.suggestions.filter((s) => s.type === 'keep').length} 处结构，删除/替换 ${result.suggestions.filter((s) => s.type === 'remove').length} 处业务内容。`);
    if (tab === 'prd-template') {
      await copyToClipboard(result.agentCommand);
      setImportHint((h) => (h ? h + ' Agent 提取指令已复制到剪贴板。' : h));
    }
  };

  if (!yaml) return <div className="text-slate-500">加载中…</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <Link to="/profiles" className="text-xs text-slate-500 hover:underline">← 配置列表</Link>
          <h2 className="text-xl font-bold mt-1">{yaml.display_name || profileName}</h2>
        </div>
      </div>

      <div className="flex gap-1 border-b border-slate-200 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-2 text-sm whitespace-nowrap border-b-2 -mb-px ${tab === t.id ? 'border-brand-600 text-brand-700 font-medium' : 'border-transparent text-slate-500'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        {currentTab.hint && <TabHint>{currentTab.hint}</TabHint>}

        {tab === 'basic' && yaml && <YamlForm data={yaml} onChange={setYaml} />}
        {tab === 'glossary' && <GlossaryStudio profileName={profileName} />}

        {tab === 'prd-template' && (
          <div className="mb-4 flex items-center gap-3">
            <FileUploadButton label="上传 PRD / 模板文件" onFile={handlePrdTemplateUpload} />
            {importHint && <span className="text-xs text-slate-500">{importHint}</span>}
          </div>
        )}

        {currentTab.file && (
          <MarkdownEditor value={mdContent} onChange={setMdContent} preview={tab === 'prd-template'} rows={tab === 'prd-template' ? 24 : 16} />
        )}

        {tab !== 'glossary' && (
          <div className="flex items-center gap-3 mt-4 pt-4 border-t">
            <button
              onClick={tab === 'basic' ? saveYaml : saveMd}
              disabled={saving}
              className="px-4 py-2 text-sm bg-brand-600 text-white rounded-lg disabled:opacity-50"
            >
              {saving ? '保存中…' : '保存'}
            </button>
            {msg && <span className={`text-sm ${msg.includes('CONFLICT') ? 'text-red-600' : 'text-green-600'}`}>{msg}</span>}
          </div>
        )}
      </div>

      <AgentCommandPanel
        commands={buildAgentCommands({
          profileName: yaml.display_name || profileName,
          action: tab === 'prd-template' ? 'supplement_prd' : tab === 'prototype' ? 'supplement_proto' : 'write_prd',
        })}
      />
    </div>
  );
}
