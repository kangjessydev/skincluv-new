#!/usr/bin/env node

/**
 * KruAI Lifecycle Hook Engine (v0.4.0)
 * Zero-dependency, multi-IDE payload aware, fail-closed security guards.
 *
 * Modes:
 *   - destructive-guard   (PreToolUse on run_command / Bash)
 *   - readonly-boundary   (PreToolUse on edit_file / write_file / run_command / Edit / Write / Bash)
 *   - hard-batch-cap      (PreToolUse on edit_file / write_file / Edit / Write)
 *   - diff-allowlist      (PreToolUse on run_command / Bash)
 *   - post-edit-lint      (PostToolUse stub)
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const mode = process.argv[2] || '';

function normalizePath(p) {
  return String(p || '').replace(/\\/g, '/');
}

function resolveRepoRoot(payload) {
  if (payload && typeof payload.cwd === 'string' && payload.cwd.trim()) {
    return path.resolve(payload.cwd);
  }
  if (payload && Array.isArray(payload.workspacePaths) && payload.workspacePaths[0]) {
    return path.resolve(payload.workspacePaths[0]);
  }
  const cwd = process.cwd();
  // Antigravity sets hook process cwd to the directory containing hooks.json (.agents/)
  if (path.basename(cwd) === '.agents') {
    return path.dirname(cwd);
  }
  return cwd;
}

function extractContext(payload) {
  const isClaude = Boolean(payload && payload.tool_name && payload.hook_event_name);
  const isCursor = Boolean(payload && payload.hook_event_name === 'beforeShellExecution');

  const toolName = String(
    (payload && payload.toolCall && payload.toolCall.name) ||
      (payload && payload.tool_name) ||
      (isCursor ? 'beforeShellExecution' : '')
  );

  const args =
    (payload && payload.toolCall && payload.toolCall.args) ||
    (payload && payload.tool_input) ||
    payload ||
    {};

  const command = String(args.CommandLine || args.command || '');
  const filePath = normalizePath(args.Path || args.file_path || args.TargetFile || '');
  const repoRoot = resolveRepoRoot(payload);

  return { isClaude, isCursor, toolName, command, filePath, repoRoot };
}

function emitDecision(ctx, decision, reason = '') {
  if (ctx && ctx.isClaude) {
    const mapped = decision === 'force_ask' ? 'ask' : decision;
    const out = {
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: mapped,
      },
    };
    if (reason) {
      out.hookSpecificOutput.permissionDecisionReason = reason;
    }
    console.log(JSON.stringify(out));
    return;
  }

  if (ctx && ctx.isCursor) {
    const mapped = decision === 'allow' ? 'allow' : 'deny';
    const out = { permission: mapped };
    if (reason) {
      out.user_message = reason;
      out.agent_message = reason;
    }
    console.log(JSON.stringify(out));
    return;
  }

  // Default: Antigravity hooks.json contract
  const out = { decision };
  if (reason) {
    out.reason = reason;
  }
  console.log(JSON.stringify(out));
}

function isDocPath(p) {
  const rel = normalizePath(p);
  return /(^|\/)(docs\/|\.agents\/|CHANGELOG\.md$|README(\.id)?\.md$)/.test(rel);
}

function isProtectedLockPath(p) {
  const rel = normalizePath(p);
  return /(^|\/)\.agents\/(\.readonly-session|\.diff-allowlist|\.batch-anchor|hooks\.json|scripts\/kruai-hook\.mjs)$/.test(
    rel
  );
}

function isRuntimeArtifactPath(p) {
  const rel = normalizePath(p);
  return /(^|\/)\.agents\/(\.readonly-session|\.diff-allowlist|\.batch-anchor|\.backup\/)/.test(rel);
}

function getAllChangedFiles(repoRoot) {
  const files = new Set();
  const gitCalls = [
    ['diff', '--name-only'],
    ['diff', '--cached', '--name-only'],
    ['ls-files', '--others', '--exclude-standard'],
  ];

  for (const args of gitCalls) {
    try {
      const out = execFileSync('git', args, {
        cwd: repoRoot,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      });
      for (const line of out.split(/\r?\n/)) {
        const trimmed = normalizePath(line.trim());
        if (trimmed && !isRuntimeArtifactPath(trimmed)) {
          files.add(trimmed);
        }
      }
    } catch {
      // Ignore if not a git repository or git command unavailable
    }
  }
  return [...files];
}

function checkDestructiveGuard(ctx) {
  const cmd = ctx.command;
  if (!cmd) {
    return emitDecision(ctx, 'allow');
  }

  const patterns = [
    /\bgit\s+push\b[^\n]*\s(-f|--force|--force-with-lease)\b/i,
    /\bgit\s+reset\s+--hard\b/i,
    /\bgit\s+clean\b[^\n]*\s-[a-zA-Z]*f/i,
    /\bDROP\s+(TABLE|DATABASE|SCHEMA|VIEW)\b/i,
    /\bTRUNCATE\b/i,
    /\bDELETE\s+FROM\s+\S+\s*(;|$)/i,
    /\brm\s+((-[a-zA-Z]*r[a-zA-Z]*f[a-zA-Z]*|-[a-zA-Z]*f[a-zA-Z]*r[a-zA-Z]*)|(-r\s+-f|-f\s+-r))\s+(\/|\.|~|\*)(\s|$|\/)/i,
  ];

  const matched = patterns.some((re) => re.test(cmd));
  if (matched) {
    return emitDecision(
      ctx,
      'force_ask',
      'Perintah destruktif/berisiko tinggi terdeteksi oleh KruAI destructive-command-guard.'
    );
  }
  return emitDecision(ctx, 'allow');
}

function checkReadonlyBoundary(ctx) {
  const agentsDir = path.join(ctx.repoRoot, '.agents');
  const lockFile = path.join(agentsDir, '.readonly-session');
  const isReadonlyActive =
    process.env.KRUAI_READONLY_ROLE === '1' || fs.existsSync(lockFile);

  // Branch A: Shell command check (run_command / Bash / beforeShellExecution)
  if (ctx.command && !ctx.filePath) {
    const cmd = ctx.command;
    const tampersLock =
      /(\.agents\/(\.readonly-session|\.diff-allowlist|\.batch-anchor|hooks\.json|scripts\/kruai-hook\.mjs))/.test(
        cmd
      ) &&
      /\b(rm|mv|cp|sed|perl|tee|truncate|chmod|node|python|python3)\b|>>?/.test(cmd);

    if (tampersLock) {
      return emitDecision(
        ctx,
        'deny',
        'Anti-Self-Tampering: agen dilarang memodifikasi atau menghapus file gembok/hook KruAI via shell.'
      );
    }

    if (!isReadonlyActive) {
      return emitDecision(ctx, 'allow');
    }

    const mutatingInlineScript =
      /\b(node|python|python3|ruby|perl)\s+-[ec]\b/i.test(cmd) &&
      /\b(writeFile|writeFileSync|appendFile|unlink|rmSync|rmdir|rename|open\([^)]*['"][wa])/i.test(
        cmd
      );
    const mutatingShell =
      mutatingInlineScript ||
      /(^|[;&|]\s*)(rm|mv|cp|touch|mkdir|chmod|chown|patch|truncate)\b|\bsed\s+-i\b|\bperl\s+-i\b|\btee\b|\bgit\s+(apply|checkout\s+--|reset|commit|push)\b|(?<![2&])>>?\s*[^\s&]/i.test(
        cmd
      );
    if (mutatingShell) {
      return emitDecision(
        ctx,
        'force_ask',
        'Mode Read-Only aktif: perintah shell yang berpotensi menulis/mengubah berkas memerlukan izin eksplisit.'
      );
    }
    return emitDecision(ctx, 'allow');
  }

  // Branch B: File edit/write check
  if (isProtectedLockPath(ctx.filePath)) {
    return emitDecision(
      ctx,
      'deny',
      `Anti-Self-Tampering: agen dilarang mengubah file gembok atau konfigurasi hook ${ctx.filePath}`
    );
  }

  if (!isReadonlyActive) {
    return emitDecision(ctx, 'allow');
  }

  const allowedInReadonly = /(^|\/)(docs\/(reports|handoff)\/|CHANGELOG\.md$|docs\/decisions\.md$)/.test(
    ctx.filePath
  );
  if (allowedInReadonly) {
    return emitDecision(ctx, 'allow');
  }

  return emitDecision(
    ctx,
    'deny',
    `Mode Read-Only aktif: peran auditor/asisten dilarang menulis kode ke ${ctx.filePath}`
  );
}

function checkHardBatchCap(ctx) {
  if (!ctx.filePath || isDocPath(ctx.filePath)) {
    return emitDecision(ctx, 'allow');
  }

  const anchorPath = path.join(ctx.repoRoot, '.agents', '.batch-anchor');
  let verifiedAtMs = 0;
  if (fs.existsSync(anchorPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(anchorPath, 'utf8'));
      const ts = Date.parse(parsed.verifiedAt || '');
      if (!Number.isNaN(ts)) {
        verifiedAtMs = ts;
      }
    } catch {
      verifiedAtMs = 0;
    }
  }

  const allChanged = getAllChangedFiles(ctx.repoRoot).filter((f) => !isDocPath(f));
  const batchChanged = allChanged.filter((relFile) => {
    if (!verifiedAtMs) {
      return true;
    }
    try {
      const stat = fs.statSync(path.join(ctx.repoRoot, relFile));
      return stat.mtimeMs > verifiedAtMs;
    } catch {
      return true;
    }
  });

  const relTarget = normalizePath(
    path.isAbsolute(ctx.filePath) ? path.relative(ctx.repoRoot, ctx.filePath) : ctx.filePath
  );
  const alreadyInBatch = batchChanged.some(
    (f) => f === relTarget || ctx.filePath.endsWith(`/${f}`)
  );

  if (batchChanged.length >= 3 && !alreadyInBatch) {
    return emitDecision(
      ctx,
      'force_ask',
      `Hard Batch Cap (>=3 file kode berubah sejak verifikasi terakhir): jalankan build/tes lalu 'npx kruai verify-mark' sebelum mengedit ${ctx.filePath}`
    );
  }
  return emitDecision(ctx, 'allow');
}

function checkDiffAllowlist(ctx) {
  const cmd = ctx.command;
  if (!/\bgit\s+(commit|push)\b/i.test(cmd)) {
    return emitDecision(ctx, 'allow');
  }

  const allowlistPath = path.join(ctx.repoRoot, '.agents', '.diff-allowlist');
  if (!fs.existsSync(allowlistPath)) {
    return emitDecision(ctx, 'allow');
  }

  const allow = new Set(
    fs
      .readFileSync(allowlistPath, 'utf8')
      .split(/\r?\n/)
      .map((s) => normalizePath(s.trim()))
      .filter((s) => s && !s.startsWith('#'))
  );

  const changed = getAllChangedFiles(ctx.repoRoot);
  const extra = changed.filter((f) => !allow.has(f));

  if (extra.length > 0) {
    return emitDecision(
      ctx,
      'force_ask',
      `File di luar .agents/.diff-allowlist terdeteksi (unstaged/staged/untracked): ${extra.join(', ')}`
    );
  }
  return emitDecision(ctx, 'allow');
}

function main() {
  if (mode === 'post-edit-lint') {
    console.log('{}');
    return;
  }

  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    raw += chunk;
  });
  process.stdin.on('end', () => {
    const isSecurityCritical =
      mode === 'destructive-guard' ||
      mode === 'readonly-boundary' ||
      mode === 'diff-allowlist';

    try {
      const payload = raw.trim() ? JSON.parse(raw) : {};
      const ctx = extractContext(payload);

      switch (mode) {
        case 'destructive-guard':
          return checkDestructiveGuard(ctx);
        case 'readonly-boundary':
          return checkReadonlyBoundary(ctx);
        case 'hard-batch-cap':
          return checkHardBatchCap(ctx);
        case 'diff-allowlist':
          return checkDiffAllowlist(ctx);
        default:
          return emitDecision(
            ctx,
            'force_ask',
            `Mode KruAI hook tidak dikenali: '${mode}'.`
          );
      }
    } catch (err) {
      if (isSecurityCritical) {
        console.log(
          JSON.stringify({
            decision: 'force_ask',
            reason: `KruAI hook (${mode}) gagal memproses payload JSON (fail-closed): ${err.message}`,
          })
        );
      } else {
        console.log(JSON.stringify({ decision: 'allow' }));
      }
    }
  });
}

main();
