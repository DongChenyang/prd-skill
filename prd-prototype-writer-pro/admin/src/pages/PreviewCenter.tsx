import { useEffect, useState } from 'react';
import { api, type ProfileMeta } from '@/lib/api';
import HandoffChecklist from '@/components/HandoffChecklist';
import MarkdownPreview from '@/components/MarkdownPreview';
import { parseViewport } from '@/lib/utils';

export default function PreviewCenter() {
  const [activeProfile, setActiveProfile] = useState<ProfileMeta | null>(null);
  const [prdTemplate, setPrdTemplate] = useState('');
  const [handoffBundle, setHandoffBundle] = useState('');
  const [importContent, setImportContent] = useState('');
  const [importResult, setImportResult] = useState<{ suggestions: { type: string; line: number; text: string; reason: string }[]; agentCommand: string } | null>(null);

  useEffect(() => {
    api.getStatus().then(async (s) => {
      setActiveProfile(s.activeProfile);
      if (s.active) {
        try {
          const file = await api.getProfileFile(s.active, 'prd-template.md');
          setPrdTemplate(file.content);
        } catch {
          setPrdTemplate('');
        }
      }
    });
    api.getHandoffBundle().then((r) => setHandoffBundle(r.content));
  }, []);

  const handleImport = async (file: File) => {
    const content = await file.text();
    setImportContent(content);
    const result = await api.importMarkdown(content, file.name);
    setImportResult(result);
  };

  const mobileVp = activeProfile ? parseViewport(activeProfile.viewport.mobile) : { width: 390, height: 780 };
  const adminVp = activeProfile ? parseViewport(activeProfile.viewport.admin) : { width: 1440, height: 900 };

  return (
    <div className="space-y-8">
      <h2 className="text-xl font-bold">预览中心</h2>

      {activeProfile ? (
        <>
          <section className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="font-semibold mb-4">Handoff 交付物清单 · {activeProfile.displayName}</h3>
            <HandoffChecklist handoff={activeProfile.handoff} paths={activeProfile.paths} />
          </section>

          <section className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="font-semibold mb-4">PRD 模板预览</h3>
            {prdTemplate ? (
              <div className="border rounded-lg p-4 max-h-[500px] overflow-y-auto">
                <MarkdownPreview content={prdTemplate} />
              </div>
            ) : (
              <p className="text-sm text-slate-500">当前配置无 PRD 模板，请先在向导或编辑器中补充。</p>
            )}
          </section>

          <section className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="font-semibold mb-4">原型视口模拟</h3>
            <div className="flex gap-6 flex-wrap">
              <div>
                <p className="text-xs text-slate-500 mb-2">移动端 {activeProfile.viewport.mobile}</p>
                <div
                  className="border-4 border-slate-800 rounded-2xl bg-white overflow-hidden shadow-lg"
                  style={{ width: Math.min(mobileVp.width, 390), height: Math.min(mobileVp.height, 520) }}
                >
                  <div className="h-6 bg-slate-800" />
                  <div className="flex items-center justify-center h-[calc(100%-24px)] text-slate-400 text-xs">C 端原型区域</div>
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-2">后台 {activeProfile.viewport.admin}</p>
                <div
                  className="border border-slate-300 rounded bg-white overflow-hidden shadow"
                  style={{ width: Math.min(adminVp.width, 720), height: Math.min(adminVp.height, 450) }}
                >
                  <div className="h-8 bg-slate-100 border-b flex items-center px-3 text-xs text-slate-500">Admin</div>
                  <div className="flex h-[calc(100%-32px)]">
                    <div className="w-32 bg-slate-50 border-r text-xs text-slate-400 p-2">侧边栏</div>
                    <div className="flex-1 flex items-center justify-center text-slate-400 text-xs">后台原型区域</div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </>
      ) : (
        <p className="text-slate-500">请先激活一个配置。</p>
      )}

      <section className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold mb-4">PRD 文件导入与提取建议</h3>
        <input type="file" accept=".md,.markdown" onChange={(e) => e.target.files?.[0] && handleImport(e.target.files[0])} className="text-sm mb-3" />
        {importContent && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-slate-500 mb-1">上传内容预览</p>
              <div className="border rounded-lg p-3 max-h-80 overflow-y-auto text-sm">
                <MarkdownPreview content={importContent.slice(0, 3000)} />
              </div>
            </div>
            {importResult && (
              <div>
                <p className="text-xs text-slate-500 mb-1">提取建议</p>
                <div className="border rounded-lg p-3 max-h-80 overflow-y-auto space-y-1">
                  {importResult.suggestions.map((s, i) => (
                    <div key={i} className={`text-xs px-2 py-0.5 ${s.type === 'keep' ? 'suggestion-keep' : 'suggestion-remove'}`}>
                      L{s.line}: {s.reason}
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => navigator.clipboard.writeText(importResult.agentCommand)}
                  className="mt-2 text-xs px-2 py-1 bg-brand-50 text-brand-700 rounded"
                >
                  复制 Agent 指令
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold mb-4">Handoff Bundle 参考</h3>
        <MarkdownPreview content={handoffBundle} />
      </section>
    </div>
  );
}
