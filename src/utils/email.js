import nodemailer from 'nodemailer';
import { SentEmailLog } from '../models/SentEmailLog.js';

export async function sendEmail({ to, subject, body }) {
  console.log(`[EMAIL NOTIFICATION SENT] To: ${to} | Subject: ${subject}`);
  
  // 1. Always log the email to MongoDB for simulation & testing purposes
  try {
    await SentEmailLog.create({
      to,
      subject,
      body
    });
  } catch (error) {
    console.error('Failed to log simulated email to MongoDB:', error);
  }

  // 2. Check if SMTP configuration exists in the environment
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = process.env.SMTP_PORT || 587;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const fromEmail = process.env.SMTP_FROM || 'no-reply@society-maintenance.com';

  if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: parseInt(smtpPort),
        secure: smtpPort == 465,
        auth: {
          user: smtpUser,
          pass: smtpPass
        }
      });

      await transporter.sendMail({
        from: fromEmail,
        to,
        subject,
        text: body,
        html: body.replace(/\n/g, '<br>')
      });
      console.log('Real email sent successfully via SMTP!');
    } catch (smtpError) {
      console.error('Failed to send real email via SMTP:', smtpError);
    }
  } else {
    console.log('SMTP credentials not configured. Email logged to simulated mailbox MongoDB collection.');
  }
}
export default sendEmail;
