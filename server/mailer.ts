import nodemailer, {type Transporter} from 'nodemailer';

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

function buildTransactionalHtml(subject: string, text: string): string {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((block) => {
      const lines = block
        .split('\n')
        .map((line) => escapeHtml(line))
        .join('<br />');
      return `<p style="margin:0 0 14px;color:#1f2328;font-size:15px;line-height:1.55;">${lines}</p>`;
    })
    .join('');

  return `<!doctype html>
<html lang="ru">
<head><meta charset="utf-8" /><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:24px 12px;background-color:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;border:1px solid #e5e7eb;overflow:hidden;">
    <tr>
      <td style="padding:20px 24px;background:#141517;color:#ffffff;">
        <span style="font-size:16px;font-weight:700;letter-spacing:-0.01em;">PlaceFest</span>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;">
        <h1 style="margin:0 0 16px;font-size:18px;line-height:1.35;color:#111214;">${escapeHtml(subject)}</h1>
        ${paragraphs}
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

export type EmailProviderKind = 'brevo' | 'resend' | 'smtp' | 'none';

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
} {
  const port = Number(process.env.SMTP_PORT || 587);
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

export async function sendMailIfConfigured(params: {
  to: string;
  subject: string;
  text: string;
}): Promise<boolean> {
  const provider = getActiveEmailProvider();
  if (provider === 'none') return false;

  const from = resolveFromAddress();
  const replyTo = (process.env.SMTP_REPLY_TO || '').trim() || undefined;
  const html = buildTransactionalHtml(params.subject, params.text);

  if (provider === 'brevo') {
    return sendViaBrevo({...params, html, from, replyTo});
  }
  if (provider === 'resend') {
    return sendViaResend({...params, html, from, replyTo});
  }

  const transporter = getSmtpTransporter();
  if (!transporter) return false;
  await transporter.sendMail({
    from,
    to: params.to,
    ...(replyTo ? {replyTo} : {}),
    subject: params.subject,
    text: params.text,
    html,
    headers: {
      'Auto-Submitted': 'auto-generated',
      'X-Auto-Response-Suppress': 'All',
    },
  });
  return true;
}
