export interface ExtractionSuggestion {
  type: 'keep' | 'remove' | 'placeholder';
  line: number;
  text: string;
  reason: string;
}

export interface ImportResult {
  content: string;
  suggestions: ExtractionSuggestion[];
  agentCommand: string;
}

const HEADING_PATTERN = /^#{1,4}\s+/;
const TABLE_HEADER_PATTERN = /^\|.*\|$/;
const TABLE_SEP_PATTERN = /^\|[\s\-:|]+\|$/;
const MERMAID_START = /^```mermaid/;
const META_TABLE_PATTERN = /^\|\s*\*\*?(文档版本|最后更新|作者|状态)/;

export function analyzePrdForExtraction(content: string, sourceFile?: string): ImportResult {
  const lines = content.split('\n');
  const suggestions: ExtractionSuggestion[] = [];

  let inMermaid = false;
  let inTable = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNum = i + 1;

    if (line.trim().startsWith('```mermaid')) {
      inMermaid = true;
      suggestions.push({ type: 'keep', line: lineNum, text: line, reason: '保留 Mermaid 流程图占位' });
      continue;
    }
    if (inMermaid && line.trim() === '```') {
      inMermaid = false;
      suggestions.push({ type: 'keep', line: lineNum, text: line, reason: 'Mermaid 块结束' });
      continue;
    }
    if (inMermaid) {
      suggestions.push({ type: 'keep', line: lineNum, text: line, reason: 'Mermaid 内容' });
      continue;
    }

    if (HEADING_PATTERN.test(line)) {
      suggestions.push({ type: 'keep', line: lineNum, text: line, reason: '保留章节标题作为模板骨架' });
      continue;
    }

    if (TABLE_HEADER_PATTERN.test(line.trim())) {
      inTable = true;
      if (META_TABLE_PATTERN.test(line) || line.includes('纳入') || line.includes('功能点') || line.includes('字段') || line.includes('AC') || line.includes('验收')) {
        suggestions.push({ type: 'keep', line: lineNum, text: line, reason: '保留表头结构' });
      } else {
        suggestions.push({ type: 'keep', line: lineNum, text: line, reason: '表格行' });
      }
      continue;
    }

    if (TABLE_SEP_PATTERN.test(line.trim())) {
      suggestions.push({ type: 'keep', line: lineNum, text: line, reason: '表格分隔符' });
      continue;
    }

    if (inTable && line.trim().startsWith('|')) {
      const isPlaceholder = line.includes('{{') || line.includes('YYYY') || line.includes('待补充') || line.trim() === '| |';
      suggestions.push({
        type: isPlaceholder ? 'keep' : 'remove',
        line: lineNum,
        text: line.slice(0, 80),
        reason: isPlaceholder ? '占位符行保留' : '业务数据行，建议删除或替换为占位符',
      });
      continue;
    }

    if (line.trim() === '') {
      inTable = false;
      continue;
    }

    if (line.trim().startsWith('---')) {
      suggestions.push({ type: 'keep', line: lineNum, text: line, reason: '分隔线' });
      continue;
    }

    suggestions.push({
      type: 'remove',
      line: lineNum,
      text: line.slice(0, 80),
      reason: '业务正文，提取模板时应删除或替换为占位符',
    });
  }

  const removeCount = suggestions.filter((s) => s.type === 'remove').length;
  const keepCount = suggestions.filter((s) => s.type === 'keep').length;

  const agentCommand = `@prd-prototype-writer-pro 补充 PRD 模板

我已上传 PRD 文档${sourceFile ? `（${sourceFile}）` : ''}，请按 init-guide 第 3 轮规则提取模板：
- 保留：元信息表列名、章节标题、表头结构、Mermaid 占位
- 删除：具体背景、功能描述、真实接口名、业务枚举值
- 作者占位改为 {{author_default}}，状态占位改为 待审核

分析结果：建议保留 ${keepCount} 处，删除/替换 ${removeCount} 处业务内容。`;

  return { content, suggestions, agentCommand };
}

export function promoteTermInCorrectionsLog(
  content: string,
  termName: string,
  newStatus: string,
): string {
  const lines = content.split('\n');
  let inTermSection = false;
  return lines
    .map((line) => {
      if (line.includes('## 术语候选')) inTermSection = true;
      if (inTermSection && line.includes('## 流程候选')) inTermSection = false;
      if (inTermSection && line.includes(`| ${termName} |`)) {
        const parts = line.split('|').map((p) => p.trim());
        if (parts.length >= 7) {
          parts[parts.length - 2] = newStatus;
          return '| ' + parts.slice(1, -1).join(' | ') + ' |';
        }
      }
      return line;
    })
    .join('\n');
}
