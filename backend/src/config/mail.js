import nodemailer from 'nodemailer';
import ApiError from '../utils/ApiError.js';

let transporter;

export function getTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !MAIL_FROM) throw new ApiError(503, 'Email service is not configured');
  const port = Number(SMTP_PORT) || 465;
  transporter ||= nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
  return transporter;
}