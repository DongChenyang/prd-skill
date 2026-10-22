import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { serve } from '@hono/node-server';
import {
  activateProfile,
  deleteProfile,
  duplicateProfile,
  getActiveProfileName,
  getSkillVersion,
  listProfiles,
  readHandoffBundle,
  readProfileFile,
  readProfileYaml,
  readReferenceFile,
  renameProfile,
  writeProfileFile,
  writeProfileYaml,
  writeReferenceFile,
  PROFILE_FILES,
  type ProfileFile,
} from './services/profiles.js';
import { parseGlossaryMarkdown, appendTermToGlossary } from './services/glossary.js';
import { createFromWizard, quickInitDefault, getDefaultsForForm, type WizardPayload } from './services/wizard.js';
import { analyzePrdForExtraction, promoteTermInCorrectionsLog } from './services/import.js';

const app = new Hono();

app.use('*', cors());

app.get('/api/status', async (c) => {
  const active = await getActiveProfileName();
  const version = await getSkillVersion();
  const profiles = await listProfiles();
  const activeProfile = profiles.find((p) => p.isActive);
  return c.json({
    active,
    version,
    activeProfile: activeProfile || null,
    hasActive: !!active,
  });
});

app.get('/api/profiles', async (c) => {
  const profiles = await listProfiles();
  return c.json(profiles);
});

app.get('/api/defaults', async (c) => {
  const defaults = await getDefaultsForForm();
  return c.json(defaults);
});

app.post('/api/profiles/quick-default', async (c) => {
  try {
    const name = await quickInitDefault();
    return c.json({ ok: true, name });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 400);
  }
});

app.post('/api/profiles', async (c) => {
  try {
    const body = (await c.req.json()) as WizardPayload;
    const name = await createFromWizard(body);
    return c.json({ ok: true, name });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 400);
  }
});

app.post('/api/profiles/:name/activate', async (c) => {
  try {
    await activateProfile(c.req.param('name'));
    return c.json({ ok: true });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 400);
  }
});

app.post('/api/profiles/:name/duplicate', async (c) => {
  try {
    const { newName } = await c.req.json();
    await duplicateProfile(c.req.param('name'), newName);
    return c.json({ ok: true });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 400);
  }
});

app.post('/api/profiles/:name/rename', async (c) => {
  try {
    const { newName } = await c.req.json();
    await renameProfile(c.req.param('name'), newName);
    return c.json({ ok: true, newName });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 400);
  }
});

app.delete('/api/profiles/:name', async (c) => {
  try {
    await deleteProfile(c.req.param('name'));
    return c.json({ ok: true });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 400);
  }
});

app.get('/api/profiles/:name/yaml', async (c) => {
  try {
    const data = await readProfileYaml(c.req.param('name'));
    const { mtime } = await readProfileFile(c.req.param('name'), 'profile.yaml');
    return c.json({ data, mtime });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 404);
  }
});

app.put('/api/profiles/:name/yaml', async (c) => {
  try {
    const { data, expectedMtime } = await c.req.json();
    const result = await writeProfileYaml(c.req.param('name'), data, expectedMtime);
    return c.json({ ok: true, mtime: result.mtime });
  } catch (e) {
    const msg = (e as Error).message;
    return c.json({ error: msg }, msg.startsWith('CONFLICT') ? 409 : 400);
  }
});

app.get('/api/profiles/:name/files/:file', async (c) => {
  const file = c.req.param('file') as ProfileFile;
  if (!PROFILE_FILES.includes(file)) {
    return c.json({ error: 'File not allowed' }, 400);
  }
  try {
    const result = await readProfileFile(c.req.param('name'), file);
    return c.json(result);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 404);
  }
});

app.put('/api/profiles/:name/files/:file', async (c) => {
  const file = c.req.param('file') as ProfileFile;
  if (!PROFILE_FILES.includes(file)) {
    return c.json({ error: 'File not allowed' }, 400);
  }
  try {
    const { content, expectedMtime } = await c.req.json();
    const result = await writeProfileFile(c.req.param('name'), file, content, expectedMtime);
    return c.json({ ok: true, mtime: result.mtime });
  } catch (e) {
    const msg = (e as Error).message;
    return c.json({ error: msg }, msg.startsWith('CONFLICT') ? 409 : 400);
  }
});

app.get('/api/profiles/:name/glossary', async (c) => {
  try {
    const { content, mtime } = await readProfileFile(c.req.param('name'), 'domain-glossary.md');
    const data = parseGlossaryMarkdown(content);
    return c.json({ data, raw: content, mtime });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 404);
  }
});

app.put('/api/profiles/:name/glossary', async (c) => {
  try {
    const { data, expectedMtime } = await c.req.json();
    const content = serializeGlossaryMarkdown(data);
    const result = await writeProfileFile(c.req.param('name'), 'domain-glossary.md', content, expectedMtime);
    return c.json({ ok: true, mtime: result.mtime });
  } catch (e) {
    const msg = (e as Error).message;
    return c.json({ error: msg }, msg.startsWith('CONFLICT') ? 409 : 400);
  }
});

app.post('/api/profiles/:name/glossary/promote-term', async (c) => {
  try {
    const { name, code, summary, detail, updateCorrections } = await c.req.json();
    const profileName = c.req.param('name');
    const { content, mtime } = await readProfileFile(profileName, 'domain-glossary.md');
    const updated = appendTermToGlossary(content, { name, code, summary, detail: detail || '' });

    if (updated === content) {
      return c.json({ error: 'Term already exists' }, 400);
    }

    await writeProfileFile(profileName, 'domain-glossary.md', updated, mtime);

    if (updateCorrections) {
      const corrections = await readReferenceFile('corrections-log.md');
      const updatedCorrections = promoteTermInCorrectionsLog(corrections, name, '已晋升');
      await writeReferenceFile('corrections-log.md', updatedCorrections);
    }

    return c.json({ ok: true });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 400);
  }
});

app.post('/api/import/markdown', async (c) => {
  try {
    const { content, sourceFile } = await c.req.json();
    const result = analyzePrdForExtraction(content, sourceFile);
    return c.json(result);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 400);
  }
});

app.post('/api/parse/glossary', async (c) => {
  try {
    const { content } = await c.req.json();
    const data = parseGlossaryMarkdown(content);
    return c.json({ data });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 400);
  }
});

app.get('/api/references/:file', async (c) => {
  try {
    const content = await readReferenceFile(c.req.param('file'));
    return c.json({ content });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 404);
  }
});

app.put('/api/references/corrections-log', async (c) => {
  try {
    const { content } = await c.req.json();
    await writeReferenceFile('corrections-log.md', content);
    return c.json({ ok: true });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 400);
  }
});

app.get('/api/handoff-bundle', async (c) => {
  const content = await readHandoffBundle();
  return c.json({ content });
});

const PORT = 3847;
const HOST = '127.0.0.1';

console.log(`PRD Writer Pro Admin API listening on http://${HOST}:${PORT}`);

serve({ fetch: app.fetch, port: PORT, hostname: HOST });

export default app;
