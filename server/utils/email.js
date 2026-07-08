// ======================== EMAIL UTILITY ========================
// Nodemailer wrapper for sending emails (password reset, order confirmations, etc.)

import nodemailer from 'nodemailer';
import logger from './logger.js';

/**
 * Creates and returns a nodemailer transporter.
 */
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

/**
 * Sends an email.
 * @param {Object} options - { to, subject, html, text }
 */
export async function sendEmail({ to, subject, html, text }) {
  try {
    // If SMTP not configured, log instead of sending
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      logger.info(`📧 Email would be sent to ${to}: ${subject}`);
      logger.debug(`Email body: ${text || html}`);
      return { success: true, simulated: true };
    }

    const transporter = createTransporter();
    const info = await transporter.sendMail({
      from: `"Merkato Store" <${process.env.FROM_EMAIL || 'noreply@merkato.com'}>`,
      to,
      subject,
      html,
      text,
    });

    logger.info(`📧 Email sent: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    logger.error('Email send error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Sends a password reset email.
 */
export async function sendPasswordResetEmail(email, resetToken) {
  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;
  return sendEmail({
    to: email,
    subject: 'Merkato Store — Password Reset',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1e3a5f;">Password Reset Request</h2>
        <p>You requested to reset your password. Click the button below:</p>
        <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background: #ff9500; color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">
          Reset Password
        </a>
        <p style="color: #666; margin-top: 20px;">This link expires in 1 hour. If you didn't request this, ignore this email.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="color: #999; font-size: 12px;">© Merkato Store 2026</p>
      </div>
    `,
    text: `Reset your password: ${resetUrl}`,
  });
}

export default { sendEmail, sendPasswordResetEmail };
