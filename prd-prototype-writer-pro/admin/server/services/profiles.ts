import fs from 'fs/promises';
import path from 'path';
import yaml from 'js-yaml';
import {
  ACTIVE_FILE,
  PROFILES_DIR,
  PROFILE_FILES,
  TEMPLATES_DIR,
  REFERENCES_DIR,
  SKILL_ROOT,
  isExampleProfile,
  resolveProfilePath,
  resolveSkillPath,
  type ProfileFile,
} from '../paths.js';

export interface HandoffConfig {
  prd: boolean;
  prototype_mobile: boolean;
  prototype_admin: boolean;
  api_contract: boolean;
  handoff_map: boolean;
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
  _applied_defaults?: string[];
  _note?: string;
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

async function readYamlFile<T>(filePath: string): Promise<T | null> {
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    return yaml.load(content) as T;
  } catch {
    return null;
  }
}

export async function readDefaults(): Promise<Record<string, unknown>> {
  const filePath = path.join(TEMPLATES_DIR, 'defaults.yaml');
  const content = await fs.readFile(filePath, 'utf-8');
  return yaml.load(content) as Record<string, unknown>;
}

export async function getActiveProfileName(): Promise<string | null> {
  try {
    const content = await fs.readFile(ACTIVE_FILE, 'utf-8');
    return content.trim() || null;
  } catch {
    return null;
  }
}

function getDisplayName(profile: ProfileYaml, folderName: string): string {
  return profile.display_name || profile.配置名称 || folderName;
}

