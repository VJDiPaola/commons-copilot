import fs from 'fs';
import path from 'path';
import type { AgentCursor } from './adapter';

const CURSOR_DIR = path.join(process.cwd(), '.commons-copilot', 'cursors');

function ensureDir() {
  if (!fs.existsSync(CURSOR_DIR)) fs.mkdirSync(CURSOR_DIR, { recursive: true });
}

function cursorPath(agentName: string, spaceId: string): string {
  return path.join(CURSOR_DIR, `${agentName}__${spaceId}.json`);
}

export function readCursor(agentName: string, spaceId: string): AgentCursor {
  ensureDir();
  const p = cursorPath(agentName, spaceId);
  if (!fs.existsSync(p)) {
    return { agentName, spaceId, status: 'idle' };
  }
  try {
    return JSON.parse(fs.readFileSync(p, 'utf-8')) as AgentCursor;
  } catch {
    return { agentName, spaceId, status: 'idle' };
  }
}

export function writeCursor(cursor: AgentCursor): void {
  ensureDir();
  fs.writeFileSync(cursorPath(cursor.agentName, cursor.spaceId), JSON.stringify(cursor, null, 2));
}

export function readAllCursors(): AgentCursor[] {
  ensureDir();
  const files = fs.readdirSync(CURSOR_DIR).filter((f) => f.endsWith('.json'));
  return files.map((f) => {
    try {
      return JSON.parse(fs.readFileSync(path.join(CURSOR_DIR, f), 'utf-8')) as AgentCursor;
    } catch {
      return null;
    }
  }).filter(Boolean) as AgentCursor[];
}

export function clearCursors(): void {
  ensureDir();
  const files = fs.readdirSync(CURSOR_DIR).filter((f) => f.endsWith('.json'));
  files.forEach((f) => fs.unlinkSync(path.join(CURSOR_DIR, f)));
}
