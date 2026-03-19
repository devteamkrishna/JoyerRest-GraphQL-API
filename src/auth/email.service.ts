import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter | null = null;

  constructor(private configService: ConfigService) {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    const smtpHost = this.configService.get<string>('SMTP_HOST');
    const smtpPort = this.configService.get<string>('SMTP_PORT', '587');
    const smtpUser = this.configService.get<string>('SMTP_USER');
    const smtpPass = this.configService.get<string>('SMTP_PASS');
    const smtpSecure = this.configService.get<string>('SMTP_SECURE', 'false') === 'true';

    // Only create transporter if SMTP is configured
    if (smtpHost && smtpUser && smtpPass) {
      this.transporter = nodemailer.createTransport({
        host: smtpHost,
        port: parseInt(smtpPort, 10),
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      this.logger.log('Email service initialized with SMTP configuration');
    } else {
      this.logger.warn(
        'Email service not configured. SMTP settings missing. Emails will only be logged.',
      );
    }
  }

  /**
   * Generate a 6-digit verification code
   */
  generateVerificationCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  /**
   * ============================================
   * CUSTOMIZE EMAIL CONTENT BELOW
   * ============================================
   * Modify the subject and html template to customize your email
   */
  async sendVerificationEmail(
    email: string,
    code: string,
    type: 'verification' | 'reset' = 'verification',
    username?: string,
  ): Promise<boolean> {
    let subject: string;
    let html: string;

    switch (type) {
      case 'reset':
        // ============================================
        // CUSTOMIZE PASSWORD RESET EMAIL BELOW
        // ============================================
        subject = 'Password Reset Code';
        html = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Password Reset</title>
          </head>
          <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background-color: #f4f4f4; padding: 20px; border-radius: 5px;">
              <h1 style="color: #333; text-align: center;">Password Reset</h1>
              
              <p>Hello${username ? ` ${username}` : ''},</p>
              
              <p>You have requested to reset your password. Please use the following code to proceed:</p>
              
              <div style="background-color: #fff; border: 2px dashed #333; padding: 20px; text-align: center; margin: 20px 0; border-radius: 5px;">
                <h2 style="color: #333; margin: 0; font-size: 32px; letter-spacing: 5px;">${code}</h2>
              </div>
              
              <p><strong>This code will expire in 10 minutes.</strong></p>
              
              <p>If you did not request this password reset, please ignore this email or contact support if you have concerns.</p>
              
              <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
              
              <p style="font-size: 12px; color: #666; text-align: center;">
                This is an automated message. Please do not reply to this email.
              </p>
            </div>
          </body>
          </html>
        `;
        break;

      default:
        // ============================================
        // CUSTOMIZE EMAIL VERIFICATION EMAIL BELOW
        // ============================================
        subject = 'Account Verification Code';
        html = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Account Verification Code</title>
          </head>
          <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background-color: #f4f4f4; padding: 20px; border-radius: 5px;">
              <h1 style="color: #333; text-align: center;">Account Verification Code</h1>
              
              <p>Hello${username ? ` ${username}` : ''},</p>
              
              <p>Please use the following verification code to verify your email:</p>
              
              <div style="background-color: #fff; border: 2px dashed #333; padding: 20px; text-align: center; margin: 20px 0; border-radius: 5px;">
                <h2 style="color: #333; margin: 0; font-size: 32px; letter-spacing: 5px;">${code}</h2>
              </div>
              
              <p><strong>This code will expire in 10 minutes.</strong></p>
              
              <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
              
              <p style="font-size: 12px; color: #666; text-align: center;">
                This is an automated message. Please do not reply to this email.
              </p>
            </div>
          </body>
          </html>
        `;
    }

    // Send email if transporter is configured
    if (this.transporter) {
      try {
        const emailFromAddress =
          this.configService.get<string>('EMAIL_FROM') ||
          this.configService.get<string>('SMTP_USER') ||
          'noreply@joyer.local';

        // Set from name as "Joyers"
        const emailFrom = `Joyers <${emailFromAddress}>`;

        const mailOptions = {
          from: emailFrom,
          to: email,
          subject: subject,
          html: html,
        };

        await this.transporter.sendMail(mailOptions);
        this.logger.log(`Email sent successfully to: ${email}`);
        return true;
      } catch (error) {
        this.logger.error(`Failed to send email to ${email}:`, error);
        throw error;
      }
    } else {
      // For development: Log the email when SMTP is not configured
      this.logger.log(`[EMAIL - NOT SENT] To: ${email}, Subject: ${subject}`);
      this.logger.log(`[EMAIL - NOT SENT] Code: ${code}`);
      this.logger.warn(
        'Email service not configured. Please set SMTP_HOST, SMTP_USER, and SMTP_PASS in .env file.',
      );

      // Return true for development (so registration doesn't fail)
      return true;
    }
  }
}

