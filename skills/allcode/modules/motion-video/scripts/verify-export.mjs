#!/usr/bin/env node
/**
 * Zero-dependency MP4 export technical verification helper.
 * Verifies MP4 container, H.264 yuv420p stream, dimensions, fps, audio policy (AAC),
 * duration tolerance, full ffmpeg decode, seek-first/middle/last framemd5, and SHA-256.
 *
 * Usage:
 *   node verify-export.mjs FILE '{"width":1920,"height":1080,"fps":30,"duration":15,"audio":"required"}'
 *
 * Adapted for Allcode from nexu-io/openmotion (Apache-2.0).
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execute = promisify(execFile);

export function validateExportExpectation(value) {
  if (
    !value ||
    !Number.isSafeInteger(value.width) ||
    value.width < 1 ||
    !Number.isSafeInteger(value.height) ||
    value.height < 1 ||
    !Number.isFinite(value.fps) ||
    value.fps < 1 ||
    value.fps > 240 ||
    !Number.isFinite(value.duration) ||
    value.duration <= 0 ||
    !['required', 'silent', 'optional'].includes(value.audio)
  ) {
    throw new Error('Expected export specification needs positive dimensions/duration, fps from 1 to 240, and audio required, silent or optional.');
  }
  return { width: value.width, height: value.height, fps: value.fps, duration: value.duration, audio: value.audio };
}

export function verificationBinaries() {
  const ffmpeg = process.env.HYPERFRAMES_FFMPEG_PATH || process.env.FFMPEG_PATH || 'ffmpeg';
  const sibling = path.join(path.dirname(ffmpeg), process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe');
  const ffprobe =
    process.env.HYPERFRAMES_FFPROBE_PATH ||
    process.env.FFPROBE_PATH ||
    (path.dirname(ffmpeg) !== '.' && existsSync(sibling) ? sibling : 'ffprobe');
  return { ffmpeg, ffprobe };
}

async function run(binary, args, signal) {
  return execute(binary, args, { encoding: 'utf8', timeout: 60_000, maxBuffer: 2 * 1024 * 1024, windowsHide: true, signal });
}

function rate(value) {
  if (typeof value !== 'string') return NaN;
  const parts = value.split('/').map(Number);
  return parts.length === 2 ? parts[0] / parts[1] : parts[0];
}

function processFailure(error) {
  const timedOut = error?.killed === true && error?.code == null;
  return {
    timedOut,
    unavailable: error?.code === 'ENOENT' || error?.code === 'EACCES',
    message: timedOut
      ? 'Verification process timed out (60 seconds).'
      : (error?.stderr || error?.message || String(error)).slice(-1600),
  };
}

export async function verifyExport(filename, expectation, binaries = verificationBinaries(), signal) {
  const checkedRun = (binary, args) =>
    run(binary, binaries.localOnly ? ['-protocol_whitelist', 'file,pipe', ...args] : args, signal);

  if (
    typeof expectation === 'number' &&
    (!Number.isFinite(expectation) ||
      expectation < 0.5 ||
      expectation > 60 ||
      Math.abs(expectation * 24 - Math.round(expectation * 24)) > 0.001)
  ) {
    throw new Error('Expected duration for legacy exports must be 0.5-60 seconds, aligned to 24 fps; use a JSON specification for native exports.');
  }

  const expected = validateExportExpectation(
    typeof expectation === 'number' ? { width: 540, height: 960, fps: 24, duration: expectation, audio: 'silent' } : expectation
  );
  const { width, height, fps, duration: expectedDuration } = expected;
  const report = {
    scope: 'technical',
    status: 'failed',
    file: path.resolve(filename),
    expected,
    checks: [],
    remainingChecks: [
      'Inspect final-file frames against the brief and storyboard.',
      'Play the exported MP4 through, seek, and replay in the target browser/player.',
      'Check intended sound, audible content and synchronization against the brief; optional audio does not prove a requested soundtrack exists.',
    ],
  };

  const check = (name, passed, details, reason = 'expectation_mismatch') =>
    report.checks.push({ name, status: passed ? 'passed' : 'failed', details, ...(passed ? {} : { reason }) });

  const failure = (name, error) => {
    const detail = processFailure(error);
    let reason = 'process_error';
    if (detail.unavailable) reason = 'tool_unavailable';
    else if (detail.timedOut) reason = 'timeout';
    else if (name === 'full-decode' && /error while decoding|invalid data found|decoding error/i.test(detail.message)) {
      reason = 'decoder_error';
    }
    report.checks.push({ name, status: detail.unavailable ? 'not_run' : 'failed', details: detail.message, reason });
  };

  const finish = () => {
    report.status = report.checks.some((c) => c.status === 'failed')
      ? 'failed'
      : report.checks.some((c) => c.status === 'not_run')
        ? 'blocked'
        : 'passed';
    return report;
  };

  let before;
  try {
    before = await stat(report.file);
    check('file', before.isFile() && before.size > 0, `${before.size} bytes`);
    if (!before.isFile() || !before.size) return finish();
  } catch (error) {
    check('file', false, error.message, 'io_error');
    return finish();
  }

  let probe;
  try {
    const result = await checkedRun(binaries.ffprobe, ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', report.file]);
    if (result.stderr.trim()) throw new Error(result.stderr);
    probe = JSON.parse(result.stdout);
    check('probe', true, 'ffprobe read stream and container metadata.');
  } catch (error) {
    failure('probe', error);
    report.checks.push({ name: 'decode-and-seek', status: 'not_run', details: 'Requires readable stream metadata.' });
    return finish();
  }

  const video = (probe.streams || []).filter((s) => s.codec_type === 'video');
  const audio = (probe.streams || []).filter((s) => s.codec_type === 'audio');
  check('mp4-container', String(probe.format?.format_name || '').split(',').includes('mp4'), String(probe.format?.format_name));
  check(
    'video-stream',
    video.length === 1 && video[0]?.codec_name === 'h264' && video[0]?.pix_fmt === 'yuv420p',
    `${video.length} video stream(s); ${video[0]?.codec_name}; ${video[0]?.pix_fmt}`
  );
  check('dimensions', video[0]?.width === width && video[0]?.height === height, `${video[0]?.width}x${video[0]?.height}`);
  check(
    'frame-rate',
    Math.abs(rate(video[0]?.r_frame_rate) - fps) < 0.001 && Math.abs(rate(video[0]?.avg_frame_rate) - fps) < 0.001,
    `nominal=${video[0]?.r_frame_rate}; average=${video[0]?.avg_frame_rate}`
  );
  check(
    'audio',
    (expected.audio === 'silent' ? audio.length === 0 : expected.audio === 'required' ? audio.length > 0 : true) &&
      audio.every((stream) => stream.codec_name === 'aac'),
    expected.audio === 'required' && audio.length === 0
      ? 'Missing required audio track: the MP4 contains no audio streams.'
      : `${audio.length} audio stream(s); policy=${expected.audio}; codecs=${audio.map((stream) => stream.codec_name).join(',')}`,
    audio.length === 0 ? 'missing_audio' : expected.audio === 'silent' ? 'unexpected_audio' : 'audio_codec'
  );

  const containerSeconds = Number(probe.format?.duration ?? NaN);
  const seconds = Number(video[0]?.duration ?? containerSeconds);
  const tolerance = Math.max(0.1, 1 / fps);
  const withinTolerance = (duration) => Number.isFinite(duration) && Math.abs(duration - expectedDuration) <= tolerance + 1e-6;
  const hasContainerDuration = Number.isFinite(containerSeconds);
  const containerDetails = hasContainerDuration ? `; container=${containerSeconds}s` : '';
  check(
    'duration',
    withinTolerance(seconds) && (!hasContainerDuration || withinTolerance(containerSeconds)),
    `actual=${seconds}s; expected=${expectedDuration}s; tolerance=${tolerance}s${containerDetails}`
  );

  let seekFrameCount = Math.max(1, Math.ceil(expectedDuration * fps - 1e-8));
  try {
    const decoded = await checkedRun(binaries.ffmpeg, [
      '-hide_banner',
      '-loglevel',
      'error',
      '-nostdin',
      '-xerror',
      '-err_detect',
      'explode',
      '-i',
      report.file,
      '-map',
      '0:v:0',
      '-map',
      '0:a?',
      '-fps_mode',
      'passthrough',
      '-progress',
      'pipe:1',
      '-f',
      'null',
      '-',
    ]);
    if (decoded.stderr.trim()) throw new Error(decoded.stderr);
    const counts = [...decoded.stdout.matchAll(/^frame=(\d+)\s*$/gm)];
    const count = Number(counts.at(-1)?.[1]);
    const decodedDurationMatches = count > 0 && withinTolerance(count / fps);
    if (decodedDurationMatches) seekFrameCount = count;
    check('full-decode', count > 0, `${count} video frames and all audio streams decoded without reported errors.`, 'no_frames');
    check(
      'decoded-duration',
      decodedDurationMatches,
      `${count} decoded frames; expected=${Math.ceil(expectedDuration * fps - 1e-8)}`
    );
  } catch (error) {
    failure('full-decode', error);
  }

  const targets = [
    ['seek-first', 0],
    ['seek-middle', Math.floor(seekFrameCount / 2) / fps],
    ['seek-last', (seekFrameCount - 1) / fps],
  ];
  for (const [name, time] of targets) {
    try {
      const result = await checkedRun(binaries.ffmpeg, [
        '-hide_banner',
        '-loglevel',
        'error',
        '-nostdin',
        '-xerror',
        '-err_detect',
        'explode',
        '-ss',
        String(time),
        '-i',
        report.file,
        '-map',
        '0:v:0',
        '-frames:v',
        '1',
        '-an',
        '-f',
        'framemd5',
        'pipe:1',
      ]);
      if (result.stderr.trim()) throw new Error(result.stderr);
      check(name, /^\s*\d+,/m.test(result.stdout), `Seek and decode at ${time.toFixed(6)}s.`, 'no_frames');
    } catch (error) {
      failure(name, error);
    }
  }

  try {
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(report.file)) hash.update(chunk);
    report.sha256 = hash.digest('hex');
    const after = await stat(report.file);
    check(
      'unchanged-file',
      before.size === after.size && before.mtimeMs === after.mtimeMs && before.ino === after.ino,
      'File identity, size and modification time compared across verification.'
    );
  } catch (error) {
    check('unchanged-file', false, error.message);
  }
  return finish();
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  try {
    if (process.argv.length !== 4) {
      throw new Error('Usage: node verify-export.mjs FILE EXPECTATION_JSON_OR_LEGACY_SECONDS');
    }
    const report = await verifyExport(process.argv[2], JSON.parse(process.argv[3]));
    console.log(JSON.stringify(report, null, 2));
    if (report.status !== 'passed') process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