function countGlossaryTerms(content: string): number {
  const section2 = content.match(/## 2\. 核心名词表[\s\S]*?(?=## 3\.|$)/);
  if (!section2) return 0;
  const rows = section2[0].match(/^\|[^|]+\|/gm) || [];
  return Math.max(0, rows.length - 2);
}

async function checkInitProgress(profileDir: string): Promise<InitProgress> {
  const profileYaml = await readYamlFile<ProfileYaml>(path.join(profileDir, 'profile.yaml'));
  const role = await fs.readFile(path.join(profileDir, 'role.md'), 'utf-8').catch(() => '');
  const prdTemplate = await fs.readFile(path.join(profileDir, 'prd-template.md'), 'utf-8').catch(() => '');
  const protoOverrides = await fs.readFile(path.join(profileDir, 'prototype-overrides.md'), 'utf-8').catch(() => '');
  const glossary = await fs.readFile(path.join(profileDir, 'domain-glossary.md'), 'utf-8').catch(() => '');

  const hasIdentity = !!(profileYaml?.author_default && role.length > 50);
  const hasBusiness = !!(profileYaml?.handoff && !glossary.includes('（待沉淀）') || glossary.includes('| 域 |'));
  const hasPrdTemplate = prdTemplate.length > 200 && !prdTemplate.includes('{{author_default}}') || prdTemplate.includes('## 1.');
  const hasPrototype = protoOverrides.length > 100;

  return {
    identity: hasIdentity || !!profileYaml?.author_default,
    business: hasBusiness || !!profileYaml?.handoff,
    prdTemplate: hasPrdTemplate,
    prototype: hasPrototype,
  };
}

export async function listProfiles(): Promise<ProfileMeta[]> {
  const active = await getActiveProfileName();
  const profiles: ProfileMeta[] = [];

  async function addProfile(entryPath: string, folderName: string, isExample: boolean) {
    const profileDir = path.join(PROFILES_DIR, entryPath);
    try {
      await fs.access(path.join(profileDir, 'profile.yaml'));
    } catch {
      return;
    }

    const profileYaml = await readYamlFile<ProfileYaml>(path.join(profileDir, 'profile.yaml'));
    const glossary = await fs.readFile(path.join(profileDir, 'domain-glossary.md'), 'utf-8').catch(() => '');
    const defaults = await readDefaults();
    const defaultHandoff = (defaults.handoff || {}) as HandoffConfig;
    const defaultViewport = (defaults.viewport || {}) as { mobile: string; admin: string };
    const defaultPaths = (defaults.paths || {}) as { docs_dir: string; prototype_dir: string };

    profiles.push({
      name: folderName,
      isActive: active === folderName,
      isExample,
      displayName: getDisplayName(profileYaml || {}, folderName),
      authorDefault: profileYaml?.author_default || '产品团队',
      handoff: { ...defaultHandoff, ...profileYaml?.handoff },
      viewport: { ...defaultViewport, ...profileYaml?.viewport },
      paths: { ...defaultPaths, ...profileYaml?.paths },
      termCount: countGlossaryTerms(glossary),
      initProgress: await checkInitProgress(profileDir),
    });
  }

  const entries = await fs.readdir(PROFILES_DIR, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;

    if (entry.name === '_examples') continue;

    await addProfile(entry.name, entry.name, false);
  }

  return profiles.sort((a, b) => {
    if (a.isActive) return -1;
    if (b.isActive) return 1;
    if (a.isExample !== b.isExample) return a.isExample ? 1 : -1;
    return a.displayName.localeCompare(b.displayName, 'zh-CN');
  });
}

export async function getSkillVersion(): Promise<string> {
  try {
    const changelog = await fs.readFile(path.join(SKILL_ROOT, 'CHANGELOG.md'), 'utf-8');
    const match = changelog.match(/\|\s*v([\d.]+)\s*\|/);
    return match ? `v${match[1]}` : 'unknown';
  } catch {
    return 'unknown';
  }
}

export async function activateProfile(name: string): Promise<void> {
  if (isExampleProfile(name)) {
    throw new Error('Cannot activate example profile directly. Copy it first.');
  }
  const profileDir = resolveProfilePath(name);
  await fs.access(profileDir);
  await fs.writeFile(ACTIVE_FILE, name, 'utf-8');
}

export async function readProfileFile(name: string, file: ProfileFile): Promise<{ content: string; mtime: number }> {
  const filePath = resolveProfilePath(name, file);
  const stat = await fs.stat(filePath);
  const content = await fs.readFile(filePath, 'utf-8');
  return { content, mtime: stat.mtimeMs };
}

export async function writeProfileFile(
  name: string,
  file: ProfileFile,
  content: string,
  expectedMtime?: number,
): Promise<{ mtime: number }> {
  if (isExampleProfile(name)) {
    throw new Error('Cannot modify example profile. Copy it first.');
  }
  const filePath = resolveProfilePath(name, file);
  if (expectedMtime !== undefined) {
    const stat = await fs.stat(filePath);
    if (Math.abs(stat.mtimeMs - expectedMtime) > 1) {
      throw new Error('CONFLICT: File was modified externally. Please refresh.');
    }
  }
  await fs.writeFile(filePath, content, 'utf-8');
  const stat = await fs.stat(filePath);
  return { mtime: stat.mtimeMs };
}

export async function readProfileYaml(name: string): Promise<ProfileYaml> {
  const { content } = await readProfileFile(name, 'profile.yaml');
  return yaml.load(content) as ProfileYaml;
}

export async function writeProfileYaml(name: string, data: ProfileYaml, expectedMtime?: number): Promise<{ mtime: number }> {
  const content = yaml.dump(data, { lineWidth: -1, noRefs: true, quotingType: '"' });
  return writeProfileFile(name, 'profile.yaml', content, expectedMtime);
}

async function copyDir(src: string, dest: string): Promise<void> {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyDir(srcPath, destPath);
    } else {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

export async function duplicateProfile(sourceName: string, newName: string): Promise<void> {
  if (newName.includes('..') || newName.includes('/') || newName.includes('\\')) {
    throw new Error('Invalid profile name');
  }
  const sourceDir = resolveProfilePath(sourceName);
  const destDir = resolveProfilePath(newName);
  try {
    await fs.access(destDir);
    throw new Error('Profile already exists');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
  }
  await copyDir(sourceDir, destDir);
  const profileYaml = await readProfileYaml(newName);
  profileYaml.display_name = newName;
  profileYaml.配置名称 = newName;
  delete profileYaml._note;
  await writeProfileYaml(newName, profileYaml);
}

export async function deleteProfile(name: string): Promise<void> {
  if (isExampleProfile(name)) {
    throw new Error('Cannot delete example profile');
  }
  const active = await getActiveProfileName();
  if (active === name) {
    throw new Error('Cannot delete active profile. Switch to another first.');
  }
  const profileDir = resolveProfilePath(name);
  await fs.rm(profileDir, { recursive: true });
}

export async function renameProfile(oldName: string, newName: string): Promise<void> {
  if (isExampleProfile(oldName)) {
    throw new Error('Cannot rename example profile');
  }
  const oldDir = resolveProfilePath(oldName);
  const newDir = resolveProfilePath(newName);
  await fs.rename(oldDir, newDir);
  const profileYaml = await readProfileYaml(newName);
  profileYaml.display_name = newName;
  profileYaml.配置名称 = newName;
  await writeProfileYaml(newName, profileYaml);
  const active = await getActiveProfileName();
  if (active === oldName) {
    await fs.writeFile(ACTIVE_FILE, newName, 'utf-8');
  }
}

export async function readReferenceFile(filename: string): Promise<string> {
  const allowed = ['corrections-log.md', 'iteration.md', 'init-guide.md'];
  if (!allowed.includes(filename)) {
    throw new Error('Reference file not allowed');
  }
  return fs.readFile(path.join(REFERENCES_DIR, filename), 'utf-8');
}

export async function writeReferenceFile(filename: string, content: string): Promise<void> {
  if (filename !== 'corrections-log.md') {
    throw new Error('Only corrections-log.md is writable');
  }
  await fs.writeFile(path.join(REFERENCES_DIR, filename), content, 'utf-8');
}

export async function readHandoffBundle(): Promise<string> {
  return fs.readFile(path.join(TEMPLATES_DIR, 'handoff-bundle.md'), 'utf-8');
}

export async function readPrdSkeleton(): Promise<string> {
  return fs.readFile(path.join(TEMPLATES_DIR, 'prd-skeleton.md'), 'utf-8');
}

export async function copyTemplateProfile(targetName: string): Promise<void> {
  const templateDir = path.join(TEMPLATES_DIR, 'profile');
  const targetDir = resolveProfilePath(targetName);
  await copyDir(templateDir, targetDir);
}

export { PROFILE_FILES, resolveSkillPath };
