import fs from 'node:fs';
import path from 'node:path';
import {ImapFlow} from 'imapflow';
import nodemailer, {type SendMailOptions, type Transporter} from 'nodemailer';

const INLINE_LOGO_CID = 'placefest-logo';
let cachedLogoBuffer: Buffer | null | undefined;

function loadPwaLogoBuffer(): Buffer | null {
  if (cachedLogoBuffer !== undefined) return cachedLogoBuffer;
  const candidates = [
    path.resolve(process.cwd(), 'public', 'logo.png'),
    path.resolve(process.cwd(), 'dist', 'logo.png'),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        cachedLogoBuffer = fs.readFileSync(filePath);
        return cachedLogoBuffer;
      }
    } catch {
      // ignore read failure and try next candidate
    }
  }
  cachedLogoBuffer = null;
  return null;
}

function resolvePublicLogoUrl(): string | null {
  const configured = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (!configured || configured === 'MY_APP_URL') return null;
  try {
    const parsed = new URL(configured);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '::1'
    ) {
      return null;
    }
    return `${parsed.origin}/logo.png`;
  } catch {
    return null;
  }
}

let cachedTransporter: Transporter | null = null;
let cachedKey = '';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafeHttpUrl(rawUrl: string | undefined): rawUrl is string {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function linkifyEscapedLine(rawLine: string): string {
  const urlRegex = /(https?:\/\/[^\s<>'"]+)/g;
  let result = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = urlRegex.exec(rawLine)) !== null) {
    const before = rawLine.slice(lastIndex, match.index);
    const matchedUrl = match[0].replace(/[.,;:!?)]+$/, '');
    const trailing = match[0].slice(matchedUrl.length);
    result += escapeHtml(before);
    if (isSafeHttpUrl(matchedUrl)) {
      const safeHref = escapeHtml(matchedUrl);
      result += `<a href="${safeHref}" style="color:#ff5f00;text-decoration:underline;word-break:break-all;">${safeHref}</a>`;
    } else {
      result += escapeHtml(matchedUrl);
    }
    result += escapeHtml(trailing);
    lastIndex = match.index + match[0].length;
  }
  result += escapeHtml(rawLine.slice(lastIndex));
  return result;
}

