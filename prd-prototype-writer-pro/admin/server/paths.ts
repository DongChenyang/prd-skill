import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Skill root: prd-prototype-writer-pro/ (parent of admin/) */
export const SKILL_ROOT = path.resolve(__dirname, '../..');

export const PROFILES_DIR = path.join(SKILL_ROOT, 'profiles');
export const TEMPLATES_DIR = path.join(SKILL_ROOT, 'templates');
export const REFERENCES_DIR = path.join(SKILL_ROOT, 'references');
export const ACTIVE_FILE = path.join(PROFILES_DIR, 'active');

export const PROFILE_FILES = [
  'profile.yaml',
  'role.md',
  'domain-glossary.md',
  'prd-template.md',
  'prd-overrides.md',
  'prototype-overrides.md',
] as const;

export type ProfileFile = (typeof PROFILE_FILES)[number];

export function resolveSkillPath(relativePath: string): string {
  const resolved = path.resolve(SKILL_ROOT, relativePath);
  if (!resolved.startsWith(SKILL_ROOT)) {
    throw new Error('Path traversal denied');
  }
  return resolved;
}

export function resolveProfilePath(profileName: string, file?: string): string {
  if (profileName.includes('..')) {
    throw new Error('Invalid profile name');
  }
  const profileDir = path.join(PROFILES_DIR, profileName);
  const resolved = path.resolve(profileDir);
  if (!resolved.startsWith(PROFILES_DIR)) {
    throw new Error('Path traversal denied');
  }
  if (file) {
    if (!PROFILE_FILES.includes(file as ProfileFile)) {
      throw new Error('File not in whitelist');
    }
    return path.join(profileDir, file);
  }
  return profileDir;
}

export const EXAMPLE_PROFILES = ['_examples'];

export function isExampleProfile(name: string): boolean {
  return name.startsWith('_examples') || EXAMPLE_PROFILES.some((e) => name.startsWith(e));
}
