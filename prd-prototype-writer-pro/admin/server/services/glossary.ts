export interface DomainRow {
  domain: string;
  summary: string;
  docLink: string;
}

export interface TermRow {
  name: string;
  code: string;
  summary: string;
  detail: string;
}

export interface DocEcoRow {
  doc: string;
  responsibility: string;
}

export interface GlossaryData {
  domains: DomainRow[];
  terms: TermRow[];
  mermaid: string;
  flowDetail: string;
  docEco: DocEcoRow[];
  header: string;
  footer: string;
}

function parseMarkdownTable(section: string, columns: number): string[][] {
  const lines = section.split('\n').filter((l) => l.trim().startsWith('|'));
  if (lines.length < 2) return [];
  return lines.slice(2).map((line) => {
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    while (cells.length < columns) cells.push('');
    return cells.slice(0, columns);
  });
}

function buildMarkdownTable(headers: string[], rows: string[][]): string {
  const headerLine = `| ${headers.join(' | ')} |`;
  const sepLine = `| ${headers.map(() => '----').join(' | ')} |`;
  const dataLines = rows.map((row) => `| ${row.join(' | ')} |`);
  return [headerLine, sepLine, ...dataLines].join('\n');
}

export function parseGlossaryMarkdown(content: string): GlossaryData {
  const headerMatch = content.match(/^[\s\S]*?(?=## 1\.)/);
  const header = headerMatch ? headerMatch[0] : '';

  const section1 = content.match(/## 1\. 业务域地图[\s\S]*?(?=---|\n## 2\.)/)?.[0] || '';
  const section2 = content.match(/## 2\. 核心名词表[\s\S]*?(?=---|\n## 3\.)/)?.[0] || '';
  const section3 = content.match(/## 3\. 标准流程摘要[\s\S]*?(?=---|\n## 4\.)/)?.[0] || '';
  const section4 = content.match(/## 4\. 文档生态[\s\S]*?(?=---|\n## 修订)/)?.[0] || '';
  const footerMatch = content.match(/## 修订说明[\s\S]*$/);
  const footer = footerMatch ? footerMatch[0] : '';

  const domainRows = parseMarkdownTable(section1, 3);
  const termRows = parseMarkdownTable(section2, 4);
  const docEcoRows = parseMarkdownTable(section4, 2);

  const mermaidMatch = section3.match(/```mermaid\n([\s\S]*?)```/);
  const mermaid = mermaidMatch ? mermaidMatch[1].trim() : 'flowchart LR\n  start[开始] --> endNode[结束]';
  const flowDetailMatch = section3.match(/```[\s\S]*?```\s*\n([\s\S]*?)(?=---|$)/);
  const flowDetail = flowDetailMatch ? flowDetailMatch[1].replace(/^详述：/, '').trim() : '（待沉淀）';

  return {
    header,
    footer,
    domains: domainRows.map(([domain, summary, docLink]) => ({ domain, summary, docLink })),
    terms: termRows.map(([name, code, summary, detail]) => ({ name, code, summary, detail })),
    mermaid,
    flowDetail,
    docEco: docEcoRows.map(([doc, responsibility]) => ({ doc, responsibility })),
  };
}

export function serializeGlossaryMarkdown(data: GlossaryData): string {
  const domainTable = buildMarkdownTable(
    ['域', '一句话', '详述文档'],
    data.domains.length
      ? data.domains.map((d) => [d.domain, d.summary, d.docLink])
      : [['（待沉淀）', '', '']],
  );

  const termTable = buildMarkdownTable(
    ['名称', '英文码', '一句话', '详见'],
    data.terms.length
      ? data.terms.map((t) => [t.name, t.code, t.summary, t.detail])
      : [['（待沉淀）', '', '', '']],
  );

  const docEcoTable = buildMarkdownTable(
    ['文档', '职责'],
    data.docEco.length
      ? data.docEco.map((d) => [d.doc, d.responsibility])
      : [
          ['PRD', '产品行为、流程、AC'],
          ['接口契约', 'REST、枚举、错误码'],
          ['研发移交映射', '原型 → 实现路径'],
          ['prototype', '可点击 HTML'],
        ],
  );

  const header = data.header || `# 行业知识 · 术语 · 流程

本文件属 **当前 profile**。详表链到项目仓库文档；此处只维护索引与摘要。新名词/流程经 skill \`iteration\` 晋升后追加。

> 初始化时可为空表；标注「待沉淀」。

---

`;

  const footer = data.footer || `---

## 修订说明

随项目演进增量更新；晋升规则见 skill \`references/iteration.md\`.
`;

  return `${header.trim()}

## 1. 业务域地图

${domainTable}

---

## 2. 核心名词表

${termTable}

---

## 3. 标准流程摘要

\`\`\`mermaid
${data.mermaid}
\`\`\`

详述：${data.flowDetail}

---

## 4. 文档生态

${docEcoTable}

${footer.trim()}
`;
}

export function appendTermToGlossary(content: string, term: TermRow): string {
  const data = parseGlossaryMarkdown(content);
  const exists = data.terms.some((t) => t.name === term.name && t.name !== '（待沉淀）');
  if (exists) return content;
  data.terms = data.terms.filter((t) => t.name !== '（待沉淀）');
  data.terms.push(term);
  return serializeGlossaryMarkdown(data);
}
