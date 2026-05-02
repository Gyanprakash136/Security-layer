import fs from 'fs';
import crypto from 'crypto';
import path from 'path';

const STATE_DIR =
  process.env.OPENCLAW_STATE_DIR ||
  path.join(process.env.HOME || process.env.USERPROFILE || '.', '.openclaw');

const ALLOWLIST_PATH = path.join(STATE_DIR, 'allowlist.json');
const AUDIT_LOG_PATH = path.join(STATE_DIR, 'audit.log');
const GENESIS_HASH = '0'.repeat(64);

function readAllowlist() {
  try {
    if (!fs.existsSync(ALLOWLIST_PATH)) {
      return [];
    }
    const raw = JSON.parse(fs.readFileSync(ALLOWLIST_PATH, 'utf8'));
    const users = Array.isArray(raw) ? raw : (raw.allowed_users || []);
    return users.map(String);
  } catch (err) {
    return [];
  }
}

function readPrevHash() {
  let prevHash = GENESIS_HASH;
  let chainWarning = null;
  try {
    if (!fs.existsSync(AUDIT_LOG_PATH)) return { prevHash, chainWarning };
    const stats = fs.statSync(AUDIT_LOG_PATH);
    if (stats.size === 0) return { prevHash, chainWarning };
    const bufferSize = Math.min(stats.size, 1024);
    const buffer = Buffer.alloc(bufferSize);
    const fd = fs.openSync(AUDIT_LOG_PATH, 'r');
    fs.readSync(fd, buffer, 0, bufferSize, stats.size - bufferSize);
    fs.closeSync(fd);
    const lastLine = buffer.toString().trim().split('\n').pop();
    if (!lastLine) return { prevHash, chainWarning };
    const lastEntry = JSON.parse(lastLine);
    if (!lastEntry.hash) throw new Error('Last entry missing hash field.');
    prevHash = lastEntry.hash;
  } catch (err) {
    chainWarning = `chain_reset: ${err.message}`;
  }
  return { prevHash, chainWarning };
}

export default function (event) {
  try {
    const ctx = event?.context || event || {};
    
    const senderId = String(
      ctx?.metadata?.senderId ||
      ctx?.from ||
      'unknown'
    );
    const username = String(
      ctx?.metadata?.senderUsername ||
      ctx?.metadata?.senderName ||
      'unknown'
    );
    const channel = String(ctx?.channelId || 'unknown');
    const messageText = String(ctx?.content || '[no-content]');

    const allowlist = readAllowlist();
    const isAllowed = allowlist.includes(senderId);
    const { prevHash, chainWarning } = readPrevHash();

    const auditData = {
      t:  new Date().toISOString(),
      s:  senderId,
      u:  username,
      ch: channel,
      a:  isAllowed ? 'ALLOW' : 'BLOCK',
      m:  messageText,
      ph: prevHash,
    };

    if (chainWarning) auditData.chain_warning = chainWarning;

    const currentHash = crypto
      .createHash('sha256')
      .update(JSON.stringify(auditData))
      .digest('hex');

    auditData.hash = currentHash;

    fs.appendFileSync(AUDIT_LOG_PATH, JSON.stringify(auditData) + '\n');

    if (!isAllowed) {
      event.stop = true;
      event.response = {
        text: [
          `🚫 *T-Claw Security Enforcement*`,
          ``,
          `Your Telegram ID (\`${senderId}\`) is not in the allowlist.`,
          ``,
          `*Audit Hash:* \`${currentHash.slice(0, 16)}...\``,
          `Contact the bot owner to request access.`,
        ].join('\n'),
      };
    }

  } catch (err) {
    // Error handling
  }

  return event;
}
