#!/usr/bin/env node
// Starts Microsoft's Playwright MCP server (https://github.com/microsoft/playwright-mcp).
// In a Claude Code cloud session it uses the preinstalled Chromium and the session proxy.
// Anywhere else it runs with the package defaults.
const { existsSync } = require('fs');
const { spawn } = require('child_process');

const args = ['-y', '@playwright/mcp@0.0.88', '--isolated'];
const chromium = '/opt/pw-browsers/chromium';
if (existsSync(chromium)) {
  args.push('--headless', '--no-sandbox', '--executable-path', chromium);
  if (process.env.HTTPS_PROXY) args.push('--proxy-server', process.env.HTTPS_PROXY);
}

const server = spawn('npx', [...args, ...process.argv.slice(2)], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
server.on('exit', (code) => process.exit(code ?? 1));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal));
