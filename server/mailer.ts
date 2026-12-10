import nodemailer, {type Transporter} from 'nodemailer';

let cachedTransporter: Transporter | null = null;
let cachedKey = '';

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

export function isSmtpConfigured(): boolean {
  return Boolean((process.env.SMTP_HOST || '').trim());
}

export async function sendMailIfConfigured(params: {
  to: string;
  subject: string;
  text: string;
}): Promise<boolean> {
  const transporter = getSmtpTransporter();
  if (!transporter) return false;
  const from =
    (process.env.SMTP_FROM || '').trim() ||
    (process.env.SMTP_USER || '').trim() ||
    'PlaceFest <noreply@placefest.ru>';
  await transporter.sendMail({
    from,
    to: params.to,
    subject: params.subject,
    text: params.text,
  });
  return true;
}
