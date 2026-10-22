import MarkdownPreview from './MarkdownPreview';

interface Props {
  value: string;
  onChange: (v: string) => void;
  preview?: boolean;
  rows?: number;
}

export default function MarkdownEditor({ value, onChange, preview = true, rows = 20 }: Props) {
  return (
    <div className={`grid gap-4 ${preview ? 'grid-cols-2' : 'grid-cols-1'}`}>
      <div>
        <label className="text-xs text-slate-500 mb-1 block">Markdown 源码</label>
        <textarea
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono resize-y"
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      {preview && (
        <div>
          <label className="text-xs text-slate-500 mb-1 block">预览</label>
          <div className="border border-slate-200 rounded-lg p-4 bg-white min-h-[200px] max-h-[600px] overflow-y-auto">
            <MarkdownPreview content={value} />
          </div>
        </div>
      )}
    </div>
  );
}
