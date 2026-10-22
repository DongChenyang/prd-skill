interface Props {
  accept?: string;
  label?: string;
  onFile: (file: File) => void | Promise<void>;
}

export default function FileUploadButton({ accept = '.md,.markdown,.txt', label = '上传文件', onFile }: Props) {
  return (
    <label className="inline-flex items-center gap-2 px-3 py-1.5 text-sm border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
      <input
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = '';
        }}
      />
      {label}
    </label>
  );
}

export function TabHint({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-4 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 leading-relaxed">
      {children}
    </div>
  );
}
