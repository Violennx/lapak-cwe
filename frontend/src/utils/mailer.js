import nodemailer from 'nodemailer';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createTransporter() {
  const user = process.env.SMTP_EMAIL?.trim();
  const pass = process.env.SMTP_APP_PASSWORD?.replace(/\s+/g, '');

  if (!user || !pass) {
    throw new Error(
      'Konfigurasi email belum lengkap. Pastikan SMTP_EMAIL dan SMTP_APP_PASSWORD sudah diisi.'
    );
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  });
}

export async function sendOtpEmail({ to, name, otp }) {
  const transporter = createTransporter();
  const fromEmail = process.env.SMTP_EMAIL.trim();
  const displayName = (name || '').trim() || to.split('@')[0];

  await transporter.sendMail({
    from: `"Lapak CWE" <${fromEmail}>`,
    to,
    subject: 'Kode Verifikasi OTP - Lapak CWE',
    text: [
      `Halo ${displayName},`,
      '',
      `Kode verifikasi OTP untuk mengaktifkan akun Lapak CWE kamu adalah: ${otp}`,
      '',
      'Kode ini berlaku selama 10 menit. Jangan bagikan kode ini kepada siapa pun.',
      'Jika kamu tidak merasa mendaftar di Lapak CWE, abaikan email ini.',
    ].join('\n'),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px; background: #ffffff;">
        <div style="margin-bottom: 16px;">
          <span style="display: inline-block; background: #0d9488; color: #ffffff; font-weight: bold; padding: 6px 10px; border-radius: 8px; font-size: 14px; margin-right: 8px;">CWE</span>
          <strong style="font-size: 16px; color: #111827;">Verifikasi Akun Lapak CWE</strong>
        </div>
        <p style="font-size: 14px; color: #374151; margin: 0 0 12px;">Halo <strong>${escapeHtml(displayName)}</strong>,</p>
        <p style="font-size: 14px; color: #374151; margin: 0 0 16px;">Masukkan 6 digit kode OTP berikut untuk mengaktifkan akun Lapak CWE kamu:</p>
        <div style="margin: 20px 0; padding: 16px; text-align: center; background: #f0fdfa; border: 1px dashed #0d9488; border-radius: 10px;">
          <span style="font-size: 28px; font-weight: bold; letter-spacing: 8px; color: #0f766e;">${escapeHtml(otp)}</span>
        </div>
        <p style="font-size: 12px; color: #6b7280; margin: 0 0 8px;">Kode ini berlaku selama <strong>10 menit</strong>. Demi keamanan, jangan bagikan kode ini kepada siapa pun.</p>
        <p style="font-size: 12px; color: #9ca3af; margin: 16px 0 0;">Jika kamu tidak merasa mendaftar di Lapak CWE, silakan abaikan email ini.</p>
      </div>
    `,
  });
}