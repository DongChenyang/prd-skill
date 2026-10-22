import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, copyToClipboard, type WizardPayload, type HandoffConfig, HANDOFF_LABELS } from '@/lib/api';

const STEPS = ['身份', '业务与交付', 'PRD 模板', '原型规范'];

interface Props {
  onCancel?: () => void;
}

export default function InitWizard({ onCancel }: Props) {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [defaults, setDefaults] = useState<Record<string, unknown> | null>(null);
  const [saving, setSaving] = useState(false);
  const [importResult, setImportResult] = useState<{ suggestions: { type: string; line: number; text: string; reason: string }[]; agentCommand: string } | null>(null);

  const [round1, setRound1] = useState({ configName: '默认产品配置', authorDefault: '产品团队', roleOneLiner: '' });
  const [round2, setRound2] = useState({
    domains: [{ domain: '', summary: '', docLink: '' }],
    handoff: { prd: true, prototype_mobile: true, prototype_admin: true, api_contract: true, handoff_map: true } as HandoffConfig,
    docsDir: 'docs',
    prototypeDir: 'prototype',
    versioning: 'flat_module' as 'flat_module' | 'version_folder',
    skipPrototype: false,
  });
  const [round3, setRound3] = useState({ useDefault: true, prdTemplateContent: '', sourceFile: '' });
  const [round4, setRound4] = useState({
    skip: false,
    mobileViewport: '390x780',
    adminViewport: '1440x900',
    primaryColor: '',
    sidebarNav: true,
    urlVariants: true,
    iconScheme: '',
    extraNotes: '',
  });

  useEffect(() => {
    api.getDefaults().then((d) => {
      setDefaults(d);
      setRound1({
        configName: (d.配置名称 as string) || '默认产品配置',
        authorDefault: (d.author_default as string) || '产品团队',
        roleOneLiner: ((d.role as Record<string, string>)?.one_liner) || '',
      });
      if (d.handoff) setRound2((r) => ({ ...r, handoff: d.handoff as HandoffConfig }));
    });
  }, []);

  const handleFileUpload = async (file: File) => {
    const content = await file.text();
    setRound3({ useDefault: false, prdTemplateContent: content, sourceFile: file.name });
    const result = await api.importMarkdown(content, file.name);
    setImportResult(result);
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      const payload: WizardPayload = {
        round1: {
          ...round1,
          roleOneLiner: round1.roleOneLiner || '面向研发与测试的产品规格撰写者；输出可验收、可移交的 PRD。',
        },
        round2,
        round3: round3.useDefault ? { useDefault: true } : { useDefault: false, prdTemplateContent: round3.prdTemplateContent, sourceFile: round3.sourceFile },
        round4: round2.skipPrototype ? { ...round4, skip: true } : round4,
        activate: true,
      };
      const { name } = await api.createProfile(payload);
      navigate(`/profiles/${encodeURIComponent(name)}/edit`);
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const skipStep = () => {
    if (step === 2) setRound3({ useDefault: true, prdTemplateContent: '', sourceFile: '' });
    if (step === 3) setRound4((r) => ({ ...r, skip: true }));
    if (step < 3) setStep(step + 1);
    else handleFinish();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">新建配置</h2>
        {onCancel && (
          <button onClick={onCancel} className="text-sm text-slate-500 hover:text-slate-700">
            取消
          </button>
        )}
      </div>

      <div className="flex gap-2">
        {STEPS.map((s, i) => (
          <div
            key={s}
            className={`flex-1 text-center py-2 rounded-lg text-sm ${i === step ? 'bg-brand-600 text-white' : i < step ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-slate-500'}`}
          >
            {i + 1}. {s}
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        {step === 0 && (
          <div className="space-y-4">
            <h3 className="font-semibold">第 1 轮 · 身份</h3>
            <label className="block">
              <span className="text-xs text-slate-500">配置名称</span>
              <input className="mt-1 w-full border rounded-lg px-3 py-2 text-sm" value={round1.configName} onChange={(e) => setRound1({ ...round1, configName: e.target.value })} />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">PRD 作者默认</span>
              <input className="mt-1 w-full border rounded-lg px-3 py-2 text-sm" value={round1.authorDefault} onChange={(e) => setRound1({ ...round1, authorDefault: e.target.value })} />
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">角色一句话</span>
              <input className="mt-1 w-full border rounded-lg px-3 py-2 text-sm" value={round1.roleOneLiner} onChange={(e) => setRound1({ ...round1, roleOneLiner: e.target.value })} placeholder={defaults ? ((defaults.role as Record<string, string>)?.one_liner) : ''} />
            </label>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h3 className="font-semibold">第 2 轮 · 业务与交付</h3>
            <div>
              <span className="text-xs text-slate-500">业务域</span>
              {round2.domains.map((d, i) => (
                <div key={i} className="grid grid-cols-3 gap-2 mt-2">
                  <input placeholder="域" className="border rounded px-2 py-1 text-sm" value={d.domain} onChange={(e) => { const ds = [...round2.domains]; ds[i] = { ...d, domain: e.target.value }; setRound2({ ...round2, domains: ds }); }} />
                  <input placeholder="一句话" className="border rounded px-2 py-1 text-sm" value={d.summary} onChange={(e) => { const ds = [...round2.domains]; ds[i] = { ...d, summary: e.target.value }; setRound2({ ...round2, domains: ds }); }} />
                  <input placeholder="详述文档" className="border rounded px-2 py-1 text-sm" value={d.docLink} onChange={(e) => { const ds = [...round2.domains]; ds[i] = { ...d, docLink: e.target.value }; setRound2({ ...round2, domains: ds }); }} />
                </div>
              ))}
              <button onClick={() => setRound2({ ...round2, domains: [...round2.domains, { domain: '', summary: '', docLink: '' }] })} className="text-xs text-brand-600 mt-2">+ 添加域</button>
            </div>
            <div>
              <span className="text-xs text-slate-500">交付物开关</span>
              <div className="flex flex-wrap gap-3 mt-2">
                {(Object.keys(round2.handoff) as (keyof HandoffConfig)[]).map((k) => (
                  <label key={k} className="flex items-center gap-1 text-sm">
                    <input type="checkbox" checked={round2.handoff[k]} onChange={(e) => setRound2({ ...round2, handoff: { ...round2.handoff, [k]: e.target.checked } })} />
                    {HANDOFF_LABELS[k]}
                  </label>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={round2.skipPrototype} onChange={(e) => setRound2({ ...round2, skipPrototype: e.target.checked })} />
              暂不要原型
            </label>
            <div className="grid grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs text-slate-500">文档目录</span>
                <input className="mt-1 w-full border rounded-lg px-3 py-2 text-sm" value={round2.docsDir} onChange={(e) => setRound2({ ...round2, docsDir: e.target.value })} />
              </label>
              <label className="block">
                <span className="text-xs text-slate-500">原型目录</span>
                <input className="mt-1 w-full border rounded-lg px-3 py-2 text-sm" value={round2.prototypeDir} onChange={(e) => setRound2({ ...round2, prototypeDir: e.target.value })} />
              </label>
            </div>
            <label className="block">
              <span className="text-xs text-slate-500">版本布局</span>
              <select className="mt-1 w-full border rounded-lg px-3 py-2 text-sm" value={round2.versioning} onChange={(e) => setRound2({ ...round2, versioning: e.target.value as 'flat_module' | 'version_folder' })}>
                <option value="flat_module">每需求一文件夹</option>
                <option value="version_folder">最外层=版本</option>
              </select>
            </label>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h3 className="font-semibold">第 3 轮 · PRD 模板</h3>
            <label className="flex items-center gap-2 text-sm">
              <input type="radio" checked={round3.useDefault} onChange={() => setRound3({ useDefault: true, prdTemplateContent: '', sourceFile: '' })} />
              使用默认模板
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="radio" checked={!round3.useDefault} onChange={() => setRound3({ ...round3, useDefault: false })} />
              上传 / 粘贴 PRD
            </label>
            {!round3.useDefault && (
              <>
                <input type="file" accept=".md,.markdown" onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])} className="text-sm" />
                <textarea className="w-full border rounded-lg px-3 py-2 text-sm font-mono" rows={8} value={round3.prdTemplateContent} onChange={(e) => setRound3({ ...round3, prdTemplateContent: e.target.value })} placeholder="或粘贴 PRD Markdown…" />
                {importResult && (
                  <div className="border rounded-lg p-3 bg-slate-50">
                    <p className="text-xs font-medium mb-2">提取建议（规则辅助，完整提取请用 Agent）</p>
                    <div className="max-h-40 overflow-y-auto space-y-1">
                      {importResult.suggestions.slice(0, 30).map((s, i) => (
                        <div key={i} className={`text-xs px-2 py-0.5 ${s.type === 'keep' ? 'suggestion-keep' : 'suggestion-remove'}`}>
                          L{s.line}: {s.reason}
                        </div>
                      ))}
                    </div>
                    <button onClick={() => copyToClipboard(importResult.agentCommand)} className="mt-2 text-xs px-2 py-1 bg-brand-50 text-brand-700 rounded">
                      复制 Agent 提取指令
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h3 className="font-semibold">第 4 轮 · 原型规范</h3>
            {round2.skipPrototype ? (
              <p className="text-sm text-slate-500">第 2 轮已选择「暂不要原型」，将自动跳过。</p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-xs text-slate-500">移动端视口</span>
                    <input className="mt-1 w-full border rounded-lg px-3 py-2 text-sm" value={round4.mobileViewport} onChange={(e) => setRound4({ ...round4, mobileViewport: e.target.value })} />
                  </label>
                  <label className="block">
                    <span className="text-xs text-slate-500">后台视口</span>
                    <input className="mt-1 w-full border rounded-lg px-3 py-2 text-sm" value={round4.adminViewport} onChange={(e) => setRound4({ ...round4, adminViewport: e.target.value })} />
                  </label>
                </div>
                <label className="block">
                  <span className="text-xs text-slate-500">主色 / 设计 Token</span>
                  <input className="mt-1 w-full border rounded-lg px-3 py-2 text-sm" value={round4.primaryColor} onChange={(e) => setRound4({ ...round4, primaryColor: e.target.value })} placeholder="如 #2563eb 或留空用中性变量" />
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={round4.sidebarNav} onChange={(e) => setRound4({ ...round4, sidebarNav: e.target.checked })} />侧边栏导航</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={round4.urlVariants} onChange={(e) => setRound4({ ...round4, urlVariants: e.target.checked })} />URL 状态变体</label>
                </div>
                <label className="block">
                  <span className="text-xs text-slate-500">图标方案</span>
                  <input className="mt-1 w-full border rounded-lg px-3 py-2 text-sm" value={round4.iconScheme} onChange={(e) => setRound4({ ...round4, iconScheme: e.target.value })} placeholder="Iconify / 项目图标库" />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-500">其它约定</span>
                  <textarea className="mt-1 w-full border rounded-lg px-3 py-2 text-sm" rows={3} value={round4.extraNotes} onChange={(e) => setRound4({ ...round4, extraNotes: e.target.value })} />
                </label>
              </>
            )}
          </div>
        )}

        <div className="flex justify-between mt-6 pt-4 border-t">
          <button onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0} className="px-4 py-2 text-sm border rounded-lg disabled:opacity-40">
            上一步
          </button>
          <div className="flex gap-2">
            <button onClick={skipStep} className="px-4 py-2 text-sm border rounded-lg text-slate-600">
              跳过用默认
            </button>
            {step < 3 ? (
              <button onClick={() => setStep(step + 1)} className="px-4 py-2 text-sm bg-brand-600 text-white rounded-lg">
                下一步
              </button>
            ) : (
              <button onClick={handleFinish} disabled={saving} className="px-4 py-2 text-sm bg-brand-600 text-white rounded-lg disabled:opacity-50">
                {saving ? '创建中…' : '完成并激活'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
