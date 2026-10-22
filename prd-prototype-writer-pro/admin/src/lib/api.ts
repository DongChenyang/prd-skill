export interface HandoffConfig {
  prd: boolean;
  prototype_mobile: boolean;
  prototype_admin: boolean;
  api_contract: boolean;
  handoff_map: boolean;
}

export interface InitProgress {
  identity: boolean;
  business: boolean;
  prdTemplate: boolean;
  prototype: boolean;
}

export interface ProfileMeta {
  name: string;
  isActive: boolean;
  isExample: boolean;
  displayName: string;
  authorDefault: string;
  handoff: HandoffConfig;
  viewport: { mobile: string; admin: string };
  paths: { docs_dir: string; prototype_dir: string };
  termCount: number;
  initProgress: InitProgress;
}

export interface ProfileYaml {
  id?: string;
  display_name?: string;
  配置名称?: string;
  author_default?: string;
  status_default?: string;
  locale?: string;
  handoff?: HandoffConfig;
  paths?: { docs_dir?: string; prototype_dir?: string; prototype_entry?: string };
  layout?: { versioning?: string };
  viewport?: { mobile?: string; admin?: string };
  prd?: { meta_columns?: string[]; chapter_order?: string[] };
}

export interface GlossaryData {
  domains: { domain: string; summary: string; docLink: string }[];
  terms: { name: string; code: string; summary: string; detail: string }[];
  mermaid: string;
  flowDetail: string;
  docEco: { doc: string; responsibility: string }[];
  header: string;
  footer: string;
}

export interface WizardPayload {
  round1: { configName: string; authorDefault: string; roleOneLiner: string };
  round2: {
    domains: { domain: string; summary: string; docLink: string }[];
    handoff: HandoffConfig;
    docsDir: string;
    prototypeDir: string;
    versioning: 'flat_module' | 'version_folder';
    skipPrototype: boolean;
  };
  round3: {
    useDefault: boolean;
    prdTemplateContent?: string;
    prdOverridesContent?: string;
    chapterOrder?: string[];
    metaColumns?: string[];
    sourceFile?: string;
  };
  round4: {
    skip: boolean;
    mobileViewport: string;
    adminViewport: string;
    primaryColor?: string;
    sidebarNav: boolean;
    urlVariants: boolean;
    iconScheme?: string;
    extraNotes?: string;
  };
  activate?: boolean;
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data as T;
}

export const api = {
  getStatus: () => request<{ active: string | null; version: string; activeProfile: ProfileMeta | null; hasActive: boolean }>('/api/status'),
  getProfiles: () => request<ProfileMeta[]>('/api/profiles'),
  getDefaults: () => request<Record<string, unknown>>('/api/defaults'),
  quickDefault: () => request<{ ok: boolean; name: string }>('/api/profiles/quick-default', { method: 'POST' }),
  createProfile: (payload: WizardPayload) => request<{ ok: boolean; name: string }>('/api/profiles', { method: 'POST', body: JSON.stringify(payload) }),
  activateProfile: (name: string) => request<{ ok: boolean }>(`/api/profiles/${encodeURIComponent(name)}/activate`, { method: 'POST' }),
  duplicateProfile: (name: string, newName: string) =>
    request<{ ok: boolean }>(`/api/profiles/${encodeURIComponent(name)}/duplicate`, { method: 'POST', body: JSON.stringify({ newName }) }),
  renameProfile: (name: string, newName: string) =>
    request<{ ok: boolean; newName: string }>(`/api/profiles/${encodeURIComponent(name)}/rename`, { method: 'POST', body: JSON.stringify({ newName }) }),
  deleteProfile: (name: string) => request<{ ok: boolean }>(`/api/profiles/${encodeURIComponent(name)}`, { method: 'DELETE' }),
  getProfileYaml: (name: string) => request<{ data: ProfileYaml; mtime: number }>(`/api/profiles/${encodeURIComponent(name)}/yaml`),
  saveProfileYaml: (name: string, data: ProfileYaml, expectedMtime?: number) =>
    request<{ ok: boolean; mtime: number }>(`/api/profiles/${encodeURIComponent(name)}/yaml`, { method: 'PUT', body: JSON.stringify({ data, expectedMtime }) }),
  getProfileFile: (name: string, file: string) =>
    request<{ content: string; mtime: number }>(`/api/profiles/${encodeURIComponent(name)}/files/${file}`),
  saveProfileFile: (name: string, file: string, content: string, expectedMtime?: number) =>
    request<{ ok: boolean; mtime: number }>(`/api/profiles/${encodeURIComponent(name)}/files/${file}`, { method: 'PUT', body: JSON.stringify({ content, expectedMtime }) }),
  getGlossary: (name: string) => request<{ data: GlossaryData; raw: string; mtime: number }>(`/api/profiles/${encodeURIComponent(name)}/glossary`),
  saveGlossary: (name: string, data: GlossaryData, expectedMtime?: number) =>
    request<{ ok: boolean; mtime: number }>(`/api/profiles/${encodeURIComponent(name)}/glossary`, { method: 'PUT', body: JSON.stringify({ data, expectedMtime }) }),
  promoteTerm: (name: string, term: { name: string; code: string; summary: string; detail?: string }, updateCorrections?: boolean) =>
    request<{ ok: boolean }>(`/api/profiles/${encodeURIComponent(name)}/glossary/promote-term`, {
      method: 'POST',
      body: JSON.stringify({ ...term, updateCorrections }),
    }),
  importMarkdown: (content: string, sourceFile?: string) =>
    request<{ content: string; suggestions: { type: string; line: number; text: string; reason: string }[]; agentCommand: string }>(
      '/api/import/markdown',
      { method: 'POST', body: JSON.stringify({ content, sourceFile }) },
    ),
  parseGlossary: (content: string) =>
    request<{ data: GlossaryData }>('/api/parse/glossary', { method: 'POST', body: JSON.stringify({ content }) }),
  getCorrectionsLog: () => request<{ content: string }>('/api/references/corrections-log'),
  saveCorrectionsLog: (content: string) => request<{ ok: boolean }>('/api/references/corrections-log', { method: 'PUT', body: JSON.stringify({ content }) }),
  getHandoffBundle: () => request<{ content: string }>('/api/handoff-bundle'),
};

export function copyToClipboard(text: string): Promise<void> {
  return navigator.clipboard.writeText(text);
}

export const HANDOFF_LABELS: Record<keyof HandoffConfig, string> = {
  prd: 'PRD',
  prototype_mobile: '移动原型',
  prototype_admin: '后台原型',
  api_contract: '接口契约',
  handoff_map: '研发移交映射',
};

export const INIT_LABELS: Record<keyof InitProgress, string> = {
  identity: '身份',
  business: '业务交付',
  prdTemplate: 'PRD 模板',
  prototype: '原型规范',
};
