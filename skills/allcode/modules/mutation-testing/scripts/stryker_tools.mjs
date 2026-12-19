#!/usr/bin/env node
/**
 * stryker_tools.mjs — Diff-scoped targeting, static config preflight, and
 * fail-closed StrykerJS mutation report gating.
 *
 * Subcommands:
 *   scope [--base <ref>] [--ranges] [--json]
 *   preflight [--root <dir>] [--config <file>] [--platform <os>] [--strict] [--json]
 *   gate <report.json> [--min-score <N>] [--min-covered-score <N>] [--fail-on-survived]
 *        [--changed-only] [--base <ref>] [--max-survived <K>] [--json]
 *
 * Exit codes:
 *   0 = clean / pass
 *   1 = blocking config conflict, threshold breach, or survivors (--fail-on-survived)
 *   2 = unable to run, malformed input, or zero evaluable mutants (fail closed)
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SUPPORTED_CONFIG_FILES = [
  'stryker.conf.json',
  'stryker.conf.js',
  'stryker.conf.mjs',
  'stryker.conf.cjs',
  'stryker.config.json',
  'stryker.config.js',
  'stryker.config.mjs',
  'stryker.config.cjs',
  '.stryker.conf.json',
  '.stryker.conf.js',
  '.stryker.conf.mjs',
  '.stryker.conf.cjs',
  '.stryker.config.json',
  '.stryker.config.js',
  '.stryker.config.mjs',
  '.stryker.config.cjs',
];

const MUTATABLE_EXT_RE = /\.(cjs|mjs|js|ts|mts|cts|jsx|tsx|html|vue|svelte)$/i;
const DECLARATION_FILE_RE = /\.d\.(ts|mts|cts)$/i;
const EXCLUDED_DIR_RE =
  /(^|\/)(node_modules|dist|build|out|coverage|reports|\.stryker-tmp|stryker-tmp|\.git|__tests__|__mocks__|test|tests|e2e)(\/|$)/i;
const TEST_FILE_RE = /\.(test|spec|e2e|it)\.[^.]+$/i;
const MUTATION_RANGE_RE = /(.*?):((\d+)(?::(\d+))?-(\d+)(?::(\d+))?)$/;
const GLOB_MAGIC_RE = /[*?{}[\]!+()@]/;

const KNOWN_STATUSES = new Set([
  'Killed',
  'Timeout',
  'Survived',
  'NoCoverage',
  'RuntimeError',
  'CompileError',
  'Ignored',
  'Pending',
]);

class ToolError extends Error {
  constructor(message, code = 2) {
    super(message);
    this.exitCode = code;
  }
}

function normalizePosix(filePath) {
  return filePath.replace(/\\/g, '/').replace(/^\.\//, '');
}

function git(cwd, args, { allowDiffExit = false } = {}) {
  try {
    return execFileSync('git', ['-c', 'core.fsmonitor=false', ...args], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (err) {
    if (allowDiffExit && err.status === 1 && typeof err.stdout === 'string') {
      return err.stdout;
    }
    return null;
  }
}

function resolveGitMergeBase(cwd, explicitBase) {
  const top = git(cwd, ['rev-parse', '--show-toplevel'])?.trim();
  if (!top) {
    throw new ToolError('not inside a git repository');
  }
  const candidates = explicitBase ? [explicitBase] : ['origin/main', 'main', 'HEAD'];
  for (const ref of candidates) {
    const mb = git(top, ['merge-base', ref, 'HEAD'])?.trim();
    if (mb) {
      return { top, mergeBase: mb, baseRef: ref };
    }
  }
  throw new ToolError(
    explicitBase
      ? `no merge-base found against '${explicitBase}'`
      : 'could not resolve git base ref (origin/main, main, or HEAD)',
  );
}

export function isMutatableProductionFile(relPath) {
  const norm = normalizePosix(relPath);
  if (!MUTATABLE_EXT_RE.test(norm) || DECLARATION_FILE_RE.test(norm)) {
    return false;
  }
  if (EXCLUDED_DIR_RE.test(norm) || TEST_FILE_RE.test(norm)) {
    return false;
  }
  return true;
}

function mergeLineRanges(ranges) {
  if (!ranges.length) return [];
  const sorted = [...ranges].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = sorted[i];
    if (curr[0] <= prev[1] + 1) {
      prev[1] = Math.max(prev[1], curr[1]);
    } else {
      merged.push([...curr]);
    }
  }
  return merged;
}

function parseUnifiedHunkRanges(diffText) {
  const ranges = [];
  for (const line of diffText.split(/\r?\n/)) {
    const match = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (!match) continue;
    const start = Number(match[1]);
    const count = match[2] === undefined ? 1 : Number(match[2]);
    if (count > 0 && start >= 1) {
      ranges.push([start, start + count - 1]);
    }
  }
  return mergeLineRanges(ranges);
}

export function computeScope(cwd, { base, ranges = false } = {}) {
  const { top, mergeBase, baseRef } = resolveGitMergeBase(cwd, base);
  const trackedRaw = git(top, ['diff', '--name-only', '--diff-filter=ACMR', mergeBase, '--']);
  const untrackedRaw = git(top, ['ls-files', '--others', '--exclude-standard']);
  if (trackedRaw === null || untrackedRaw === null) {
    throw new ToolError('failed to enumerate git changed files');
  }

  const trackedFiles = trackedRaw
    .split(/\r?\n/)
    .map(normalizePosix)
    .filter(Boolean)
    .filter(isMutatableProductionFile);
  const untrackedFiles = untrackedRaw
    .split(/\r?\n/)
    .map(normalizePosix)
    .filter(Boolean)
    .filter(isMutatableProductionFile);

  const trackedSet = new Set(trackedFiles);
  const targets = [];

  if (ranges) {
    for (const file of trackedFiles.sort()) {
      const diff = git(top, ['diff', '--unified=0', mergeBase, '--', file]);
      const merged = diff ? parseUnifiedHunkRanges(diff) : [];
      if (merged.length === 0) {
        targets.push(file);
      } else {
        for (const [start, end] of merged) {
          targets.push(`${file}:${start}-${end}`);
        }
      }
    }
    for (const file of untrackedFiles.sort()) {
      if (!trackedSet.has(file)) {
        targets.push(file);
      }
    }
  } else {
    const all = new Set([...trackedFiles, ...untrackedFiles]);
    targets.push(...[...all].sort());
  }

  return {
    root: top,
    baseRef,
    mergeBase,
    ranges,
    targets,
    mutateCsv: targets.join(','),
  };
}

function stripJsComments(source) {
  let out = '';
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    const next = source[i + 1];
    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false;
        out += ch;
      }
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
      } else if (ch === '\n') {
        out += '\n';
      }
      continue;
    }
    if (inSingle || inDouble || inTemplate) {
      out += ch;
      if (ch === '\\') {
        if (i + 1 < source.length) out += source[++i];
      } else if (inSingle && ch === "'") {
        inSingle = false;
      } else if (inDouble && ch === '"') {
        inDouble = false;
      } else if (inTemplate && ch === '`') {
        inTemplate = false;
      }
      continue;
    }
    if (ch === '/' && next === '/') {
      inLineComment = true;
      i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i++;
      continue;
    }
    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === '`') inTemplate = true;
    out += ch;
  }
  return out;
}

function extractStaticJsConfig(rawText) {
  const clean = stripJsComments(rawText);
  const config = {};

  const boolKeys = ['ignoreStatic', 'inPlace', 'allowEmpty', 'incremental', 'disableBail'];
  for (const key of boolKeys) {
    const m = new RegExp(`(?:^|[,{\\s])${key}\\s*:\\s*(true|false)\\b`).exec(clean);
    if (m) config[key] = m[1] === 'true';
  }

  const strKeys = ['testRunner', 'coverageAnalysis', 'tempDirName', 'tsconfigFile', 'packageManager'];
  for (const key of strKeys) {
    const m = new RegExp(`(?:^|[,{\\s])${key}\\s*:\\s*(['"\`])([^'"\`]+)\\1`).exec(clean);
    if (m) config[key] = m[2];
  }

  const arrKeys = ['plugins', 'appendPlugins', 'checkers', 'ignorers', 'testFiles', 'mutate'];
  for (const key of arrKeys) {
    const m = new RegExp(`(?:^|[,{\\s])${key}\\s*:\\s*(\\[[\\s\\S]*?\\])`).exec(clean);
    if (m) {
      const items = [];
      const itemRe = /(['"`])((?:\\.|(?!\1)[^\\])*)\1/g;
      let im;
      while ((im = itemRe.exec(m[1]))) {
        items.push(im[2]);
      }
      config[key] = items;
    }
  }

  const threshMatch = /(?:^|[,\s{])thresholds\s*:\s*\{([\s\S]*?)\}/.exec(clean);
  if (threshMatch) {
    const t = {};
    for (const tk of ['high', 'low', 'break']) {
      const tm = new RegExp(`(?:^|[,\\s])${tk}\\s*:\\s*(null|\\d+(?:\\.\\d+)?)`).exec(threshMatch[1]);
      if (tm) t[tk] = tm[1] === 'null' ? null : Number(tm[1]);
    }
    config.thresholds = t;
  }

  const vitestMatch = /(?:^|[,\s{])vitest\s*:\s*\{([\s\S]*?)\}/.exec(clean);
  if (vitestMatch) {
    const rm = /(?:^|[,\s])related\s*:\s*(true|false)\b/.exec(vitestMatch[1]);
    if (rm) config.vitest = { related: rm[1] === 'true' };
  }

  const jestMatch = /(?:^|[,\s{])jest\s*:\s*\{([\s\S]*?)\}/.exec(clean);
  if (jestMatch) {
    const rm = /(?:^|[,\s])enableFindRelatedTests\s*:\s*(true|false)\b/.exec(jestMatch[1]);
    if (rm) config.jest = { enableFindRelatedTests: rm[1] === 'true' };
  }

  return config;
}

function readJsonFile(filePath, label) {
  let raw;
  try {
    raw = fs.readFileSync(filePath, 'utf8');
  } catch (err) {
    throw new ToolError(`cannot read ${label} (${filePath}): ${err.message}`);
  }
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new ToolError(`invalid JSON in ${label} (${filePath}): ${err.message}`);
  }
}

export function runPreflight({
  root = process.cwd(),
  configFile,
  platform = process.platform,
} = {}) {
  const absRoot = path.resolve(root);
  if (!fs.existsSync(absRoot)) {
    throw new ToolError(`root directory does not exist: ${absRoot}`);
  }

  let pkg = null;
  const pkgPath = path.join(absRoot, 'package.json');
  if (fs.existsSync(pkgPath)) {
    pkg = readJsonFile(pkgPath, 'package.json');
  }

  let chosenConfig = null;
  if (configFile) {
    const resolved = path.resolve(absRoot, configFile);
    if (!fs.existsSync(resolved)) {
      throw new ToolError(`config file not found: ${resolved}`);
    }
    chosenConfig = resolved;
  } else {
    for (const candidate of SUPPORTED_CONFIG_FILES) {
      const p = path.join(absRoot, candidate);
      if (fs.existsSync(p)) {
        chosenConfig = p;
        break;
      }
    }
  }

  let options = {};
  let configMode = 'none';
  if (chosenConfig) {
    if (chosenConfig.toLowerCase().endsWith('.json')) {
      options = readJsonFile(chosenConfig, path.basename(chosenConfig));
      if (!options || typeof options !== 'object' || Array.isArray(options)) {
        throw new ToolError(`Stryker config must be a JSON object: ${chosenConfig}`);
      }
      configMode = 'json';
    } else {
      options = extractStaticJsConfig(fs.readFileSync(chosenConfig, 'utf8'));
      configMode = 'static-js';
    }
  }

  const errors = [];
  const warnings = [];
  const addErr = (code, message) => errors.push({ code, message });
  const addWarn = (code, message) => warnings.push({ code, message });

  const testRunner = options.testRunner ?? 'command';
  const coverageAnalysis = options.coverageAnalysis ?? 'perTest';
  const checkers = Array.isArray(options.checkers) ? options.checkers : [];
  const ignorers = Array.isArray(options.ignorers) ? options.ignorers : [];
  const testFiles = Array.isArray(options.testFiles) ? options.testFiles : [];
  const plugins = Array.isArray(options.plugins) ? options.plugins : null;
  const appendPlugins = Array.isArray(options.appendPlugins) ? options.appendPlugins : [];
  const hasPnpmLock = fs.existsSync(path.join(absRoot, 'pnpm-lock.yaml')) || options.packageManager === 'pnpm';

  // 1. ignoreStatic requires coverageAnalysis === 'perTest' (options-validator.ts)
  if (options.ignoreStatic === true && coverageAnalysis !== 'perTest') {
    addErr(
      'ignore-static-requires-per-test',
      `ignoreStatic=true is unsupported with coverageAnalysis="${coverageAnalysis}"; set coverageAnalysis="perTest".`,
    );
  }

  // 2. thresholds.high >= thresholds.low (options-validator.ts)
  const high = options.thresholds?.high ?? 80;
  const low = options.thresholds?.low ?? 60;
  if (typeof high === 'number' && typeof low === 'number' && high < low) {
    addErr(
      'thresholds-high-below-low',
      `thresholds.high (${high}) must be >= thresholds.low (${low}).`,
    );
  }

  // 3. command runner rejects --testFiles (command-test-runner.ts)
  if (String(testRunner).toLowerCase() === 'command' && testFiles.length > 0) {
    addErr(
      'command-runner-no-test-files',
      'The "command" testRunner does not support testFiles; configure a dedicated runner plugin or remove testFiles.',
    );
  }

  // 4. mutate glob + range validation (options-validator.ts)
  if (Array.isArray(options.mutate)) {
    for (let i = 0; i < options.mutate.length; i++) {
      const pattern = String(options.mutate[i]);
      const m = MUTATION_RANGE_RE.exec(pattern);
      if (!m) continue;
      const [, filePart, rangeStr, startStr, , endStr] = m;
      if (GLOB_MAGIC_RE.test(filePart)) {
        addErr(
          'mutate-glob-with-range',
          `mutate[${i}] "${pattern}" combines a glob with a line range; separate globs and line ranges.`,
        );
        continue;
      }
      const start = Number(startStr);
      const end = Number(endStr);
      if (start < 1) {
        addErr(
          'mutate-range-start',
          `mutate[${i}] "${rangeStr}" starts at line ${start}, but lines start at 1.`,
        );
      }
      if (start > end) {
        addErr(
          'mutate-range-order',
          `mutate[${i}] "${rangeStr}" has start line (${start}) > end line (${end}).`,
        );
      }
    }
  }

  // 5. pnpm cannot auto-resolve @stryker-mutator/* plugins (troubleshooting.md)
  const needsPluginResolution =
    String(testRunner).toLowerCase() !== 'command' || checkers.length > 0;
  const hasOnlyWildcardPlugins =
    !plugins || (plugins.length === 1 && plugins[0] === '@stryker-mutator/*') || plugins.length === 0;
  if (hasPnpmLock && needsPluginResolution && hasOnlyWildcardPlugins && appendPlugins.length === 0) {
    addErr(
      'pnpm-explicit-plugins-required',
      'pnpm detected without explicit plugin names; list plugins explicitly (for example ["@stryker-mutator/vitest-runner", "@stryker-mutator/typescript-checker"]).',
    );
  }

  // 6. Windows Jest dot-dir trap (troubleshooting.md)
  const tempDir = options.tempDirName ?? '.stryker-tmp';
  if (
    platform === 'win32' &&
    String(testRunner).toLowerCase() === 'jest' &&
    options.inPlace !== true &&
    String(tempDir).startsWith('.')
  ) {
    addWarn(
      'windows-jest-hidden-temp-dir',
      `Windows + Jest ignores hidden "${tempDir}" folders (0 tests or 0% score); set tempDirName: "stryker-tmp" or inPlace: true.`,
    );
  }

  // 7. TypeScript project without typescript-checker
  const tsconfigPath = path.join(absRoot, options.tsconfigFile ?? 'tsconfig.json');
  if (fs.existsSync(tsconfigPath) && !checkers.includes('typescript')) {
    addWarn(
      'missing-typescript-checker',
      'TypeScript config found without checkers: ["typescript"]; uncompilable mutants may run as false survivors.',
    );
  }

  // 8. Angular project without angular ignorer
  const allDeps = {
    ...(pkg?.dependencies ?? {}),
    ...(pkg?.devDependencies ?? {}),
  };
  if (allDeps['@angular/core'] && !ignorers.includes('angular')) {
    addWarn(
      'missing-angular-ignorer',
      '@angular/core detected without ignorers: ["angular"]; signal input/output/model/query options can break the Angular compiler.',
    );
  }

  // 9. Related-tests filter caveat on Jest / Vitest
  if (
    (String(testRunner).toLowerCase() === 'vitest' && options.vitest?.related !== false) ||
    (String(testRunner).toLowerCase() === 'jest' && options.jest?.enableFindRelatedTests !== false)
  ) {
    addWarn(
      'related-tests-caveat',
      `${testRunner} filters related tests by static import graph; tests calling HTTP/IPC boundaries indirectly need an import or related=false.`,
    );
  }

  return {
    root: absRoot,
    configFile: chosenConfig ? path.relative(absRoot, chosenConfig).replace(/\\/g, '/') : null,
    configMode,
    testRunner,
    coverageAnalysis,
    errors,
    warnings,
  };
}

export function evaluateReport(
  reportPath,
  {
    minScore = null,
    minCoveredScore = null,
    failOnSurvived = false,
    changedOnly = false,
    base,
    maxSurvived = 20,
    cwd = process.cwd(),
  } = {},
) {
  if (!reportPath) {
    throw new ToolError('gate requires a path to a Stryker JSON report');
  }
  const absReport = path.resolve(cwd, reportPath);
  if (!fs.existsSync(absReport)) {
    throw new ToolError(`report file not found: ${absReport}`);
  }
  const report = readJsonFile(absReport, 'mutation report');
  if (!report || typeof report !== 'object' || Array.isArray(report)) {
    throw new ToolError('mutation report root must be a JSON object');
  }
  if (!report.files || typeof report.files !== 'object' || Array.isArray(report.files)) {
    throw new ToolError('mutation report missing "files" object');
  }

  let changedSet = null;
  if (changedOnly) {
    const scope = computeScope(cwd, { base, ranges: false });
    changedSet = new Set(scope.targets);
  }

  const testNamesById = new Map();
  if (report.testFiles && typeof report.testFiles === 'object') {
    for (const testFile of Object.values(report.testFiles)) {
      if (!testFile || !Array.isArray(testFile.tests)) continue;
      for (const t of testFile.tests) {
        if (t && t.id !== undefined) {
          testNamesById.set(String(t.id), t.name ?? String(t.id));
        }
      }
    }
  }

  const counts = {
    killed: 0,
    timeout: 0,
    survived: 0,
    noCoverage: 0,
    runtimeError: 0,
    compileError: 0,
    ignored: 0,
    pending: 0,
  };
  let unreasonedIgnored = 0;
  const survivors = [];

  for (const [rawFile, fileEntry] of Object.entries(report.files)) {
    const normFile = normalizePosix(rawFile);
    if (changedSet !== null && !changedSet.has(normFile)) {
      continue;
    }
    if (!fileEntry || !Array.isArray(fileEntry.mutants)) {
      throw new ToolError(`file entry "${rawFile}" missing "mutants" array`);
    }
    for (const mutant of fileEntry.mutants) {
      if (!mutant || typeof mutant !== 'object' || !KNOWN_STATUSES.has(mutant.status)) {
        throw new ToolError(
          `invalid or unknown mutant status "${mutant?.status}" in "${rawFile}"`,
        );
      }
      switch (mutant.status) {
        case 'Killed':
          counts.killed++;
          break;
        case 'Timeout':
          counts.timeout++;
          break;
        case 'Survived':
          counts.survived++;
          survivors.push(formatSurvivor(normFile, mutant, testNamesById));
          break;
        case 'NoCoverage':
          counts.noCoverage++;
          survivors.push(formatSurvivor(normFile, mutant, testNamesById));
          break;
        case 'RuntimeError':
          counts.runtimeError++;
          break;
        case 'CompileError':
          counts.compileError++;
          break;
        case 'Ignored':
          counts.ignored++;
          if (!mutant.statusReason || !String(mutant.statusReason).trim()) {
            unreasonedIgnored++;
          }
          break;
        case 'Pending':
          counts.pending++;
          break;
      }
    }
  }

  const detected = counts.killed + counts.timeout;
  const undetected = counts.survived + counts.noCoverage;
  const totalEvaluated = detected + undetected;
  const coveredEvaluated = detected + counts.survived;
  const totalMutants =
    totalEvaluated + counts.runtimeError + counts.compileError + counts.ignored + counts.pending;

  if (totalEvaluated === 0) {
    throw new ToolError(
      'zero evaluable mutants (all mutants ignored/errored or report empty); failing closed',
    );
  }

  const mutationScore = (detected / totalEvaluated) * 100;
  const mutationScoreBasedOnCoveredCode =
    coveredEvaluated > 0 ? (detected / coveredEvaluated) * 100 : null;

  const reportBreak =
    typeof report.thresholds?.break === 'number' && Number.isFinite(report.thresholds.break)
      ? report.thresholds.break
      : null;
  const effectiveMinScore = minScore !== null ? minScore : reportBreak;

  const failures = [];
  if (effectiveMinScore !== null && mutationScore < effectiveMinScore) {
    failures.push(
      `mutationScore ${mutationScore.toFixed(2)}% is below threshold ${effectiveMinScore}%`,
    );
  }
  if (
    minCoveredScore !== null &&
    (mutationScoreBasedOnCoveredCode === null || mutationScoreBasedOnCoveredCode < minCoveredScore)
  ) {
    const got =
      mutationScoreBasedOnCoveredCode === null
        ? 'n/a'
        : `${mutationScoreBasedOnCoveredCode.toFixed(2)}%`;
    failures.push(
      `mutationScoreBasedOnCoveredCode ${got} is below threshold ${minCoveredScore}%`,
    );
  }
  if (failOnSurvived && undetected > 0) {
    failures.push(
      `${undetected} undetected mutant(s) remaining (${counts.survived} Survived, ${counts.noCoverage} NoCoverage)`,
    );
  }

  survivors.sort((a, b) => {
    if (a.status !== b.status) return a.status === 'Survived' ? -1 : 1;
    return a.file.localeCompare(b.file) || a.line - b.line || a.column - b.column;
  });

  const ignoredRatio = totalMutants > 0 ? counts.ignored / totalMutants : 0;

  return {
    reportFile: path.relative(cwd, absReport).replace(/\\/g, '/'),
    changedOnly,
    totalMutants,
    totalEvaluated,
    counts,
    mutationScore,
    mutationScoreBasedOnCoveredCode,
    effectiveMinScore,
    minCoveredScore,
    unreasonedIgnored,
    ignoredRatio,
    survivors: survivors.slice(0, maxSurvived),
    totalSurvivors: survivors.length,
    failures,
    passed: failures.length === 0,
  };
}

function formatSurvivor(file, mutant, testNamesById) {
  const line = mutant.location?.start?.line ?? 0;
  const column = mutant.location?.start?.column ?? 0;
  const coveredBy = Array.isArray(mutant.coveredBy)
    ? mutant.coveredBy.map((id) => testNamesById.get(String(id)) ?? String(id))
    : [];
  return {
    id: String(mutant.id ?? ''),
    file,
    line,
    column,
    status: mutant.status,
    mutatorName: mutant.mutatorName ?? 'Unknown',
    replacement: mutant.replacement ?? '',
    static: Boolean(mutant.static),
    coveredByCount: coveredBy.length,
    coveredBySample: coveredBy.slice(0, 3),
  };
}

function parseCliArgs(argv) {
  const [command, ...rest] = argv;
  if (!command || command === '--help' || command === '-h') {
    return { command: 'help', flags: {}, positional: [] };
  }
  const flags = {};
  const positional = [];
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      if (['ranges', 'json', 'strict', 'fail-on-survived', 'changed-only'].includes(key)) {
        flags[key] = true;
      } else {
        const val = rest[++i];
        if (val === undefined || val.startsWith('--')) {
          throw new ToolError(`--${key} requires a value`);
        }
        flags[key] = val;
      }
    } else {
      positional.push(arg);
    }
  }
  return { command, flags, positional };
}

function parseNumberFlag(val, flagName) {
  if (val === undefined) return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) {
    throw new ToolError(`--${flagName} must be a non-negative number`);
  }
  return num;
}

function printHelp() {
  console.log(`Usage:
  node stryker_tools.mjs scope [--base <ref>] [--ranges] [--json]
  node stryker_tools.mjs preflight [--root <dir>] [--config <file>] [--platform <os>] [--strict] [--json]
  node stryker_tools.mjs gate <report.json> [--min-score <N>] [--min-covered-score <N>] [--fail-on-survived] [--changed-only] [--base <ref>] [--max-survived <K>] [--json]`);
}

function main() {
  try {
    const { command, flags, positional } = parseCliArgs(process.argv.slice(2));
    if (command === 'help') {
      printHelp();
      process.exit(0);
    }

    if (command === 'scope') {
      const res = computeScope(process.cwd(), {
        base: flags.base,
        ranges: Boolean(flags.ranges),
      });
      if (flags.json) {
        console.log(JSON.stringify(res, null, 2));
      } else if (res.targets.length === 0) {
        console.log('MUTATE_SCOPE: none (no changed production JS/TS/HTML/Vue/Svelte files)');
      } else {
        console.log(`MUTATE_SCOPE (${res.targets.length}): ${res.mutateCsv}`);
      }
      process.exit(0);
    }

    if (command === 'preflight') {
      const res = runPreflight({
        root: flags.root ?? process.cwd(),
        configFile: flags.config,
        platform: flags.platform ?? process.platform,
      });
      const failed = res.errors.length > 0 || (Boolean(flags.strict) && res.warnings.length > 0);
      if (flags.json) {
        console.log(JSON.stringify(res, null, 2));
      } else {
        console.log(
          `STRYKER_PREFLIGHT: config=${res.configFile ?? 'none'} (${res.configMode}) runner=${res.testRunner} coverage=${res.coverageAnalysis} errors=${res.errors.length} warnings=${res.warnings.length}`,
        );
        for (const e of res.errors) console.error(`  ERROR [${e.code}] ${e.message}`);
        for (const w of res.warnings) console.warn(`  WARN  [${w.code}] ${w.message}`);
      }
      process.exit(failed ? 1 : 0);
    }

    if (command === 'gate') {
      const maxSurvRaw = parseNumberFlag(flags['max-survived'], 'max-survived');
      const res = evaluateReport(positional[0], {
        minScore: parseNumberFlag(flags['min-score'], 'min-score'),
        minCoveredScore: parseNumberFlag(flags['min-covered-score'], 'min-covered-score'),
        failOnSurvived: Boolean(flags['fail-on-survived']),
        changedOnly: Boolean(flags['changed-only']),
        base: flags.base,
        maxSurvived: maxSurvRaw === null ? 20 : Math.floor(maxSurvRaw),
      });
      if (flags.json) {
        console.log(JSON.stringify(res, null, 2));
      } else {
        const coveredPct =
          res.mutationScoreBasedOnCoveredCode === null
            ? 'n/a'
            : `${res.mutationScoreBasedOnCoveredCode.toFixed(2)}%`;
        console.log(
          `MUTATION_GATE: ${res.passed ? 'PASS' : 'FAIL'} score=${res.mutationScore.toFixed(2)}% covered=${coveredPct} killed=${res.counts.killed} timeout=${res.counts.timeout} survived=${res.counts.survived} noCoverage=${res.counts.noCoverage} ignored=${res.counts.ignored} errors=${res.counts.compileError + res.counts.runtimeError}`,
        );
        if (res.unreasonedIgnored > 0) {
          console.log(
            `  AUDIT: ${res.unreasonedIgnored} Ignored mutant(s) have no disable reason.`,
          );
        }
        if (res.ignoredRatio > 0.1) {
          console.log(
            `  AUDIT: ${(res.ignoredRatio * 100).toFixed(1)}% of mutants are Ignored — verify suppressions.`,
          );
        }
        for (const f of res.failures) console.log(`  BREACH: ${f}`);
        for (const s of res.survivors) {
          const covInfo = s.static
            ? 'static'
            : s.status === 'NoCoverage'
              ? 'uncovered'
              : `coveredBy ${s.coveredByCount} test(s)`;
          console.log(
            `  [${s.status}] ${s.file}:${s.line}:${s.column} [${s.mutatorName}] -> ${JSON.stringify(s.replacement)} (${covInfo})`,
          );
        }
        if (res.totalSurvivors > res.survivors.length) {
          console.log(
            `  ... ${res.totalSurvivors - res.survivors.length} more survivor(s) omitted (raise --max-survived)`,
          );
        }
      }
      process.exit(res.passed ? 0 : 1);
    }

    throw new ToolError(`unknown subcommand "${command}"`);
  } catch (err) {
    if (err instanceof ToolError) {
      console.error(`stryker_tools: ${err.message}`);
      process.exit(err.exitCode);
    }
    console.error(`stryker_tools: unexpected error: ${err?.message ?? err}`);
    process.exit(2);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
