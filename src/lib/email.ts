// ============================================
// Email Utility - Gmail SMTP via Nodemailer
// ============================================
import nodemailer from 'nodemailer';
import { getSettings } from './db';

export async function sendVerificationEmail(
  to: string,
  fullName: string,
  verificationToken: string,
  baseUrl: string
): Promise<boolean> {
  const settings = getSettings();
  
  if (!settings.smtpEmail || !settings.smtpPassword) {
    console.log(`[EMAIL SIMULATION] Verification link for ${fullName}: ${baseUrl}/auth/verify?token=${verificationToken}`);
    return true; // Simulate success when SMTP not configured
  }

  try {
    const transporter = nodemailer.createTransport({
      host: settings.smtpHost || 'smtp.gmail.com',
      port: settings.smtpPort || 587,
      secure: false,
      auth: {
        user: settings.smtpEmail,
        pass: settings.smtpPassword,
      },
    });

    const verifyUrl = `${baseUrl}/auth/verify?token=${verificationToken}`;

    await transporter.sendMail({
      from: `"${settings.schoolName}" <${settings.smtpEmail}>`,
      to,
      subject: `Verify Your Account - ${settings.portalName}`,
      html: `
        <div style="font-family: 'Inter', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0e1a; color: #e2e8f0; padding: 40px; border-radius: 16px;">
          <div style="text-align: center; margin-bottom: 32px;">
            <h1 style="color: #f5a623; font-size: 24px; margin: 0;">${settings.schoolName}</h1>
            <p style="color: #94a3b8; font-size: 14px;">Exam Portal</p>
          </div>
          <h2 style="color: #fff; font-size: 20px;">Welcome, ${fullName}!</h2>
          <p style="color: #cbd5e1; line-height: 1.6;">
            Your account has been created on the ${settings.portalName}. 
            Please verify your email address by clicking the button below:
          </p>
          <div style="text-align: center; margin: 32px 0;">
            <a href="${verifyUrl}" style="display: inline-block; background: linear-gradient(135deg, #1a237e, #4a67e8); color: #fff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">
              Verify My Account
            </a>
          </div>
          <p style="color: #94a3b8; font-size: 13px;">
            If the button doesn't work, copy and paste this link into your browser:<br/>
            <a href="${verifyUrl}" style="color: #4a67e8; word-break: break-all;">${verifyUrl}</a>
          </p>
          <hr style="border: none; border-top: 1px solid #1e293b; margin: 32px 0;" />
          <p style="color: #64748b; font-size: 12px; text-align: center;">
            This email was sent by ${settings.portalName}. If you didn't create an account, please ignore this email.
          </p>
        </div>
      `,
    });
    return true;
  } catch (error) {
    console.error('Email send error:', error);
    return false;
  }
}

export async function sendResultsEmail(
  to: string,
  subject: string,
  className: string,
  csvBuffer: Buffer,
  fileName: string
): Promise<boolean> {
  const settings = getSettings();
  
  if (!settings.smtpEmail || !settings.smtpPassword) {
    console.log(`[EMAIL SIMULATION] Results email for ${subject} - ${className} would be sent to ${to}`);
    return true;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: settings.smtpHost || 'smtp.gmail.com',
      port: settings.smtpPort || 587,
      secure: false,
      auth: {
        user: settings.smtpEmail,
        pass: settings.smtpPassword,
      },
    });

    await transporter.sendMail({
      from: `"${settings.schoolName}" <${settings.smtpEmail}>`,
      to,
      subject: `Exam Results: ${subject} - ${className} | ${settings.schoolName}`,
      html: `
        <div style="font-family: 'Inter', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0e1a; color: #e2e8f0; padding: 40px; border-radius: 16px;">
          <h1 style="color: #f5a623; font-size: 24px; text-align: center;">${settings.schoolName}</h1>
          <h2 style="color: #fff;">Exam Results</h2>
          <p style="color: #cbd5e1;"><strong>Subject:</strong> ${subject}</p>
          <p style="color: #cbd5e1;"><strong>Class:</strong> ${className}</p>
          <p style="color: #cbd5e1;">Please find the attached results file.</p>
          <hr style="border: none; border-top: 1px solid #1e293b; margin: 24px 0;" />
          <p style="color: #64748b; font-size: 12px; text-align: center;">
            ${settings.portalName}
          </p>
        </div>
      `,
      attachments: [
        {
          filename: fileName,
          content: csvBuffer,
        },
      ],
    });
    return true;
  } catch (error) {
    console.error('Email send error:', error);
    return false;
  }
}
