/**
 * [INPUT]: 命令行参数（dev | build | preview）；node_modules/astro/astro.js
 * [OUTPUT]: 以关闭遥测的环境启动 Astro CLI，透传退出码
 * [POS]: scripts/ 的启动包装器。规避本机 Astro 遥测配置目录不可写导致的 EPERM。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { ROOT } from './lib.mjs';

const args = process.argv.slice(2);
const astroBin = path.join(ROOT, 'node_modules', 'astro', 'astro.js');
const child = spawn(process.execPath, [astroBin, ...args], {
  stdio: 'inherit',
  env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
});
child.on('exit', (code) => process.exit(code ?? 0));