function parseFromHeader(rawFrom: string): {name: string; email: string} {
  const trimmed = rawFrom.trim();
  const angleMatch = trimmed.match(/^(.*)<([^>]+)>$/);
  if (angleMatch) {
    return {
      name: angleMatch[1].trim().replace(/^["']|["']$/g, '') || 'PlaceFest',
      email: angleMatch[2].trim(),
    };
  }
  return {name: 'PlaceFest', email: trimmed};
}

export function isValidSimpleEmail(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 254 || /[\r\n\0\s<>]/.test(trimmed)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function parseArchiveBccList(excludeEmail?: string): string[] {
  const raw = (process.env.SMTP_ARCHIVE_BCC || '').trim();
  if (!raw) return [];
  const excluded = (excludeEmail || '').trim().toLowerCase();
  const unique = new Set<string>();
  for (const part of raw.split(/[,;]/)) {
    const email = part.trim().toLowerCase();
    if (isValidSimpleEmail(email) && email !== excluded) {
      unique.add(email);
    }
  }
  return Array.from(unique);
}

function buildTransactionalHtml(
  subject: string,
  text: string,
  options?: {actionUrl?: string; actionLabel?: string; logoSrc?: string | null},
): string {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((block) => {
      const lines = block
        .split('\n')
        .map((line) => linkifyEscapedLine(line))
        .join('<br />');
      return `<p style="margin:0 0 14px;color:#1f2328;font-size:15px;line-height:1.55;">${lines}</p>`;
    })
    .join('');

  let actionBlock = '';
  if (options?.actionUrl && isSafeHttpUrl(options.actionUrl)) {
    const safeUrl = escapeHtml(options.actionUrl.trim());
    const safeLabel = escapeHtml((options.actionLabel || 'Открыть ссылку').trim());
    actionBlock = `
      <div style="margin:20px 0 18px;">
        <a href="${safeUrl}" style="display:inline-block;padding:12px 22px;background:#ff5f00;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;border-radius:999px;">
          ${safeLabel}
        </a>
      </div>
      <p style="margin:0 0 14px;color:#6b7280;font-size:12px;line-height:1.5;word-break:break-all;">
        Если кнопка не открывается, перейдите по ссылке:<br />
        <a href="${safeUrl}" style="color:#ff5f00;text-decoration:underline;">${safeUrl}</a>
      </p>`;
  }

  const safeLogoSrc = options?.logoSrc
    ? options.logoSrc.startsWith('cid:') || isSafeHttpUrl(options.logoSrc)
      ? escapeHtml(options.logoSrc)
      : null
    : null;
  const logoImgHtml = safeLogoSrc
    ? `<td style="width:36px;padding-right:10px;vertical-align:middle;"><img src="${safeLogoSrc}" width="28" height="28" alt="PlaceFest" style="display:block;border-radius:7px;background:#ffffff;border:0;" /></td>`
    : '';

  return `<!doctype html>
<html lang="ru">
<head><meta charset="utf-8" /><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:24px 12px;background-color:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;border:1px solid #e5e7eb;overflow:hidden;">
    <tr>
      <td style="padding:18px 24px;background:#141517;color:#ffffff;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0">
          <tr>
            ${logoImgHtml}
            <td style="vertical-align:middle;font-size:16px;font-weight:700;letter-spacing:-0.01em;color:#ffffff;">PlaceFest</td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;">
        <h1 style="margin:0 0 16px;font-size:18px;line-height:1.35;color:#111214;">${escapeHtml(subject)}</h1>
        ${paragraphs}
        ${actionBlock}
      </td>
    </tr>
    <tr>
      <td style="padding:14px 24px;border-top:1px solid #eef0f2;font-size:12px;color:#6b7280;">
        Автоматическое сервисное уведомление портала PlaceFest.
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function getSmtpTransporter(): Transporter | null {
  const host = (process.env.SMTP_HOST || '').trim();
  const user = (process.env.SMTP_USER || '').trim();
  const pass = process.env.SMTP_PASS || '';
  if (!host) return null;

  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const cacheSignature = `${host}:${port}:${secure}:${user}`;

  if (cachedTransporter && cachedKey === cacheSignature) {
    return cachedTransporter;
  }

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure,
    ...(user ? {auth: {user, pass}} : {}),
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
  });
  cachedKey = cacheSignature;
  return cachedTransporter;
}

function deriveDefaultImapHost(smtpHost: string): string {
  const clean = smtpHost.trim().toLowerCase();
  if (!clean) return '';
  if (clean.startsWith('smtp.')) {
    return `imap.${clean.slice(5)}`;
  }
  return smtpHost.trim();
}

interface ResolvedImapConfig {
  enabled: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  sentFolder: string;
}

function resolveImapConfig(): ResolvedImapConfig {
  const saveSentEnv = (process.env.IMAP_SAVE_SENT || '').trim().toLowerCase();
  const explicitlyDisabled = saveSentEnv === 'false' || saveSentEnv === '0' || saveSentEnv === 'off';
  const explicitHost = (process.env.IMAP_HOST || '').trim();
  const smtpHost = (process.env.SMTP_HOST || '').trim();
  const host = explicitHost || deriveDefaultImapHost(smtpHost);
  const rawPort = Number(process.env.IMAP_PORT || 993);
  const port = Number.isInteger(rawPort) && rawPort >= 1 && rawPort <= 65535 ? rawPort : 993;
  const rawSecure = (process.env.IMAP_SECURE || '').trim().toLowerCase();
  const secure =
    rawSecure === 'true' ? true : rawSecure === 'false' ? false : port !== 143;
  const user = (process.env.IMAP_USER || '').trim() || (process.env.SMTP_USER || '').trim();
  const pass = process.env.IMAP_PASS || process.env.SMTP_PASS || '';
  const sentFolder = (process.env.IMAP_SENT_FOLDER || '').trim();

  const hasCredentials = Boolean(host && user && pass);
  const enabled = !explicitlyDisabled && hasCredentials;

  return {enabled, host, port, secure, user, pass, sentFolder};
}

async function buildRawMimeMessage(mailOptions: SendMailOptions): Promise<Buffer> {
  const streamTransporter = nodemailer.createTransport({
    streamTransport: true,
    buffer: true,
    newline: 'windows',
  });
  const info = await streamTransporter.sendMail(mailOptions);
  if (Buffer.isBuffer(info.message)) {
    return info.message;
  }
  return Buffer.from(String(info.message || ''), 'utf8');
}

async function appendMessageToImapSent(rawMime: Buffer): Promise<{saved: boolean; error?: string}> {
  const cfg = resolveImapConfig();
  if (!cfg.enabled) {
    return {saved: false};
  }

  const client = new ImapFlow({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    logger: false,
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 12_000,
  });

  try {
    await client.connect();

    let targetFolder = cfg.sentFolder;
    if (!targetFolder) {
      const mailboxes = await client.list();
      const sentBox = mailboxes.find(
        (mb) =>
          mb.specialUse === '\\Sent' ||
          (Array.isArray(mb.flags) ? mb.flags.includes('\\Sent') : mb.flags?.has?.('\\Sent')),
      );
      if (sentBox?.path) {
        targetFolder = sentBox.path;
      } else {
        const fallbackCandidates = ['Sent', 'INBOX.Sent', 'Sent Items', 'Sent Messages', 'Отправленные'];
        const foundFallback = fallbackCandidates.find((candidate) =>
          mailboxes.some((mb) => mb.path.toLowerCase() === candidate.toLowerCase()),
        );
        targetFolder = foundFallback || 'Sent';
      }
    }

    const appended = await client.append(targetFolder, rawMime, ['\\Seen'], new Date());
    if (!appended) {
      return {saved: false, error: `IMAP APPEND вернул пустой ответ для папки «${targetFolder}»`};
    }
    return {saved: true};
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {saved: false, error: msg.slice(0, 240)};
  } finally {
    try {
      await client.logout();
    } catch {
      client.close();
    }
  }
}

export type EmailProviderKind = 'brevo' | 'resend' | 'smtp' | 'none';

export interface MailDeliveryResult {
  sent: boolean;
  provider: EmailProviderKind;
  error?: string;
  imapSaved: boolean;
  imapError?: string;
}

export function resetSmtpTransporterCache(): void {
  cachedTransporter = null;
  cachedKey = '';
}

export function getActiveEmailProvider(): EmailProviderKind {
  const preferred = (process.env.EMAIL_PROVIDER || '').trim().toLowerCase();
  if (preferred === 'brevo' && (process.env.BREVO_API_KEY || '').trim()) return 'brevo';
  if (preferred === 'resend' && (process.env.RESEND_API_KEY || '').trim()) return 'resend';
  if (preferred === 'smtp' && (process.env.SMTP_HOST || '').trim()) return 'smtp';

  if ((process.env.BREVO_API_KEY || '').trim()) return 'brevo';
  if ((process.env.RESEND_API_KEY || '').trim()) return 'resend';
  if ((process.env.SMTP_HOST || '').trim()) return 'smtp';
  return 'none';
}

export function isSmtpConfigured(): boolean {
  return getActiveEmailProvider() !== 'none';
}

export function getEmailConfigDetails(): {
  activeProvider: EmailProviderKind;
  preferredProvider: string;
  configured: boolean;
  hasBrevoKey: boolean;
  hasResendKey: boolean;
  hasSmtpPass: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpFrom: string;
  smtpReplyTo: string;
  smtpArchiveBcc: string;
  imapSaveSent: boolean;
  imapHost: string;
  imapEffectiveHost: string;
  imapPort: number;
  imapSecure: boolean;
  imapUser: string;
  hasImapPass: boolean;
  imapSentFolder: string;
  imapConfigured: boolean;
} {
  const port = Number(process.env.SMTP_PORT || 587);
  const saveSentEnv = (process.env.IMAP_SAVE_SENT || '').trim().toLowerCase();
  const imapSaveSent = !(saveSentEnv === 'false' || saveSentEnv === '0' || saveSentEnv === 'off');
  const resolvedImap = resolveImapConfig();
  return {
    activeProvider: getActiveEmailProvider(),
    preferredProvider: (process.env.EMAIL_PROVIDER || '').trim().toLowerCase() || 'auto',
    configured: isSmtpConfigured(),
    hasBrevoKey: Boolean((process.env.BREVO_API_KEY || '').trim()),
    hasResendKey: Boolean((process.env.RESEND_API_KEY || '').trim()),
    hasSmtpPass: Boolean((process.env.SMTP_PASS || '').trim()),
    smtpHost: (process.env.SMTP_HOST || '').trim(),
    smtpPort: Number.isFinite(port) && port > 0 ? port : 587,
    smtpSecure: process.env.SMTP_SECURE === 'true' || port === 465,
    smtpUser: (process.env.SMTP_USER || '').trim(),
    smtpFrom: (process.env.SMTP_FROM || '').trim() || 'PlaceFest <noreply@placefest.ru>',
    smtpReplyTo: (process.env.SMTP_REPLY_TO || '').trim(),
    smtpArchiveBcc: (process.env.SMTP_ARCHIVE_BCC || '').trim(),
    imapSaveSent,
    imapHost: (process.env.IMAP_HOST || '').trim(),
    imapEffectiveHost: resolvedImap.host,
    imapPort: resolvedImap.port,
    imapSecure: resolvedImap.secure,
    imapUser: (process.env.IMAP_USER || '').trim(),
    hasImapPass: Boolean((process.env.IMAP_PASS || '').trim()),
    imapSentFolder: resolvedImap.sentFolder,
    imapConfigured: resolvedImap.enabled,
  };
}

function resolveFromAddress(): string {
  return (
    (process.env.SMTP_FROM || '').trim() ||
    (process.env.SMTP_USER || '').trim() ||
    'PlaceFest <noreply@placefest.ru>'
  );
}

async function sendViaBrevo(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
  from: string;
  replyTo?: string;
  bcc: string[];
}): Promise<boolean> {
  const apiKey = (process.env.BREVO_API_KEY || '').trim();
  if (!apiKey) return false;
  const parsedFrom = parseFromHeader(params.from);
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: parsedFrom,
      to: [{email: params.to}],
      ...(params.bcc.length > 0 ? {bcc: params.bcc.map((email) => ({email}))} : {}),
      ...(params.replyTo ? {replyTo: parseFromHeader(params.replyTo)} : {}),
      subject: params.subject,
      textContent: params.text,
      htmlContent: params.html,
      headers: {
        'Auto-Submitted': 'auto-generated',
        'X-Auto-Response-Suppress': 'All',
      },
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Brevo API ${res.status}: ${errText.slice(0, 200)}`);
  }
  return true;
}

async function sendViaResend(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
  from: string;
  replyTo?: string;
  bcc: string[];
}): Promise<boolean> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) return false;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: params.from,
      to: [params.to],
      ...(params.bcc.length > 0 ? {bcc: params.bcc} : {}),
      ...(params.replyTo ? {reply_to: params.replyTo} : {}),
      subject: params.subject,
      text: params.text,
      html: params.html,
      headers: {
        'Auto-Submitted': 'auto-generated',
        'X-Auto-Response-Suppress': 'All',
      },
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Resend API ${res.status}: ${errText.slice(0, 200)}`);
  }
  return true;
}

export async function sendMailDetailed(params: {
  to: string;
  subject: string;
  text: string;
  actionUrl?: string;
  actionLabel?: string;
}): Promise<MailDeliveryResult> {
  const provider = getActiveEmailProvider();
  if (provider === 'none') {
    return {sent: false, provider: 'none', imapSaved: false};
  }

  const from = resolveFromAddress();
  const replyTo = (process.env.SMTP_REPLY_TO || '').trim() || undefined;
  const bcc = parseArchiveBccList(params.to);
  const logoBuffer = loadPwaLogoBuffer();
  const useInlineCid = provider === 'smtp' && Boolean(logoBuffer);
  const logoSrc = useInlineCid
    ? `cid:${INLINE_LOGO_CID}`
    : resolvePublicLogoUrl();
  const html = buildTransactionalHtml(params.subject, params.text, {
    actionUrl: params.actionUrl,
    actionLabel: params.actionLabel,
    logoSrc,
  });

  const mimeOptions: SendMailOptions = {
    from,
    to: params.to,
    ...(replyTo ? {replyTo} : {}),
    subject: params.subject,
    text: params.text,
    html,
    date: new Date(),
    ...(useInlineCid && logoBuffer
      ? {
          attachments: [
            {
              filename: 'logo.png',
              content: logoBuffer,
              contentType: 'image/png',
              cid: INLINE_LOGO_CID,
              contentDisposition: 'inline',
            },
          ],
        }
      : {}),
    headers: {
      'Auto-Submitted': 'auto-generated',
      'X-Auto-Response-Suppress': 'All',
    },
  };

  let sent = false;
  if (provider === 'brevo') {
    sent = await sendViaBrevo({...params, html, from, replyTo, bcc});
  } else if (provider === 'resend') {
    sent = await sendViaResend({...params, html, from, replyTo, bcc});
  } else {
    const transporter = getSmtpTransporter();
    if (!transporter) {
      return {sent: false, provider: 'smtp', error: 'SMTP не инициализирован', imapSaved: false};
    }
    const smtpInfo = await transporter.sendMail({
      ...mimeOptions,
      ...(bcc.length > 0 ? {bcc} : {}),
    });
    if (smtpInfo.messageId && mimeOptions.messageId === undefined) {
      mimeOptions.messageId = smtpInfo.messageId;
    }
    sent = true;
  }

  if (!sent) {
    return {sent: false, provider, imapSaved: false};
  }

  let imapSaved = false;
  let imapError: string | undefined;
  const imapCfg = resolveImapConfig();
  if (imapCfg.enabled) {
    try {
      const rawMime = await buildRawMimeMessage(mimeOptions);
      const appendRes = await appendMessageToImapSent(rawMime);
      imapSaved = appendRes.saved;
      imapError = appendRes.error;
      if (!appendRes.saved && appendRes.error) {
        console.warn('IMAP Sent append warning:', appendRes.error);
      }
    } catch (err) {
      imapError = err instanceof Error ? err.message.slice(0, 240) : String(err).slice(0, 240);
      console.warn('IMAP Sent append error:', imapError);
    }
  }

  return {
    sent: true,
    provider,
    imapSaved,
    ...(imapError ? {imapError} : {}),
  };
}

export async function sendMailIfConfigured(params: {
  to: string;
  subject: string;
  text: string;
  actionUrl?: string;
  actionLabel?: string;
}): Promise<boolean> {
  const res = await sendMailDetailed(params);
  return res.sent;
}
