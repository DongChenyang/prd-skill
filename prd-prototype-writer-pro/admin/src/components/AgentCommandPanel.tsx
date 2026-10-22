import { useState } from 'react';
import { copyToClipboard } from '@/lib/api';

interface Props {
  commands?: string[];
  compact?: boolean;
}

const DEFAULT_COMMANDS = [
  '@prd-prototype-writer-pro 按当前配置编写 XXX 的 PRD',
  '补充 PRD 模板',
  '补充原型规范',
  '将「XX」写入术语表',
  '结束前做一次迭代自检',
];

export default function AgentCommandPanel({ commands = DEFAULT_COMMANDS, compact }: Props) {
  const [copied, setCopied] = useState<number | null>(null);
  const [open, setOpen] = useState(!compact);

  const handleCopy = async (cmd: string, idx: number) => {
    await copyToClipboard(cmd);
    setCopied(idx);
    setTimeout(() => setCopied(null), 2000);
  };

  if (compact) {
    return (
      <div>
        <button
          onClick={() => setOpen(!open)}
          className="w-full text-xs text-brand-600 hover:text-brand-700 font-medium"
        >
          {open ? '收起 Agent 指令' : 'Agent 指令 ▾'}
        </button>
        {open && (
          <div className="mt-2 space-y-1">
            {commands.slice(0, 3).map((cmd, i) => (
              <button
                key={i}
                onClick={() => handleCopy(cmd, i)}
                className="w-full text-left text-xs text-slate-500 hover:text-slate-700 truncate"
                title={cmd}
              >
                {copied === i ? '✓ 已复制' : cmd.slice(0, 30) + '…'}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <h3 className="font-semibold text-sm mb-3">Agent 指令面板</h3>
      <p className="text-xs text-slate-500 mb-3">复制后在 Cursor 对话中使用 @prd-prototype-writer-pro</p>
      <div className="space-y-2">
        {commands.map((cmd, i) => (
          <div key={i} className="flex items-center gap-2">
            <code className="flex-1 text-xs bg-slate-50 px-2 py-1.5 rounded border border-slate-100 truncate">{cmd}</code>
            <button
              onClick={() => handleCopy(cmd, i)}
              className="shrink-0 px-2 py-1 text-xs bg-brand-50 text-brand-700 rounded hover:bg-brand-100"
            >
              {copied === i ? '已复制' : '复制'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function buildAgentCommands(ctx: {
  profileName?: string;
  action?: 'write_prd' | 'supplement_prd' | 'supplement_proto' | 'switch' | 'term';
  termName?: string;
  moduleName?: string;
}): string[] {
  const cmds: string[] = [];
  if (ctx.profileName && ctx.action === 'switch') {
    cmds.push(`切换到配置：${ctx.profileName}`);
  }
  if (ctx.action === 'write_prd') {
    cmds.push(`@prd-prototype-writer-pro 按当前配置编写「${ctx.moduleName || 'XXX'}」的 PRD，并输出移动端与后台原型`);
  }
  if (ctx.action === 'supplement_prd') {
    cmds.push('@prd-prototype-writer-pro 补充 PRD 模板');
  }
  if (ctx.action === 'supplement_proto') {
    cmds.push('@prd-prototype-writer-pro 补充原型规范');
  }
  if (ctx.termName) {
    cmds.push(`@prd-prototype-writer-pro 将「${ctx.termName}」写入术语表`);
  }
  cmds.push('@prd-prototype-writer-pro 结束前做一次迭代自检');
  return cmds;
}
