import fs from 'fs/promises';
import path from 'path';
import yaml from 'js-yaml';
import {
  activateProfile,
  copyTemplateProfile,
  readDefaults,
  readPrdSkeleton,
  writeProfileFile,
  writeProfileYaml,
  type ProfileYaml,
} from './profiles.js';
import { serializeGlossaryMarkdown, type DomainRow } from './glossary.js';
import { TEMPLATES_DIR } from '../paths.js';

export interface WizardRound1 {
  configName: string;
  authorDefault: string;
  roleOneLiner: string;
}

export interface WizardRound2 {
  domains: DomainRow[];
  handoff: {
    prd: boolean;
    prototype_mobile: boolean;
    prototype_admin: boolean;
    api_contract: boolean;
    handoff_map: boolean;
  };
  docsDir: string;
  prototypeDir: string;
  versioning: 'flat_module' | 'version_folder';
  skipPrototype: boolean;
}

export interface WizardRound3 {
  useDefault: boolean;
  prdTemplateContent?: string;
  prdOverridesContent?: string;
  chapterOrder?: string[];
  metaColumns?: string[];
  sourceFile?: string;
}

export interface WizardRound4 {
  skip: boolean;
  mobileViewport: string;
  adminViewport: string;
  primaryColor?: string;
  sidebarNav: boolean;
  urlVariants: boolean;
  iconScheme?: string;
  extraNotes?: string;
}

export interface WizardPayload {
  round1: WizardRound1;
  round2: WizardRound2;
  round3: WizardRound3;
  round4: WizardRound4;
  activate?: boolean;
}

async function readTemplateFile(filename: string): Promise<string> {
  return fs.readFile(path.join(TEMPLATES_DIR, 'profile', filename), 'utf-8');
}

function replacePlaceholders(content: string, vars: Record<string, string>): string {
  let result = content;
  for (const [key, value] of Object.entries(vars)) {
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
  }
  return result;
}

export async function createFromWizard(payload: WizardPayload): Promise<string> {
  const { round1, round2, round3, round4 } = payload;
  const configName = round1.configName.trim() || '默认产品配置';

  await copyTemplateProfile(configName);

  const defaults = await readDefaults();
  const profileYaml: ProfileYaml = {
    display_name: configName,
    配置名称: configName,
    author_default: round1.authorDefault || (defaults.author_default as string) || '产品团队',
    status_default: '待审核',
    locale: 'zh-CN',
    handoff: round2.skipPrototype
      ? { prd: round2.handoff.prd, prototype_mobile: false, prototype_admin: false, api_contract: round2.handoff.api_contract, handoff_map: round2.handoff.handoff_map }
      : round2.handoff,
    paths: {
      docs_dir: round2.docsDir || 'docs',
      prototype_dir: round2.prototypeDir || 'prototype',
      prototype_entry: 'prototype/index.html',
    },
    layout: { versioning: round2.versioning || 'flat_module' },
    viewport: {
      mobile: round4.mobileViewport || '390x780',
      admin: round4.adminViewport || '1440x900',
    },
    _applied_defaults: [],
  };

  if (round3.chapterOrder || round3.metaColumns) {
    profileYaml.prd = {
      chapter_order: round3.chapterOrder,
      meta_columns: round3.metaColumns,
    };
  }

  await writeProfileYaml(configName, profileYaml);

  const roleTemplate = await readTemplateFile('role.md');
  const roleContent = replacePlaceholders(roleTemplate, {
    role_one_liner: round1.roleOneLiner || '面向研发与测试的产品规格撰写者；输出可验收、可移交的 PRD。',
  });
  await writeProfileFile(configName, 'role.md', roleContent);

  const glossaryContent = serializeGlossaryMarkdown({
    header: '',
    footer: '',
    domains: round2.domains.length ? round2.domains : [{ domain: '（待沉淀）', summary: '', docLink: '' }],
    terms: [],
    mermaid: 'flowchart LR\n  start[开始] --> endNode[结束]',
    flowDetail: '（待沉淀）',
    docEco: [],
  });
  await writeProfileFile(configName, 'domain-glossary.md', glossaryContent);

  if (round3.useDefault || !round3.prdTemplateContent) {
    const skeleton = await readPrdSkeleton();
    const prdTemplate = replacePlaceholders(skeleton, {
      author_default: profileYaml.author_default || '产品团队',
      status_default: '待审核',
      prototype_entry: profileYaml.paths?.prototype_entry || 'prototype/index.html',
    });
    await writeProfileFile(configName, 'prd-template.md', prdTemplate);
    await writeProfileFile(configName, 'prd-overrides.md', '# PRD 公司差异\n\n使用默认模板。\n');
  } else {
    await writeProfileFile(configName, 'prd-template.md', round3.prdTemplateContent);
    const overrides = round3.prdOverridesContent || `# PRD 公司差异\n\n来源：${round3.sourceFile || '用户上传'}\n`;
    await writeProfileFile(configName, 'prd-overrides.md', overrides);
  }

  if (round4.skip || round2.skipPrototype) {
    await writeProfileFile(configName, 'prototype-overrides.md', '# 原型规范\n\n本配置不交付原型，跳过第 4 轮。\n');
  } else {
    const protoOverrides = `# 原型规范

## 视口
- 移动端：${round4.mobileViewport}
- 后台：${round4.adminViewport}

## 设计 Token
${round4.primaryColor ? `- 主色：${round4.primaryColor}` : '- 使用中性 CSS 变量，不强制品牌色'}

## 导航与状态
- 侧边栏导航：${round4.sidebarNav ? '是' : '否'}
- URL 状态变体：${round4.urlVariants ? '是' : '否'}

## 图标方案
${round4.iconScheme || '项目统一图标库或 Iconify'}

## 其它约定
${round4.extraNotes || '无'}
`;
    await writeProfileFile(configName, 'prototype-overrides.md', protoOverrides);
  }

  if (payload.activate !== false) {
    await activateProfile(configName);
  }

  return configName;
}

export async function quickInitDefault(): Promise<string> {
  const defaults = await readDefaults();
  const configName = (defaults.配置名称 as string) || '默认产品配置';

  return createFromWizard({
    round1: {
      configName,
      authorDefault: (defaults.author_default as string) || '产品团队',
      roleOneLiner: ((defaults.role as Record<string, string>)?.one_liner) || '面向研发与测试的产品规格撰写者；输出可验收、可移交的 PRD。',
    },
    round2: {
      domains: [],
      handoff: (defaults.handoff as WizardRound2['handoff']) || {
        prd: true,
        prototype_mobile: true,
        prototype_admin: true,
        api_contract: true,
        handoff_map: true,
      },
      docsDir: 'docs',
      prototypeDir: 'prototype',
      versioning: 'flat_module',
      skipPrototype: false,
    },
    round3: { useDefault: true },
    round4: {
      skip: false,
      mobileViewport: '390x780',
      adminViewport: '1440x900',
      sidebarNav: true,
      urlVariants: true,
    },
    activate: true,
  });
}

export async function getDefaultsForForm(): Promise<Record<string, unknown>> {
  return readDefaults();
}
