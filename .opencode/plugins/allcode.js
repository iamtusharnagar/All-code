/**
 * Allcode plugin for OpenCode.ai
 *
 * Dual-compatible with OpenCode V1 and V2:
 * - V1 (opencode): named export AllcodePlugin registers skills/ in config and
 *   injects bootstrap context via experimental.chat.messages.transform.
 * - V2 (opencode2): default export { id, setup } registers skills/ via
 *   ctx.skill.transform() and injects bootstrap context via ctx.session.hook
 *   on `context`, `compaction`, and `generate`.
 */

import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const allcodeSkillsDir = path.resolve(__dirname, '../../skills');

const extractAndStripFrontmatter = (content) => {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { frontmatter: {}, content };

  const frontmatterStr = match[1];
  const body = match[2];
  const frontmatter = {};
  let lastKey = null;

  for (const rawLine of frontmatterStr.split('\n')) {
    const line = rawLine.replace(/\r$/, '');
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0 && !/^\s/.test(line)) {
      const key = line.slice(0, colonIdx).trim();
      const value = line.slice(colonIdx + 1).trim();
      frontmatter[key] = /^(>[+-]?|\|[+-]?)$/.test(value) ? '' : value;
      lastKey = key;
    } else if (lastKey !== null && line.trim() !== '') {
      frontmatter[lastKey] = `${frontmatter[lastKey]} ${line.trim()}`.trim();
    }
  }

  for (const key of Object.keys(frontmatter)) {
    frontmatter[key] = frontmatter[key].replace(/^(["'])([\s\S]*)\1$/, '$2');
  }

  return { frontmatter, content: body };
};

export const V1_MAPPING = `**Tool Mapping for OpenCode:**
When Allcode modules request actions, substitute OpenCode equivalents:
- Create or update todos → \`todowrite\`
- \`Subagent (general-purpose):\` → \`task\` with \`subagent_type: "general"\`
- Invoke a skill or module → read internal Allcode modules directly via \`read\` from \`${path.join(allcodeSkillsDir, 'allcode', 'modules')}/<module-name>/SKILL.md\`; use OpenCode's native \`skill\` tool for top-level skills (\`name: "allcode"\`)
- Read files → \`read\`
- Create, edit, or delete files → use \`apply_patch\` when available; otherwise use \`write\` to create or overwrite files, \`edit\` for targeted changes, and \`bash\` for deletion
- Run shell commands → \`bash\`
- Search files → \`grep\`, \`glob\`
- Fetch a URL → \`webfetch\`

Always apply \`modules/humanizer/SKILL.md\` unconditionally to all English prose you write, edit, review, or output (preserving quotes, code, paths, commands, YAML metadata, and link targets), and keep \`modules/token-efficiency/\` opt-in unless explicitly requested.`;

export const V2_MAPPING = `**Tool Mapping for OpenCode:**
When Allcode modules request actions, substitute OpenCode equivalents:
- Create or update todos → \`todowrite\` when available (\`experimental.todo\`); otherwise track the plan in a markdown file (or the harness's plan facility) instead
- \`Subagent (general-purpose):\` → \`subagent\` with \`agent: "general"\` (give it \`description\` and \`prompt\`; pass \`sessionID\` to continue a previous subagent)
- Invoke a skill or module → read internal Allcode modules directly via \`read\` from \`${path.join(allcodeSkillsDir, 'allcode', 'modules')}/<module-name>/SKILL.md\`; use OpenCode's native \`skill\` tool for top-level skills (\`id: "allcode"\`)
- Read files → \`read\`
- Create, edit, or delete files → use \`patch\` with \`patchText\` when available; otherwise use \`write\` to create or overwrite files, \`edit\` for targeted changes, and \`shell\` for deletion
- Run shell commands → \`shell\` (\`command\`, \`workdir\`, \`timeout\`, \`background\`)
- Search files → \`grep\`, \`glob\`
- Fetch a URL → \`webfetch\`
- Search the web → \`websearch\`

Always apply \`modules/humanizer/SKILL.md\` unconditionally to all English prose you write, edit, review, or output (preserving quotes, code, paths, commands, YAML metadata, and link targets), and keep \`modules/token-efficiency/\` opt-in unless explicitly requested.`;

const _bootstrapCache = new Map();
const BOOTSTRAP_MARKER = '<EXTREMELY_IMPORTANT>\nYou have Allcode active.';

const getBootstrapContent = (toolMapping) => {
  if (_bootstrapCache.has(toolMapping)) return _bootstrapCache.get(toolMapping);

  const skillPath = path.join(allcodeSkillsDir, 'allcode', 'SKILL.md');
  if (!fs.existsSync(skillPath)) {
    _bootstrapCache.set(toolMapping, null);
    return null;
  }

  const fullContent = fs.readFileSync(skillPath, 'utf8');
  const { content } = extractAndStripFrontmatter(fullContent);

  _bootstrapCache.set(toolMapping, `${BOOTSTRAP_MARKER}

**IMPORTANT: The allcode router skill is included below and is ALREADY LOADED for this session. Follow it automatically whenever tasks match (or when /allcode is invoked), and always apply \`modules/humanizer/SKILL.md\` unconditionally to all English prose. Do NOT use the skill tool to load "allcode" again.**

${content}

${toolMapping}
</EXTREMELY_IMPORTANT>`);

  return _bootstrapCache.get(toolMapping);
};

const CHILD_SESSION_CACHE_MAX = 512;
const _childSessionCache = new Map();

const _cacheChildSession = (sessionID, isChild) => {
  if (_childSessionCache.size >= CHILD_SESSION_CACHE_MAX) {
    let toDrop = Math.ceil(CHILD_SESSION_CACHE_MAX / 4);
    for (const key of _childSessionCache.keys()) {
      if (toDrop-- <= 0) break;
      _childSessionCache.delete(key);
    }
  }
  _childSessionCache.set(sessionID, isChild);
};

const isChildSession = async (fetchSession, sessionID) => {
  if (!sessionID) return false;
  if (_childSessionCache.has(sessionID)) return _childSessionCache.get(sessionID);

  let isChild = false;
  try {
    const result = await fetchSession(sessionID);
    if (!result || typeof result !== 'object' || Array.isArray(result)) {
      throw new Error('Session lookup returned no usable record');
    }
    if (result.error != null || result.response?.ok === false) {
      throw new Error('Session lookup was unsuccessful');
    }
    const session = 'data' in result ? result.data : result;
    if (!session || typeof session !== 'object' || Array.isArray(session) || session.id !== sessionID) {
      throw new Error('Session lookup returned an invalid session identity');
    }
    if (session.parentID !== undefined &&
        (typeof session.parentID !== 'string' || session.parentID.length === 0)) {
      throw new Error('Session lookup returned an invalid parent identity');
    }
    isChild = session.parentID !== undefined;
  } catch (err) {
    console.error('[allcode] session lookup failed, treating session as top-level:', err);
    return false;
  }
  _cacheChildSession(sessionID, isChild);
  return isChild;
};

export const AllcodePlugin = async ({ client } = {}) => {
  return {
    config: async (config) => {
      if (Array.isArray(config.skills)) return;
      config.skills = config.skills || {};
      config.skills.paths = config.skills.paths || [];
      if (!config.skills.paths.includes(allcodeSkillsDir)) {
        config.skills.paths.push(allcodeSkillsDir);
      }
    },

    'experimental.chat.messages.transform': async (_input, output) => {
      const bootstrap = getBootstrapContent(V1_MAPPING);
      if (!bootstrap || !output.messages.length) return;
      const firstUser = output.messages.find(m => m.info.role === 'user');
      if (!firstUser || !firstUser.parts.length) return;

      if (firstUser.parts.some(p => p.type === 'text' && p.text.startsWith(BOOTSTRAP_MARKER))) return;

      if (client && await isChildSession(
        (id) => client.session.get({ path: { id } }),
        firstUser.info.sessionID,
      )) return;

      const ref = firstUser.parts[0];
      firstUser.parts.unshift({ ...ref, type: 'text', text: bootstrap });
    },
  };
};

async function setup(ctx) {
  if (!ctx || !ctx.skill || typeof ctx.skill.transform !== 'function') {
    return;
  }

  try {
    const skills = [];
    if (fs.existsSync(allcodeSkillsDir)) {
      for (const entry of fs.readdirSync(allcodeSkillsDir, { withFileTypes: true })) {
        if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
        const skillPath = path.join(allcodeSkillsDir, entry.name, 'SKILL.md');
        if (!fs.existsSync(skillPath)) continue;
        const { frontmatter, content } = extractAndStripFrontmatter(fs.readFileSync(skillPath, 'utf8'));
        skills.push({
          id: entry.name,
          name: frontmatter.name || entry.name,
          ...(frontmatter.description ? { description: frontmatter.description } : {}),
          ...(frontmatter['disable-model-invocation'] === 'true' ? { autoinvoke: false } : {}),
          path: skillPath,
          content,
        });
      }
    }
    await ctx.skill.transform((draft) => {
      for (const skill of skills) {
        try {
          draft.add(skill);
        } catch (err) {
          console.error(`[allcode] skill "${skill.id}" rejected by host, skipping:`, err);
        }
      }
    });
  } catch (err) {
    console.error('[allcode] skill registration failed:', err);
  }

  if (!ctx.session || typeof ctx.session.hook !== 'function') {
    return;
  }

  const injectBootstrap = async (event) => {
    try {
      const bootstrap = getBootstrapContent(V2_MAPPING);
      if (!bootstrap || !event.messages || !event.messages.length) return;
      const firstUser = event.messages.find(m => m.role === 'user');
      if (firstUser && (!firstUser.content || !firstUser.content.length)) return;
      if (firstUser?.content.some(p => p.type === 'text' && p.text && p.text.startsWith(BOOTSTRAP_MARKER))) return;

      if (typeof ctx.session.get === 'function' && await isChildSession(
        (id) => ctx.session.get({ sessionID: id }),
        event.sessionID,
      )) return;

      if (firstUser) {
        firstUser.content.unshift({ type: 'text', text: bootstrap });
      } else {
        event.messages.push({ role: 'user', content: [{ type: 'text', text: bootstrap }] });
      }
    } catch (err) {
      console.error('[allcode] session hook failed:', err);
    }
  };

  for (const hookName of ['context', 'compaction', 'generate']) {
    try {
      await ctx.session.hook(hookName, injectBootstrap);
    } catch (err) {
      console.error(`[allcode] session hook registration failed (${hookName}):`, err);
    }
  }
}

export default {
  id: 'allcode',
  server: AllcodePlugin,
  setup,
};
