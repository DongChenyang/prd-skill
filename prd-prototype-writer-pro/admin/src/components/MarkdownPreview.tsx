import { useMemo } from 'react';
import { marked } from 'marked';
import MermaidBlock from './MermaidBlock';

interface Block {
  type: 'html' | 'mermaid';
  content: string;
}

function splitMarkdownBlocks(md: string): Block[] {
  const blocks: Block[] = [];
  const regex = /```mermaid\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(md)) !== null) {
    if (match.index > lastIndex) {
      blocks.push({ type: 'html', content: md.slice(lastIndex, match.index) });
    }
    blocks.push({ type: 'mermaid', content: match[1].trim() });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < md.length) {
    blocks.push({ type: 'html', content: md.slice(lastIndex) });
  }

  return blocks.length ? blocks : [{ type: 'html', content: md }];
}

export default function MarkdownPreview({ content, className }: { content: string; className?: string }) {
  const blocks = useMemo(() => splitMarkdownBlocks(content), [content]);

  return (
    <div className={className}>
      {blocks.map((block, i) =>
        block.type === 'mermaid' ? (
          <MermaidBlock key={i} chart={block.content} className="my-4 flex justify-center" />
        ) : (
          <div
            key={i}
            className="prose-preview"
            dangerouslySetInnerHTML={{ __html: marked.parse(block.content) as string }}
          />
        ),
      )}
    </div>
  );
}
