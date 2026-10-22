import { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';

mermaid.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'loose' });

let mermaidId = 0;

export default function MermaidBlock({ chart, className }: { chart: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [svg, setSvg] = useState<string>('');

  useEffect(() => {
    const id = `mermaid-${++mermaidId}`;
    mermaid
      .render(id, chart)
      .then(({ svg: rendered }) => {
        setSvg(rendered);
        setError(null);
      })
      .catch((e) => {
        setError((e as Error).message);
        setSvg('');
      });
  }, [chart]);

  if (error) {
    return (
      <div className={className}>
        <pre className="text-xs text-red-600 bg-red-50 p-2 rounded">{error}</pre>
        <pre className="text-xs bg-slate-100 p-2 rounded mt-1 overflow-x-auto">{chart}</pre>
      </div>
    );
  }

  return <div className={className} ref={ref} dangerouslySetInnerHTML={{ __html: svg }} />;
}
