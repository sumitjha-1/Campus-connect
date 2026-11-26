import { getTransporter } from '../config/mail.js';
import ApiError from '../utils/ApiError.js';
import { escapeHtml } from '../utils/sanitize.js';

export async function sendMail({ to, subject, text, html }) {
  const transporter = getTransporter();
  try {
    await transporter.sendMail({ from: process.env.MAIL_FROM, to, subject, text, html });
  } catch (err) {
    console.error('Email send failed:', err.code || err.message);
    throw new ApiError(502, 'Could not send the email. Please try again shortly.');
  }
}

const REASON = { register: 'verify your email address', reset: 'reset your password' };

export function sendOtpEmail(to, name, code, purpose) {
  const reason = REASON[purpose] || 'continue';
  return sendMail({
    to,
    subject: `Your Campus Connect code: ${code}`,
    text: `Hi ${name},\n\nUse this code to ${reason}: ${code}\nIt expires in 10 minutes. If you did not ask for it, ignore this email.\n\nCampus Connect`,
    html: `<p>Hi ${escapeHtml(name)},</p><p>Use this code to ${reason}:</p><p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p><p>It expires in 10 minutes. If you did not ask for it, ignore this email.</p><p>Campus Connect</p>`,
  });
}
export function sendDecisionEmail(to, name, approved, reason) {
  const link = `${process.env.CLIENT_ORIGIN}/account`;
  const subject = approved ? 'Your Campus Connect account is approved' : 'Your student ID was not approved';
  const text = approved
    ? `Hi ${name},\n\nYour GBU student ID has been approved. You can now use every Campus Connect tool: ${link}\n\nCampus Connect`
    : `Hi ${name},\n\nWe could not approve your student ID.${reason ? `\nReason: ${reason}` : ''}\nPlease upload a clear photo of your GBU ID card again: ${link}\n\nCampus Connect`;
  const html = approved
    ? `<p>Hi ${escapeHtml(name)},</p><p>Your GBU student ID has been approved. You can now use every Campus Connect tool.</p><p><a href="${link}">Open Campus Connect</a></p>`
    : `<p>Hi ${escapeHtml(name)},</p><p>We could not approve your student ID.</p>${reason ? `<p><b>Reason:</b> ${escapeHtml(reason)}</p>` : ''}<p>Please upload a clear photo of your GBU ID card again.</p><p><a href="${link}">Open Campus Connect</a></p>`;
  return sendMail({ to, subject, text, html });
}
export function sendNotice({ to, name, subject, lines, cta }) {
  const url = cta ? `${process.env.CLIENT_ORIGIN}${cta.path}` : '';
  const text = [`Hi ${name},`, '', ...lines, ...(cta ? ['', `${cta.label}: ${url}`] : []), '', 'Campus Connect'].join('\n');
  const html =
    `<p>Hi ${escapeHtml(name)},</p>` +
    lines.map((l) => `<p>${escapeHtml(l)}</p>`).join('') +
    (cta ? `<p><a href="${url}">${escapeHtml(cta.label)}</a></p>` : '') +
    '<p>Campus Connect</p>';
  return sendMail({ to, subject: subject.replace(/[\r\n]+/g, ' ').slice(0, 150), text, html });
}
export async function sendBulk({ bcc, subject, lines, cta }) {
  const transporter = getTransporter();
  const account = `${process.env.CLIENT_ORIGIN}/account`;
  const url = cta ? `${process.env.CLIENT_ORIGIN}${cta.path}` : '';
  const footer = `You get this because you are a verified Campus Connect student. Turn these emails off in your account: ${account}`;
  const text = ['Hi there,', '', ...lines, ...(cta ? ['', `${cta.label}: ${url}`] : []), '', footer].join('\n');
  const html =
    '<p>Hi there,</p>' +
    lines.map((l) => `<p>${escapeHtml(l)}</p>`).join('') +
    (cta ? `<p><a href="${url}">${escapeHtml(cta.label)}</a></p>` : '') +
    `<p style="color:#667;font-size:12px">You get this because you are a verified Campus Connect student. <a href="${account}">Turn these emails off</a> in your account.</p>`;
  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to: process.env.MAIL_FROM,
      bcc,
      subject: subject.replace(/[\r\n]+/g, ' ').slice(0, 150),
      text,
      html,
      headers: { Precedence: 'bulk' },
    });
  } catch (err) {
    console.error('Bulk email failed:', err.code || err.message);
    throw new ApiError(502, 'Could not send the email');
  }
}