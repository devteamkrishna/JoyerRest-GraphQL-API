import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { SupabaseService } from './supabase.service';
import { RegisterDto } from './dto/register.dto';
import { RegisterInitDto } from './dto/register-init.dto';
import { CompleteRegistrationDto } from './dto/complete-registration.dto';
import { CompleteRegisterDto } from './dto/complete-register.dto';
import { EmailService } from './email.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private supabaseService: SupabaseService,
    private emailService: EmailService,
    private configService: ConfigService,
  ) {}

  /**
   * Masks an email address for display
   * Example: gurjot@yahoo.com -> g****t@yahoo.com
   */
  private maskEmail(email: string): string {
    if (!email || !email.includes('@')) {
      return email;
    }

    const [localPart, domain] = email.split('@');
    
    if (localPart.length <= 1) {
      return `${localPart}@${domain}`;
    }
    
    if (localPart.length === 2) {
      return `${localPart[0]}*@${domain}`;
    }
    
    // For 3+ characters: show first, mask middle, show last
    const firstChar = localPart[0];
    const lastChar = localPart[localPart.length - 1];
    const maskedMiddle = '*'.repeat(localPart.length - 2);
    
    return `${firstChar}${maskedMiddle}${lastChar}@${domain}`;
  }


  private maskPhone(countryCode: string, mobile: string): string {
    if (!mobile) return mobile;
  
    const digits = mobile.replace(/\D/g, ''); // keep only numbers
  
    if (digits.length <= 1) {
      return `${countryCode} ${digits}`;
    }
  
    if (digits.length === 2) {
      // Example: 12 → 1*2
      return `${countryCode} ${digits[0]}*${digits[1]}`;
    }
  
    const first = digits[0];
    const last = digits[digits.length - 1];
    const maskedMiddle = '*'.repeat(digits.length - 2);
  
    return `${countryCode} ${first}${maskedMiddle}${last}`;
  }
  

  async validateUser(token: string) {
    try {
      const supabase = this.supabaseService.getClient();
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser(token);

      if (error || !user) {
        throw new UnauthorizedException('Invalid token');
      }

      return user;
    } catch (error) {
      throw new UnauthorizedException('Authentication failed');
    }
  }

  async signUp(email: string, password: string) {
    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      throw new UnauthorizedException(error.message);
    }

    return data;
  }

  async signIn(email: string, password: string) {
    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      throw new UnauthorizedException(error.message);
    }

    return data;
  }

  async login(
    email?: string,
    username?: string,
    password?: string,
    clientType?: string,
    mobile?: string,
    countryCode?: string,
  ) {
    // Validate input
    if ((!email && !username && !mobile) || !password) {
      throw new BadRequestException(
        'Either email, username, or mobile, and password are required',
      );
    }

    if (mobile && !countryCode) {
      throw new BadRequestException('Country code is required when mobile is provided');
    }

    try {
      const supabase = this.supabaseService.getClient();
      const adminClient = this.supabaseService.getAdminClient();

      let userEmail: string | null = null;
      const normalizedMobile = mobile ? mobile.trim() : null;
      const normalizedCountryCode = countryCode ? countryCode.trim() : null;

      // If mobile is provided, find user by mobile and get email
      if (normalizedMobile && normalizedCountryCode) {
        const { data: userProfile, error: profileError } = await supabase
          .from('user_profiles')
          .select('id')
          .eq('mobile', normalizedMobile)
          .eq('country_code', normalizedCountryCode)
          .maybeSingle();

        if (profileError) {
          this.logger.error('Error finding user by mobile:', profileError);
          throw new BadRequestException(
            'No username, email, or mobile matches this entry. Please try again.',
          );
        }

        if (!userProfile) {
          throw new BadRequestException(
            'Incorrect mobile number or password. Please try again.',
          );
        }

        // Get email from auth.users using admin client
        if (adminClient) {
          const { data: userData, error: userError } =
            await adminClient.auth.admin.getUserById(userProfile.id);

          if (!userError && userData?.user?.email) {
            userEmail = userData.user.email;
          }
        }

        if (!userEmail) {
          throw new UnauthorizedException(
            'No username, email, or mobile matches this entry. Please try again.',
          );
        }
      } else if (username && !email) {
        // If username is provided, get email from user_profiles and auth.users
        const { data: userProfile, error: profileError } = await supabase
          .from('user_profiles')
          .select('id')
          .eq('username', username.toLowerCase().trim())
          .maybeSingle();

        if (profileError) {
          this.logger.error('Error finding user by username:', profileError);
          throw new BadRequestException(
            'Incorrect username or password. Please try again',
          );
        }

        if (!userProfile) {
          throw new BadRequestException(
            'Incorrect username or password. Please try again',
          );
        }

        // Get email from auth.users using admin client
        if (adminClient) {
          const { data: userData, error: userError } =
            await adminClient.auth.admin.getUserById(userProfile.id);

          if (!userError && userData?.user?.email) {
            userEmail = userData.user.email;
          }
        }

        if (!userEmail) {
          throw new UnauthorizedException(
            'Incorrect username or password. Please try again',
          );
        }
      } else if (email) {
        // Check if email exists in auth.users before attempting login
        if (adminClient) {
          const { data: usersData, error: listError } =
            await adminClient.auth.admin.listUsers();

          if (!listError && usersData?.users) {
            // const existingUser = usersData.users.find(
            //   (u: any) => u.email?.toLowerCase() === email.toLowerCase().trim(),
            // );
            // if (!existingUser) {
            //   throw new BadRequestException(
            //     'Incorrect username or password. Please try again',
            //   );
            // }

            let existingUser = null;
            let page = 1;
            const perPage = 100;

            while (true) {
              const { data, error } = await adminClient.auth.admin.listUsers({
                page,
                perPage,
              });

              if (error || !data?.users?.length) {
                break;
              }

              existingUser = data.users.find(
                (u: any) =>
                  u.email?.toLowerCase().trim() === email?.toLowerCase().trim(),
              );

              if (existingUser) {
                break;
              }

              page++;
            }

            if (!existingUser) {
              throw new BadRequestException(
                'Incorrect username or password. Please try again',
              );
            }

            // ✅ User exists here – continue login logic


          }
        }
        userEmail = email.toLowerCase().trim();
      } else {
        throw new BadRequestException(
          'No username, email, or mobile matches this entry. Please try again.',
        );
      }

      // Sign in with Supabase Auth (handles password verification)
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: userEmail,
          password,
        });

      if (authError) {
        // Check if error is due to invalid credentials (password wrong)
        // Supabase returns specific error codes for invalid credentials
        if (
          authError.message?.includes('Invalid login credentials') ||
          authError.message?.includes('Email not confirmed') ||
          authError.status === 400
        ) {
          throw new BadRequestException(
            'Incorrect username or password. Please try again.',
          );
        }
        // For other auth errors, still show incorrect password message
        // to avoid revealing system details
        throw new BadRequestException(
          'Incorrect username or password. Please try again.',
        );
      }

      if (!authData.user) {
        throw new BadRequestException(
          'Incorrect username or password. Please try again.',
        );
      }

      // Get user profile from user_profiles table
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      if (profileError || !profile) {
        throw new BadRequestException(
          'Incorrect username or password. Please try again.',
        );
      }

      // Check if account is deleted (if is_deleted field exists)
      if (profile.is_deleted) {
        throw new BadRequestException('This account has been deleted');
      }

      // Get user stats (followers/following counts)
      const { data: statsData } = await supabase
        .from('user_stats')
        .select('followers_count, following_count')
        .eq('id', authData.user.id)
        .single();

      // Get user settings for additional data
      const { data: settingsData } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', authData.user.id)
        .single();

      // Prepare comprehensive user data
      const userData = {
        id: authData.user.id,
        username: profile.username,
        email: authData.user.email,
        mobile: profile.mobile || null,
        country_code: profile.country_code || null,
        firstName: profile.first_name || null,
        lastName: profile.last_name || null,
        dateOfBirth: profile.date_of_birth || null,
        role: profile.role || 'user',
        location: profile.location || null,
        status: profile.joyer_status || 'active',
        is_oath_verified: profile.is_oath_verified || false,
        is_skipped: profile.is_skipped || false,
        is_identity_verified: profile.is_identity_verified || false,
        is_status_verified: profile.is_status_verified || false,
        admin_role: profile.admin_role || null,
        // profilePicture: profile.profile_picture
        //   ? {
        //       current: profile.profile_picture.current || null,
        //       url: profile.profile_picture.url || null,
        //       path: profile.profile_picture.path || null,
        //     }
        //   : profile.avatar_url
        //     ? {
        //         current: null,
        //         url: profile.avatar_url,
        //         path: null,
        //       }
        //     : null,
        // backgroundPicture: profile.background_picture
        //   ? {
        //       current: profile.background_picture.current || null,
        //       url: profile.background_picture.url || null,
        //       path: profile.background_picture.path || null,
        //     }
        //   : null,
        profile_picture: profile?.profile_picture ?? null,
        background_picture: profile?.background_picture ?? null,
        stats: {
          followers: statsData?.followers_count || 0,
          following: statsData?.following_count || 0,
        },
      };

      // Generate token (Supabase session token)
      const token = authData.session?.access_token;

      if (!token) {
        throw new BadRequestException('Login failed. Please try again.');
      }

      return {
        statusCode: 200,
        token,
        user: userData,
        message: 'Login successful',
      };
    } catch (error) {
      this.logger.error('Login error:', error);
      if (
        error instanceof BadRequestException ||
        error instanceof UnauthorizedException
      ) {
        throw error;
      }
      throw new BadRequestException('Login failed. Please try again.');
    }
  }

  async signOut(token: string) {
    const supabase = this.supabaseService.getClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw new UnauthorizedException(error.message);
    }

    return { message: 'Signed out successfully' };
  }

  async logout(token?: string) {
    try {
      const supabase = this.supabaseService.getClient();

      // Sign out from Supabase (invalidates the session)
      // This works even without an active session
      const { error } = await supabase.auth.signOut();

      if (error) {
        // Log error but don't fail - logout should always succeed
        // This allows client-side cleanup even if server-side logout fails
        this.logger.warn('Logout error:', error.message);
      }

      return {
        statusCode: 200,
        message: 'Logged out successfully',
      };
    } catch (error) {
      // Even if there's an error, return success to ensure client-side cleanup
      this.logger.error('Logout error:', error);
      return {
        statusCode: 200,
        message: 'Logged out successfully',
      };
    }
  }

  async checkUsername(username: string) {
    // Validate input
    if (!username || typeof username !== 'string') {
      throw new BadRequestException('Username is required and must be a string');
    }

    try {
      const supabase = this.supabaseService.getClient();
      const adminClient = this.supabaseService.getAdminClient();

      // Normalize username (trim and lowercase)
      const normalizedUsername = username.trim().toLowerCase();

      // Check if username exists in user_profiles table
      const { data: existingUser, error } = await supabase
        .from('user_profiles')
        .select('username')
        .eq('username', normalizedUsername)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        this.logger.error('Database error checking username:', error);
        throw new InternalServerErrorException('Error checking username');
      }

      // If username exists in user_profiles, it's taken
      if (existingUser) {
        const suggestions = await this.suggestUsernames(normalizedUsername);

        return {
          statusCode: false,
          suggestions,
          message: 'This username is already taken. Please try another.',
        };
      }

      // Check if username exists in password_reset_otps table with a user_id
      // (indicating the username belongs to an existing user)
      if (adminClient) {
        const { data: usernameOtpRecords, error: usernameOtpError } =
          await adminClient
            .from('password_reset_otps')
            .select('id, username, purpose, user_id')
            .eq('username', normalizedUsername);

        if (usernameOtpError && usernameOtpError.code !== 'PGRST116') {
          this.logger.error(
            'Error checking username in OTP table:',
            usernameOtpError,
          );
          throw new InternalServerErrorException('Error checking username availability');
        }

        if (usernameOtpRecords && usernameOtpRecords.length > 0) {
          // Check if any record has a non-null user_id (meaning username belongs to existing user)
          const hasExistingUser = usernameOtpRecords.some(
            (record) => record.user_id !== null,
          );
          if (hasExistingUser) {
            const suggestions = await this.suggestUsernames(normalizedUsername);

            return {
              statusCode: false,
              suggestions,
              message: 'This username is already taken. Please try another.',
            };
          }
        }
      }

      // Username is available
      return {
        statusCode: true,
        username: normalizedUsername,
        message: 'Username is available',
      };
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof InternalServerErrorException) {
        throw error;
      }
      this.logger.error('Unexpected error checking username:', error);
      throw new InternalServerErrorException('Error checking username');
    }
  }

  private async suggestUsernames(desiredUsername: string): Promise<string[]> {
    const suggestions: string[] = [];
    const baseUsername = desiredUsername.toLowerCase();
    let attempts = 0;
    const maxAttempts = 20; // Prevent infinite loop

    const supabase = this.supabaseService.getClient();

    while (suggestions.length < 3 && attempts < maxAttempts) {
      let suggestion: string;
      const randomNum = Math.floor(Math.random() * 1000);

      // Alternate between different patterns
      switch (suggestions.length) {
        case 0:
          suggestion = `${baseUsername}${randomNum}`;
          break;
        case 1:
          suggestion = `${baseUsername}_${randomNum}`;
          break;
        case 2:
          suggestion = `${baseUsername}${randomNum}`;
          break;
        default:
          suggestion = `${baseUsername}${randomNum}`;
      }

      // Check if suggested username exists
      const { data: exists } = await supabase
        .from('user_profiles')
        .select('username')
        .eq('username', suggestion)
        .maybeSingle();

      if (!exists) {
        suggestions.push(suggestion);
      }

      attempts++;
    }

    return suggestions;
  }

  async forgotPassword(email?: string, username?: string, mobile?: string, country_code?: string) {
    try { 

      if (email || username) {

        const supabase = this.supabaseService.getClient();
        const adminClient = this.supabaseService.getAdminClient();

        let userId: string | null = null;
        let userEmail: string | null = null;

        // If username is provided, get user_id from user_profiles first
        if (username && !email) {
          const { data: userProfile, error: profileError } = await supabase
            .from('user_profiles')
            .select('id')
            .eq('username', username.toLowerCase().trim())
            .maybeSingle();

          if (profileError) {
            this.logger.error('Error finding user by username:', profileError);
            throw new BadRequestException(
              'No username or email matches this entry. Please try again.',
            );
          }

          if (!userProfile) {
            // User doesn't exist
            this.logger.warn(
              `Password reset requested for non-existent username: ${username}`,
            );
           
            return {
              statusCode: 400,
              message: 'No username or email matches this entry. Please try again.',
            };
          }

          userId = userProfile.id;

          // Get email from auth.users using admin client
          if (adminClient) {
            const { data: userData, error: userError } =
              await adminClient.auth.admin.getUserById(userId);

            if (!userError && userData?.user) {
              userEmail = userData.user.email || null;
            }
          }

          if (!userEmail) {
            this.logger.warn(
              `Email not found for username: ${username}, user_id: ${userId}`,
            );
            return {
              statusCode: 400,
              message: 'No username or email matches this entry. Please try again.',
            };
          }
        } else if (email) {
          // If email is provided, find user by email in auth.users
          // if (adminClient) {
          //   const { data: usersData, error: listError } =
          //     await adminClient.auth.admin.listUsers();

          //   if (!listError && usersData?.users) {
          //     const user = usersData.users.find(
          //       (u: any) =>
          //         u.email?.toLowerCase() === email.toLowerCase().trim(),
          //     );
          //     if (user) {
          //       userId = user.id;
          //       userEmail = user.email;
          //     }
          //   }
          // }


          let page = 1;
          let user = null;

          while (true) {
            const { data } = await adminClient.auth.admin.listUsers({
              page,
              perPage: 100,
            });

            if (!data?.users?.length) break;

            user = data.users.find(
              (u: any) => u.email?.toLowerCase().trim() === email.toLowerCase().trim()
            );

            if (user) break;
            page++;
          }

          if (user) {
            userId = user.id;
            userEmail = user.email;
          }


      

          // User doesn't exist
          if (!userId) {
            this.logger.warn(
              `Password reset requested for non-existent email: ${email}`,
            );
            return {
              statusCode: 400,
              message: 'No username or email matches this entry. Please try again.',
            };
          }

          // Verify user exists in user_profiles table (custom table)
          const { data: userProfile, error: profileError } = await supabase
            .from('user_profiles')
            .select('id')
            .eq('id', userId)
            .maybeSingle();

          if (profileError) {
            this.logger.error('Error checking user profile:', profileError);
            throw new BadRequestException(
              'No username or email matches this entry. Please try again.',
            );
          }
        }

        // Generate reset code
        const resetCode = this.emailService.generateVerificationCode();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        // Check if reset code already exists for this user
        if (!adminClient) {
          throw new BadRequestException('Admin client not configured');
        }

        if (!userEmail) {
          throw new BadRequestException('User email not found');
        }

        const { data: existingCode, error: checkError } = await adminClient
          .from('password_reset_otps')
          .select('id')
          .eq('user_id', userId)
          .eq('email', userEmail.toLowerCase().trim())
          .or('purpose.is.null,purpose.eq.password_reset')
          .maybeSingle();

        if (checkError) {
          this.logger.error('Error checking existing reset code:', checkError);
          throw new BadRequestException('Reset Password failed. Please try again.');
        }

        // Update existing record or insert new one
        let dbError;
        if (existingCode) {
          // Update existing record
          const { error: updateError } = await adminClient
            .from('password_reset_otps')
            .update({
              otp_code: resetCode,
              expires_at: expiresAt.toISOString(),
              used: false,
              created_at: new Date().toISOString(),
              email: userEmail.toLowerCase().trim(),
              purpose: 'password_reset',
            })
            .eq('id', existingCode.id);

          dbError = updateError;
          if (updateError) {
            this.logger.error('Failed to update reset code:', updateError);
          }
        } else {
          // Insert new record
          const { error: insertError } = await adminClient
            .from('password_reset_otps')
            .insert({
              user_id: userId,
              email: userEmail.toLowerCase().trim(),
              otp_code: resetCode,
              expires_at: expiresAt.toISOString(),
              used: false,
              purpose: 'password_reset',
            });

          dbError = insertError;
          if (insertError) {
            this.logger.error('Failed to store reset code:', insertError);
          }
        }

        if (dbError) {
          throw new BadRequestException('Reset Password failed. Please try again.');
        }

        // Get username from user_profiles for email
        let userUsername: string | null = null;
        if (userId) {
          const { data: userProfile } = await supabase
            .from('user_profiles')
            .select('username')
            .eq('id', userId)
            .maybeSingle();
          
          if (userProfile?.username) {
            userUsername = userProfile.username;
          }
        }

        // Send reset code email
        try {
          await this.emailService.sendVerificationEmail(
            userEmail,
            resetCode,
            'reset',
            userUsername || undefined,
          );
        } catch (emailError) {
          this.logger.error('Failed to send reset email:', emailError);
          // Don't fail the request if email fails, but log it
        }

        const maskedEmail = this.maskEmail(userEmail);

        return {
          statusCode: 200,
          message: `We have sent a code to your email ${maskedEmail}`,
        };
      }
      else if (mobile && country_code) {

        const maskedPhone = this.maskPhone(country_code, mobile);

        // return {
        //   statusCode: 200,
        //   message: `We have sent a code to your mobile ${maskedPhone}`,
        // };
        return {
          statusCode: 400,
          message: 'No mobile number matches this entry. Please try again.',
        };
      }
      else {
        return {
          statusCode: 400,
          message: 'Incorrect Data. Please try again.',
        };
      }

    } catch (error) {
      this.logger.error('Forgot password error:', error);
      if (
        error instanceof UnauthorizedException
      ) {
        throw error;
      }
      throw new BadRequestException('Reset Password failed. Please try again.');
    }
  }

  async verifyOtp(
    email?: string,
    username?: string,
    otpCode?: string,
    purpose?: string,
    mobile?: string,
    countryCode?: string,
  ) {
    try {
      const supabase = this.supabaseService.getClient();
      const adminClient = this.supabaseService.getAdminClient();

      if (!adminClient) {
        throw new BadRequestException('Admin client not configured');
      }

      // If purpose is password_reset, bypass username validation but allow username or email
      if (purpose === 'password_reset') {
        // For password reset, we need either email or username, and OTP code
        if ((!email && !username) || !otpCode) {
          throw new UnauthorizedException(
            'Email or username and OTP code are required for password reset.',
          );
        }

        let userEmail: string | null = null;

        // If email is provided, use it directly
        if (email) {
          userEmail = email.toLowerCase().trim();
        } else if (username) {
          // If username is provided, find the OTP record first by username (if stored)
          // or find user's email from user_profiles
          const { data: userProfile, error: profileError } = await supabase
            .from('user_profiles')
            .select('id')
            .eq('username', username.toLowerCase().trim())
            .maybeSingle();

          if (profileError) {
            this.logger.error('Error finding user by username:', profileError);
            throw new UnauthorizedException(
              'No username or email matches this entry. Please try again.',
            );
          }

          if (userProfile) {
            // Get email from auth.users using admin client
            const { data: userData, error: userError } =
              await adminClient.auth.admin.getUserById(userProfile.id);

            if (userError || !userData?.user) {
              this.logger.error('Error getting user email:', userError);
              throw new UnauthorizedException(
                'No username or email matches this entry. Please try again.',
              );
            }

            userEmail = userData.user.email || null;

            if (!userEmail) {
              throw new UnauthorizedException(
                'No username or email matches this entry. Please try again.',
              );
            }
          }
        }

        if (!userEmail) {
          throw new UnauthorizedException(
            'No username or email matches this entry. Please try again.',
          );
        }

        // Find the OTP record by email and OTP code
        const { data: otpRecord, error: findError } = await adminClient
          .from('password_reset_otps')
          .select('*')
          .eq('email', userEmail)
          .eq('otp_code', otpCode)
          .eq('purpose', 'password_reset')
          .maybeSingle();

        if (findError) {
          this.logger.error('Error finding OTP:', findError);
          throw new BadRequestException('Reset Password failed. Please try again.');
        }

        // Check if OTP exists
        if (!otpRecord) {
          throw new BadRequestException(
            'Validation code is incorrect or has expired.',
          );
        }

        // Check if OTP is already used
        if (otpRecord.used) {
          throw new BadRequestException('This OTP code has already been used');
        }

        // Check if OTP is expired
        const expiresAt = new Date(otpRecord.expires_at);
        const now = new Date();

        if (now > expiresAt) {
          // Mark as used even though expired (for security)
          await adminClient
            .from('password_reset_otps')
            .update({ used: true })
            .eq('id', otpRecord.id);

          throw new BadRequestException(
            'Validation code is incorrect or has expired.',
          );
        }

        // Mark OTP as used
        const { error: markUsedError } = await adminClient
          .from('password_reset_otps')
          .update({ used: true })
          .eq('id', otpRecord.id);

        if (markUsedError) {
          this.logger.error('Failed to mark OTP as used:', markUsedError);
        }

        return {
          statusCode: 200,
          message: 'OTP verified successfully',
        };
      }

      // Original logic for registration or when purpose is not provided
      // Validate that at least one parameter is provided
      if ((!email && !username && !mobile) || !otpCode) {
        throw new UnauthorizedException(
          'No username, email, or mobile matches this entry. Please try again.',
        );
      }

      if (mobile && !countryCode) {
        throw new BadRequestException('Country code is required when mobile is provided');
      }

      let userEmail: string | null = null;
      const normalizedMobile = mobile ? mobile.trim() : null;
      const normalizedCountryCode = countryCode ? countryCode.trim() : null;

      // If mobile is provided, find OTP by mobile+country_code
      if (normalizedMobile && normalizedCountryCode) {
        // Find the OTP record by mobile and country_code
        const { data: otpRecord, error: findError } = await adminClient
          .from('password_reset_otps')
          .select('*')
          .eq('mobile', normalizedMobile)
          .eq('country_code', normalizedCountryCode)
          .eq('otp_code', otpCode)
          .maybeSingle();

        if (findError) {
          this.logger.error('Error finding OTP:', findError);
          throw new BadRequestException('Validation code is incorrect or has expired.');
        }

        // Check if OTP exists
        if (!otpRecord) {
          throw new BadRequestException(
            'Validation code is incorrect or has expired.',
          );
        }

        // Check if OTP is already used
        if (otpRecord.used) {
          throw new BadRequestException('This OTP code has already been used');
        }

        // Check if OTP is expired
        const expiresAt = new Date(otpRecord.expires_at);
        const now = new Date();

        if (now > expiresAt) {
          // Mark as used even though expired (for security)
          await adminClient
            .from('password_reset_otps')
            .update({ used: true })
            .eq('id', otpRecord.id);

          throw new BadRequestException(
            'Validation code is incorrect or has expired.',
          );
        }

        // For registration OTPs, check username uniqueness before marking as used
        if (otpRecord.purpose === 'registration' && otpRecord.username) {
          const normalizedUsername = otpRecord.username.toLowerCase().trim();

          // Check if username exists in user_profiles table
          const { data: existingUser, error: usernameError } = await supabase
            .from('user_profiles')
            .select('username')
            .eq('username', normalizedUsername)
            .maybeSingle();

          if (usernameError && usernameError.code !== 'PGRST116') {
            this.logger.error('Error checking username:', usernameError);
            throw new BadRequestException('Error checking username availability');
          }

          if (existingUser) {
            throw new BadRequestException(
              'This username is already taken. Please try another.',
            );
          }

          // Check if username exists in password_reset_otps table with a user_id
          const { data: usernameOtpRecords, error: usernameOtpError } =
            await adminClient
              .from('password_reset_otps')
              .select('id, username, purpose, user_id')
              .eq('username', normalizedUsername);

          if (usernameOtpError && usernameOtpError.code !== 'PGRST116') {
            this.logger.error(
              'Error checking username in OTP table:',
              usernameOtpError,
            );
            throw new BadRequestException('Error checking username availability');
          }

          if (usernameOtpRecords && usernameOtpRecords.length > 0) {
            const hasExistingUser = usernameOtpRecords.some(
              (record) => record.user_id !== null && record.id !== otpRecord.id,
            );
            if (hasExistingUser) {
              throw new BadRequestException(
                'This username is already taken. Please try another.',
              );
            }
          }
        }

        // Mark OTP as used
        const { error: updateError } = await adminClient
          .from('password_reset_otps')
          .update({ used: true })
          .eq('id', otpRecord.id);

        if (updateError) {
          this.logger.error('Error marking OTP as used:', updateError);
        }

      return {
        statusCode: 200,
        message: 'OTP verified successfully',
        user_id: otpRecord.user_id,
        purpose: otpRecord.purpose || 'registration',
        // Include username for registration OTPs
        ...(otpRecord.purpose === 'registration' && otpRecord.username
          ? { username: otpRecord.username }
          : {}),
      };
      }

      // Email/Username flow (existing logic)
      // If username is provided, get email from user_profiles and auth.users
      if (username && !email) {
        const { data: userProfile, error: profileError } = await supabase
          .from('user_profiles')
          .select('id')
          .eq('username', username.toLowerCase().trim())
          .maybeSingle();

        if (profileError) {
          this.logger.error('Error finding user by username:', profileError);
          throw new UnauthorizedException(
            'No username or email matches this entry. Please try again.',
          );
        }

        if (!userProfile) {
          throw new UnauthorizedException(
            'No username or email matches this entry. Please try again.',
          );
        }

        // Get email from auth.users using admin client
        const { data: userData, error: userError } =
          await adminClient.auth.admin.getUserById(userProfile.id);

        if (userError || !userData?.user) {
          this.logger.error('Error getting user email:', userError);
          throw new UnauthorizedException(
            'No username or email matches this entry. Please try again.',
          );
        }

        userEmail = userData.user.email || null;

        if (!userEmail) {
          throw new UnauthorizedException(
            'No username or email matches this entry. Please try again.',
          );
        }
      } else if (email) {
        userEmail = email.toLowerCase().trim();
      }

      if (!userEmail) {
        throw new UnauthorizedException(
          'No username or email matches this entry. Please try again.',
        );
      }

      // Find the OTP record
      // For registration OTPs, user doesn't exist yet, so we only check by email
      // For password reset OTPs, we can check by email or username
      const { data: otpRecord, error: findError } = await adminClient
        .from('password_reset_otps')
        .select('*')
        .eq('email', userEmail)
        .eq('otp_code', otpCode)
        .maybeSingle();

      if (findError) {
        this.logger.error('Error finding OTP:', findError);
        throw new BadRequestException('Reset Password failed. Please try again.');
      }

      // Check if OTP exists
      if (!otpRecord) {
        throw new BadRequestException('Validation code is incorrect or has expired.');
      }

      // Check if OTP is already used
      if (otpRecord.used) {
        throw new BadRequestException('This OTP code has already been used');
      }

      // Check if OTP is expired
      const expiresAt = new Date(otpRecord.expires_at);
      const now = new Date();

      if (now > expiresAt) {
        // Mark as used even though expired (for security)
        await adminClient
          .from('password_reset_otps')
          .update({ used: true })
          .eq('id', otpRecord.id);

        throw new BadRequestException(
          'Validation code is incorrect or has expired.',
        );
      }

      // For registration OTPs, check username uniqueness before marking as used
      if (otpRecord.purpose === 'registration' && otpRecord.username) {
        const normalizedUsername = otpRecord.username.toLowerCase().trim();

        // Check if username exists in user_profiles table
        const { data: existingUser, error: usernameError } = await supabase
          .from('user_profiles')
          .select('username')
          .eq('username', normalizedUsername)
          .maybeSingle();

        if (usernameError && usernameError.code !== 'PGRST116') {
          this.logger.error('Error checking username:', usernameError);
          throw new BadRequestException('Error checking username availability');
        }

        if (existingUser) {
          throw new BadRequestException(
            'This username is already taken. Please try another.',
          );
        }

        // Check if username exists in password_reset_otps table with a user_id
        // (indicating the username belongs to an existing user)
        const { data: usernameOtpRecords, error: usernameOtpError } =
          await adminClient
            .from('password_reset_otps')
            .select('id, username, purpose, user_id')
            .eq('username', normalizedUsername);

        if (usernameOtpError && usernameOtpError.code !== 'PGRST116') {
          this.logger.error(
            'Error checking username in OTP table:',
            usernameOtpError,
          );
          throw new BadRequestException('Error checking username availability');
        }

        if (usernameOtpRecords && usernameOtpRecords.length > 0) {
          // Check if any record has a non-null user_id (meaning username belongs to existing user)
          const hasExistingUser = usernameOtpRecords.some(
            (record) => record.user_id !== null && record.id !== otpRecord.id,
          );
          if (hasExistingUser) {
            throw new BadRequestException(
              'This username is already taken. Please try another.',
            );
          }
        }
      }

      // Mark OTP as used
      const { error: updateError } = await adminClient
        .from('password_reset_otps')
        .update({ used: true })
        .eq('id', otpRecord.id);

      if (updateError) {
        this.logger.error('Error marking OTP as used:', updateError);
        // Don't fail the request, but log it
      }

      return {
        statusCode: 200,
        message: 'OTP verified successfully',
        user_id: otpRecord.user_id,
        purpose: otpRecord.purpose || 'password_reset',
        // Include username for registration OTPs
        ...(otpRecord.purpose === 'registration' && otpRecord.username
          ? { username: otpRecord.username }
          : {}),
      };
    } catch (error) {
      this.logger.error('Verify OTP error:', error);
      if (
        error instanceof BadRequestException ||
        error instanceof UnauthorizedException
      ) {
        throw error;
      }
      throw new BadRequestException('Reset Password failed. Please try again.');
    }
  }

  async adminchangePassword(
    userId?: string,
    email?: string,
    newPassword?: string,
    confirmPassword?: string,
  ) {
    try {
      if (!email || !userId || !newPassword || !confirmPassword) {
        throw new BadRequestException(
          'Either Token, new password, and confirm password are required',
        );
      }
      if (newPassword !== confirmPassword) {
        throw new BadRequestException(
          'Password does not match. Please try again.',
        );
      }

      const supabase = this.supabaseService.getClient();
      const adminClient = this.supabaseService.getAdminClient();

      if (!adminClient) {
        throw new BadRequestException('Admin client not configured');
      }

     
        const { data: userProfile, error: profileError } = await supabase
          .from('user_profiles')
          .select('role')
          .eq('id', userId)
          .maybeSingle();

        if (profileError) {
          this.logger.error('Error finding user by role:', profileError);
          throw new UnauthorizedException(
            'Token does not match the super admin role. Please try again.',
          );
        }

        if (!userProfile) {
          throw new UnauthorizedException(
            'No username or email matches this entry. Please try again.',
          );
        }

        if (userProfile.role != "super_admin") {
          throw new UnauthorizedException(
            'Token does not match the super admin role. Please try again.',
          );
        }

      let targetUserId = userId;
      if (!targetUserId) {

        const { data: usersData, error: listError } =
          await adminClient.auth.admin.listUsers();

        if (listError || !usersData?.users) {
          this.logger.error('Error listing users to resolve user_id:', listError);
          throw new BadRequestException('Reset Password failed. Please try again.');
        }

        const existingUser = usersData.users.find(
          (u: any) => u.id === userId,
        );

        if (!existingUser) {
          this.logger.error(
            'No auth user found when changing password:'
          );
          throw new BadRequestException(
            'No token matches this entry. Please try again.',
          );
        }

        targetUserId = existingUser.id;
      }

      // Update password in Supabase Auth using admin client
      const { data: updateData, error: updatePasswordError } =
        await adminClient.auth.admin.updateUserById(targetUserId, {
          password: newPassword,
        });

      if (updatePasswordError) {
        this.logger.error('Error updating password:', updatePasswordError);
        throw new BadRequestException('Reset Password failed. Please try again.');
      }
      
        const { data: newSession, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email,
          password: newPassword,
        });

      if (loginError) {
        throw new BadRequestException(
          'Password changed, but new token creation failed.',
        );
      }
 

      return {
        statusCode: 200,
        message: 'Password has been reset successfully!',
        access_token: newSession.session?.access_token,  
      };
    } catch (error) {
      this.logger.error('Change password error:', error);
      if (error instanceof BadRequestException || error instanceof UnauthorizedException) {
        throw error;
      }
      throw new BadRequestException('Reset Password failed. Please try again.');
    }
    
  }

  async changePassword(
    email?: string,
    username?: string,
    otpCode?: string,
    newPassword?: string,
    confirmPassword?: string,
  ) {
    try {
      // Validate that at least one parameter is provided
      if ((!email && !username) || !otpCode || !newPassword || !confirmPassword) {
        throw new BadRequestException(
          'Either email or username, OTP code, new password, and confirm password are required',
        );
      }

      // Validate password match
      if (newPassword !== confirmPassword) {
        throw new BadRequestException(
          'New password and confirm password do not match. Please try again.',
        );
      }

      const supabase = this.supabaseService.getClient();
      const adminClient = this.supabaseService.getAdminClient();

      if (!adminClient) {
        throw new BadRequestException('Admin client not configured');
      }

      let userEmail: string | null = null;

      // If username is provided, get email from user_profiles and auth.users
      if (username && !email) {
        const { data: userProfile, error: profileError } = await supabase
          .from('user_profiles')
          .select('id')
          .eq('username', username.toLowerCase().trim())
          .maybeSingle();

        if (profileError) {
          this.logger.error('Error finding user by username:', profileError);
          throw new UnauthorizedException(
            'No username or email matches this entry. Please try again.',
          );
        }

        if (!userProfile) {
          throw new UnauthorizedException(
            'No username or email matches this entry. Please try again.',
          );
        }

        // Get email from auth.users using admin client
        const { data: userData, error: userError } =
          await adminClient.auth.admin.getUserById(userProfile.id);

        if (userError || !userData?.user) {
          this.logger.error('Error getting user email:', userError);
          throw new UnauthorizedException(
            'No username or email matches this entry. Please try again.',
          );
        }

        userEmail = userData.user.email || null;

        if (!userEmail) {
          throw new UnauthorizedException(
            'No username or email matches this entry. Please try again.',
          );
        }
      } else if (email) {
        // Check if email exists in auth.users before attempting password change
        if (adminClient) {
          const { data: usersData, error: listError } =
            await adminClient.auth.admin.listUsers();

          // if (!listError && usersData?.users) {
          //   const existingUser = usersData.users.find(
          //     (u: any) => u.email?.toLowerCase() === email.toLowerCase().trim(),
          //   );
          //   if (!existingUser) {
          //     throw new UnauthorizedException(
          //       'No username or email matches this entry. Please try again.',
          //     );
          //   }
          // }

          if (!listError && usersData?.users && email) {
            let page = 1;
            const perPage = 100;
            let existingUser = null;
          
            while (true) {
              const { data, error } = await adminClient.auth.admin.listUsers({
                page,
                perPage,
              });
          
              if (error || !data?.users?.length) {
                break;
              }
          
              existingUser = data.users.find(
                (u: any) =>
                  u.email?.toLowerCase().trim() === email.toLowerCase().trim(),
              );
          
              if (existingUser) {
                break;
              }
          
              page++;
            }
          
            if (!existingUser) {
              throw new UnauthorizedException(
                'No username or email matches this entry. Please try again.',
              );
            }
          
            // ✅ User exists here
          }
          
          


        }
        userEmail = email.toLowerCase().trim();
      }

      if (!userEmail) {
        throw new UnauthorizedException(
          'No username or email matches this entry. Please try again.',
        );
      }

      // Verify OTP first (for password reset, purpose can be 'password_reset' or NULL for backward compatibility)
      const { data: otpRecord, error: findError } = await adminClient
        .from('password_reset_otps')
        .select('*')
        .eq('email', userEmail)
        .eq('otp_code', otpCode)
        .or('purpose.is.null,purpose.eq.password_reset')
        .maybeSingle();

      if (findError) {
        this.logger.error('Error finding OTP:', findError);
        throw new BadRequestException('Reset Password failed. Please try again.');
      }

      // Check if OTP exists
      if (!otpRecord) {
        throw new BadRequestException('Validation code is incorrect or has expired.');
      }

      // Check if OTP is already used - MUST be used (verified) before changing password
      // if (!otpRecord.used) {
      //   throw new BadRequestException(
      //     'OTP code must be verified first. Please verify the OTP code before changing password.',
      //   );
      // }

      // Check if OTP is expired
      const expiresAt = new Date(otpRecord.expires_at);
      const now = new Date();

      if (now > expiresAt) {
        throw new BadRequestException(
          'OTP code has expired. Please request a new one.',
        );
      }

      // Ensure we have a valid user_id for this OTP
      let targetUserId = otpRecord.user_id as string | null;

      if (!targetUserId) {
        // Fallback: look up the user by email from auth.users
        const { data: usersData, error: listError } =
          await adminClient.auth.admin.listUsers();

        if (listError || !usersData?.users) {
          this.logger.error('Error listing users to resolve user_id:', listError);
          throw new BadRequestException('Reset Password failed. Please try again.');
        }

        const existingUser = usersData.users.find(
          (u: any) => u.email?.toLowerCase() === userEmail?.toLowerCase(),
        );

        if (!existingUser) {
          this.logger.error(
            'No auth user found for email when changing password:',
            userEmail,
          );
          throw new BadRequestException(
            'No username or email matches this entry. Please try again.',
          );
        }

        targetUserId = existingUser.id;

        // Optionally update OTP record with resolved user_id for future calls
        try {
          await adminClient
            .from('password_reset_otps')
            .update({ user_id: targetUserId })
            .eq('id', otpRecord.id);
        } catch (updateUserIdError) {
          this.logger.warn(
            'Failed to backfill user_id on password_reset_otps:',
            updateUserIdError,
          );
        }
      }

      // Update password in Supabase Auth using admin client
      const { data: updateData, error: updatePasswordError } =
        await adminClient.auth.admin.updateUserById(targetUserId, {
          password: newPassword,
        });

      if (updatePasswordError) {
        this.logger.error('Error updating password:', updatePasswordError);
        throw new BadRequestException('Reset Password failed. Please try again.');
      }

      // Delete the OTP record after successful password change
      const { error: deleteOtpError } = await adminClient
        .from('password_reset_otps')
        .delete()
        .eq('id', otpRecord.id);

      if (deleteOtpError) {
        this.logger.error('Error deleting OTP record:', deleteOtpError);
        // Don't fail the request, but log it
      } else {
        this.logger.log(
          `OTP record deleted successfully for user ${otpRecord.user_id}`,
        );
      }

      return {
        statusCode: 200,
        message: 'Your password has been successfully reset!',
        user_id: otpRecord.user_id,
      };
    } catch (error) {
      this.logger.error('Change password error:', error);
      if (error instanceof BadRequestException || error instanceof UnauthorizedException) {
        throw error;
      }
      throw new BadRequestException('Reset Password failed. Please try again.');
    }
  }

  /**
   * Step 1: Register Init - Check username uniqueness and send OTP
   */
  async register(registerInitDto: RegisterInitDto) {
    const { username, email, mobile, country_code } = registerInitDto;

    try {
      const supabase = this.supabaseService.getClient();
      const adminClient = this.supabaseService.getAdminClient();

      if (!adminClient) {
        throw new BadRequestException('Admin client not configured');
      }

      // Validate that either email or mobile is provided
      if (!email && !mobile) {
        throw new BadRequestException('Either email or mobile is required');
      }

      if (mobile && !country_code) {
        throw new BadRequestException('Country code is required when mobile is provided');
      }

      // Validate username format (3-15 chars, letters, numbers, underscores only)
      const usernameRegex = /^[a-zA-Z0-9_]{3,15}$/;
      if (!usernameRegex.test(username.trim())) {
        throw new BadRequestException(
          'Username must be 3-15 characters using only letters (A-Z), numbers (0-9), or underscores (_). Spaces and special characters are not allowed.',
        );
      }

      // Normalize username
      const normalizedUsername = username.trim().toLowerCase();
      const normalizedEmail = email ? email.toLowerCase().trim() : null;
      const normalizedMobile = mobile ? mobile.trim() : null;
      const normalizedCountryCode = country_code ? country_code.trim() : null;

      // Check if username already exists in user_profiles table
      const { data: existingUser, error: usernameError } = await supabase
        .from('user_profiles')
        .select('username')
        .eq('username', normalizedUsername)
        .maybeSingle();

      if (usernameError && usernameError.code !== 'PGRST116') {
        this.logger.error('Error checking username:', usernameError);
        throw new BadRequestException('Error checking username availability');
      }

      if (existingUser) {
        throw new BadRequestException(
          'This username is already taken. Please try another.',
        );
      }

      // Check if username exists in password_reset_otps table with a user_id
      // (indicating the username belongs to an existing user)
      const { data: usernameOtpRecords, error: usernameOtpError } =
        await adminClient
          .from('password_reset_otps')
          .select('id, username, purpose, user_id')
          .eq('username', normalizedUsername);

      if (usernameOtpError && usernameOtpError.code !== 'PGRST116') {
        this.logger.error(
          'Error checking username in OTP table:',
          usernameOtpError,
        );
        throw new BadRequestException('Error checking username availability');
      }

      if (usernameOtpRecords && usernameOtpRecords.length > 0) {
        // Check if any record has a non-null user_id (meaning username belongs to existing user)
        const hasExistingUser = usernameOtpRecords.some(
          (record) => record.user_id !== null,
        );
        if (hasExistingUser) {
          throw new BadRequestException(
            'This username is already taken. Please try another.',
          );
        }
      }

      // Check if email already exists in auth.users (only if email is provided)
      if (normalizedEmail) {
        const { data: usersData, error: listError } =
          await adminClient.auth.admin.listUsers();

        if (!listError && usersData?.users) {
          const existingEmailUser = usersData.users.find(
            (u: any) => u.email?.toLowerCase() === normalizedEmail,
          );
          if (existingEmailUser) {
            throw new BadRequestException(
              'This email is already in use. Please try another.',
            );
          }
        }
      }

      // Check if mobile already exists in user_profiles (only if mobile is provided)
      if (normalizedMobile) {
        const { data: existingMobileUser, error: mobileError } = await supabase
          .from('user_profiles')
          .select('id, mobile, country_code')
          .eq('mobile', normalizedMobile)
          .eq('country_code', normalizedCountryCode)
          .maybeSingle();

        if (mobileError && mobileError.code !== 'PGRST116') {
          this.logger.error('Error checking mobile:', mobileError);
          throw new BadRequestException('Error checking mobile availability');
        }

        if (existingMobileUser) {
          throw new BadRequestException(
            'This mobile number is already in use. Please try another.',
          );
        }
      }

      // Generate OTP code
      // For mobile registration, always use "123456" as OTP
      // For email registration, generate random OTP
      const otpCode = normalizedMobile ? '123456' : this.emailService.generateVerificationCode();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      // Check if registration OTP already exists
      let existingOtp;
      if (normalizedEmail) {
        const { data, error: checkError } = await adminClient
          .from('password_reset_otps')
          .select('id')
          .eq('email', normalizedEmail)
          .eq('purpose', 'registration')
          .maybeSingle();

        if (checkError) {
          this.logger.error('Error checking existing registration OTP:', checkError);
          throw new BadRequestException('Error processing registration request');
        }
        existingOtp = data;
      } else if (normalizedMobile) {
        const { data, error: checkError } = await adminClient
          .from('password_reset_otps')
          .select('id')
          .eq('mobile', normalizedMobile)
          .eq('country_code', normalizedCountryCode)
          .eq('purpose', 'registration')
          .maybeSingle();

        if (checkError) {
          this.logger.error('Error checking existing registration OTP:', checkError);
          throw new BadRequestException('Error processing registration request');
        }
        existingOtp = data;
      }

      // Update existing record or insert new one
      let dbError;
      if (existingOtp) {
        // Update existing record
        const updateData: any = {
          username: normalizedUsername,
          otp_code: otpCode,
          expires_at: expiresAt.toISOString(),
          used: false,
          created_at: new Date().toISOString(),
          purpose: 'registration',
        };

        if (normalizedEmail) {
          updateData.email = normalizedEmail;
          updateData.mobile = null;
          updateData.country_code = null;
        } else if (normalizedMobile) {
          updateData.mobile = normalizedMobile;
          updateData.country_code = normalizedCountryCode;
          updateData.email = null;
        }

        const { error: updateError } = await adminClient
          .from('password_reset_otps')
          .update(updateData)
          .eq('id', existingOtp.id);

        dbError = updateError;
        if (updateError) {
          this.logger.error('Failed to update registration OTP:', updateError);
        }
      } else {
        // Insert new record (user_id is NULL for registration)
        const insertData: any = {
          user_id: null, // NULL because user doesn't exist yet
          username: normalizedUsername,
          otp_code: otpCode,
          expires_at: expiresAt.toISOString(),
          used: false,
          purpose: 'registration',
        };

        if (normalizedEmail) {
          insertData.email = normalizedEmail;
        } else if (normalizedMobile) {
          insertData.mobile = normalizedMobile;
          insertData.country_code = normalizedCountryCode;
        }

        const { error: insertError } = await adminClient
          .from('password_reset_otps')
          .insert(insertData);

        dbError = insertError;
        if (insertError) {
          this.logger.error('Failed to store registration OTP:', insertError);
        }
      }

      if (dbError) {
        throw new BadRequestException('Failed to process registration request');
      }

      // Send OTP email only if email is provided
      if (normalizedEmail) {
        try {
          await this.emailService.sendVerificationEmail(
            normalizedEmail,
            otpCode,
            'verification',
            normalizedUsername,
          );
        } catch (emailError) {
          this.logger.error('Failed to send registration email:', emailError);
          // Don't fail the request if email fails, but log it
        }

        return {
          statusCode: 200,
          message: 'Enter the code sent to your email.',
          email: normalizedEmail,
        };
      } else {
        // Mobile registration - OTP stored but not sent via email
        return {
          statusCode: 200,
          message: 'Enter the code sent to your phone number.',
          mobile: normalizedMobile,
          country_code: normalizedCountryCode,
        };
      }
    } catch (error) {
      this.logger.error('Register init error:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Error in registration process');
    }
  }

  /**
   * Step 3: Complete Registration - Verify OTP and create user
   */
  async completeRegistration(completeRegistrationDto: CompleteRegistrationDto) {
    const {
      email,
      username,
      otp_code,
      password,
      confirmPassword,
      mobile,
      country_code,
    } = completeRegistrationDto;

    // Validate password match
    if (password !== confirmPassword) {
      throw new BadRequestException(
        'Password does not match. Please try again.',
      );
    }

      // Password format validation (also handled by DTO, but double-check)
      const passwordRegex =
        /^(?=[A-Za-z])(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[!@#$%^&*])[A-Za-z0-9!@#$%^&*]{8,16}$/;
      if (!passwordRegex.test(password)) {
        throw new BadRequestException(
          'Password must be 8-16 characters. Adding an uppercase letter, a number, and a special character is recommended for stronger security.',
        );
      }

    try {
      const supabase = this.supabaseService.getClient();
      const adminClient = this.supabaseService.getAdminClient();

      if (!adminClient) {
        throw new BadRequestException('Admin client not configured');
      }

      // Validate that either email or mobile is provided
      if (!email && !mobile) {
        throw new BadRequestException('Either email or mobile is required');
      }

      if (mobile && !country_code) {
        throw new BadRequestException('Country code is required when mobile is provided');
      }

      const normalizedEmail = email ? email.toLowerCase().trim() : null;
      const normalizedUsername = username.trim().toLowerCase();
      const normalizedMobile = mobile ? mobile.trim() : null;
      const normalizedCountryCode = country_code ? country_code.trim() : null;

      // Validate username format (3-15 chars, letters, numbers, underscores only)
      const usernameRegex = /^[a-zA-Z0-9_]{3,15}$/;
      if (!usernameRegex.test(username.trim())) {
        throw new BadRequestException(
          'Username must be 3-15 characters using only letters (A-Z), numbers (0-9), or underscores (_). Spaces and special characters are not allowed.',
        );
      }

      // Check username uniqueness in user_profiles table
      const { data: usernameCheck, error: usernameError } = await supabase
        .from('user_profiles')
        .select('username')
        .eq('username', normalizedUsername)
        .maybeSingle();

      if (usernameError && usernameError.code !== 'PGRST116') {
        this.logger.error('Error checking username:', usernameError);
        throw new BadRequestException('Error checking username availability');
      }

      if (usernameCheck) {
        throw new BadRequestException(
          'This username is already taken. Please try another.',
        );
      }

      // Check email uniqueness in auth.users table (only if email is provided)
      if (normalizedEmail) {
        const { data: usersData, error: listError } =
          await adminClient.auth.admin.listUsers();

        if (!listError && usersData?.users) {
          const existingUser = usersData.users.find(
            (u: any) => u.email?.toLowerCase() === normalizedEmail,
          );
          if (existingUser) {
            throw new BadRequestException(
              'This email is already in use. Please try another.',
            );
          }
        }

        // Check email uniqueness in password_reset_otps table
        const { data: emailOtpRecords, error: emailOtpError } = await adminClient
          .from('password_reset_otps')
          .select('id, email, purpose, user_id')
          .eq('email', normalizedEmail);

        if (emailOtpError && emailOtpError.code !== 'PGRST116') {
          this.logger.error('Error checking email in OTP table:', emailOtpError);
          throw new BadRequestException('Error checking email availability');
        }

        if (emailOtpRecords && emailOtpRecords.length > 0) {
          const hasExistingUser = emailOtpRecords.some(
            (record) => record.user_id !== null,
          );
          if (hasExistingUser) {
            throw new BadRequestException(
              'This email is already in use. Please try another.',
            );
          }
        }
      }

      // Check mobile uniqueness in user_profiles table (only if mobile is provided)
      if (normalizedMobile) {
        const { data: existingMobileUser, error: mobileError } = await supabase
          .from('user_profiles')
          .select('id, mobile, country_code')
          .eq('mobile', normalizedMobile)
          .eq('country_code', normalizedCountryCode)
          .maybeSingle();

        if (mobileError && mobileError.code !== 'PGRST116') {
          this.logger.error('Error checking mobile:', mobileError);
          throw new BadRequestException('Error checking mobile availability');
        }

        if (existingMobileUser) {
          throw new BadRequestException(
            'This mobile number is already in use. Please try another.',
          );
        }
      }

      // Check username uniqueness in password_reset_otps table
      // Check if there are any OTP records with this username that have a user_id
      // (indicating the username belongs to an existing user)
      const { data: usernameOtpRecords, error: usernameOtpError } =
        await adminClient
          .from('password_reset_otps')
          .select('id, username, purpose, user_id')
          .eq('username', normalizedUsername);

      if (usernameOtpError && usernameOtpError.code !== 'PGRST116') {
        this.logger.error(
          'Error checking username in OTP table:',
          usernameOtpError,
        );
        throw new BadRequestException('Error checking username availability');
      }

      if (usernameOtpRecords && usernameOtpRecords.length > 0) {
        // Check if any record has a non-null user_id (meaning username belongs to existing user)
        const hasExistingUser = usernameOtpRecords.some(
          (record) => record.user_id !== null,
        );
        if (hasExistingUser) {
          throw new BadRequestException(
            'This username is already taken. Please try another.',
          );
        }
      }

      // Verify OTP first - find by email or mobile
      let otpRecord;
      let findError;
      
      if (normalizedEmail) {
        const result = await adminClient
          .from('password_reset_otps')
          .select('*')
          .eq('email', normalizedEmail)
          .eq('otp_code', otp_code)
          .eq('purpose', 'registration')
          .maybeSingle();

        findError = result.error;
        otpRecord = result.data;

        if (findError) {
          this.logger.error('Error finding registration OTP:', findError);
          throw new BadRequestException('Error verifying OTP');
        }
      } else if (normalizedMobile) {
        const result = await adminClient
          .from('password_reset_otps')
          .select('*')
          .eq('mobile', normalizedMobile)
          .eq('country_code', normalizedCountryCode)
          .eq('otp_code', otp_code)
          .eq('purpose', 'registration')
          .maybeSingle();

        findError = result.error;
        otpRecord = result.data;

        if (findError) {
          this.logger.error('Error finding registration OTP:', findError);
          throw new BadRequestException('Error verifying OTP');
        }
      }

      if (findError) {
        this.logger.error('Error finding registration OTP:', findError);
        throw new BadRequestException('Error verifying OTP');
      }

      // Check if OTP exists
      if (!otpRecord) {
        throw new BadRequestException(
          'Validation code is incorrect or has expired.',
        );
      }

      // Check if OTP is already used
      // if (otpRecord.used) {
      //   throw new BadRequestException(
      //     'OTP code has already been used. Please request a new one.',
      //   );
      // }

      // Check if OTP is expired
      const expiresAt = new Date(otpRecord.expires_at);
      const now = new Date();

      if (now > expiresAt) {
        throw new BadRequestException(
          'Validation code is incorrect or has expired.',
        );
      }

      // Verify that the username from request matches the one stored in OTP record
      // (optional validation - allows flexibility if user wants to change username)
      const otpUsername = otpRecord.username?.toLowerCase().trim();
      if (otpUsername && otpUsername !== normalizedUsername) {
        this.logger.warn(
          `Username mismatch: OTP has "${otpUsername}" but request has "${normalizedUsername}"`,
        );
        // We'll use the username from the request, but log the mismatch
      }

      // Mark OTP as used
      const { error: markUsedError } = await adminClient
        .from('password_reset_otps')
        .update({ used: true })
        .eq('id', otpRecord.id);

      if (markUsedError) {
        this.logger.error('Failed to mark OTP as used:', markUsedError);
        // Don't fail registration, but log it
      }

      // Prepare user metadata
      const userMetadata: Record<string, any> = {
        username: normalizedUsername,
      };

      if (normalizedMobile) {
        userMetadata.mobile = normalizedMobile;
      }

      if (normalizedCountryCode) {
        userMetadata.country_code = normalizedCountryCode;
      }

      // For mobile-only registration, generate a placeholder email
      // Supabase Auth requires an email, so we'll use a generated one
      let userEmail = normalizedEmail;
      if (!userEmail && normalizedMobile) {
        // Generate a unique email for mobile-only users using valid email format
        // Format: m{country_code}{mobile}@joyer.local (starts with letter 'm' for valid email)
        const sanitizedMobile = normalizedMobile.replace(/[^0-9]/g, '');
        const sanitizedCountryCode = normalizedCountryCode?.replace(/[^0-9]/g, '') || '';
        userEmail = `m${sanitizedCountryCode}${sanitizedMobile}@joyer.local`;
      }

      // Create user in Supabase Auth with metadata
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: userEmail,
        password,
        options: {
          data: userMetadata,
        },
      });

      if (signUpError) {
        throw new BadRequestException(signUpError.message);
      }

      if (!data.user) {
        throw new BadRequestException('Failed to create user');
      }

      // Update user profile with mobile and country_code if provided
      // The trigger will create the profile, but we need to update it with additional data
      // If mobile is provided, ensure mobile is stored and email-related fields are not set
      const profileUpdateData: any = {
        updated_at: new Date().toISOString(),
      };

      if (normalizedMobile) {
        // For mobile registration, store mobile and country_code, not email
        profileUpdateData.mobile = normalizedMobile;
        profileUpdateData.country_code = normalizedCountryCode || null;
        // Ensure email_verified is false for mobile-only users
        profileUpdateData.email_verified = false;
      } else if (normalizedEmail) {
        // For email registration, ensure mobile is null
        profileUpdateData.mobile = null;
        profileUpdateData.country_code = null;
      }

      const { error: profileError } = await supabase
        .from('user_profiles')
        .update(profileUpdateData)
        .eq('id', data.user.id);

      if (profileError) {
        // Log error but don't fail registration
        this.logger.error('Failed to update user profile:', profileError);
      }

      // Update the OTP record with user_id now that user exists
      const { error: updateOtpError } = await adminClient
        .from('password_reset_otps')
        .update({ user_id: data.user.id })
        .eq('id', otpRecord.id);

      if (updateOtpError) {
        this.logger.error('Failed to update OTP with user_id:', updateOtpError);
        // Don't fail registration, but log it
      }

      // For mobile registration, update Supabase Auth user to store phone and clear email
      if (normalizedMobile && adminClient) {
        try {
          // Format phone number with country code for Supabase
          const fullPhoneNumber = `${normalizedCountryCode}${normalizedMobile}`;
          
          // Update user in Supabase Auth to set phone field
          // Note: Supabase Auth requires email, so placeholder email remains
          // But we set phone field to store the mobile number
          await adminClient.auth.admin.updateUserById(data.user.id, {
            phone: fullPhoneNumber,
            phone_confirm: true, // Mark phone as confirmed since we verified via OTP
            email_confirm: true, // Confirm email to allow immediate sign in
            user_metadata: {
              ...userMetadata,
              phone: fullPhoneNumber,
            },
          });
        } catch (phoneUpdateError) {
          this.logger.warn('Error updating user phone in Supabase Auth:', phoneUpdateError);
          // Continue even if phone update fails - user is still created
        }
      } else {
        // For email registration, confirm email using admin client
        try {
          await adminClient.auth.admin.updateUserById(data.user.id, {
            email_confirm: true,
          });
        } catch (confirmError) {
          this.logger.warn('Error confirming email (may already be confirmed):', confirmError);
          // Continue even if confirmation fails (email might already be confirmed)
        }
      }

      // Try to get token from signUp session first (if available)
      let token = data.session?.access_token;

      // If no session from signUp, sign in the user to get access token
      if (!token) {
        // Wait a small delay for email confirmation to propagate
        await new Promise((resolve) => setTimeout(resolve, 300));

        const { data: signInData, error: signInError } =
          await supabase.auth.signInWithPassword({
            email: userEmail,
            password,
          });

        if (signInError) {
          this.logger.error('Error signing in user after registration:', signInError);
          
          // If sign in fails due to email not confirmed, try one more time after a longer delay
          if (signInError.message?.includes('Email not confirmed')) {
            await new Promise((resolve) => setTimeout(resolve, 1000)); // Wait 1 second
            
            const { data: retrySignInData, error: retrySignInError } =
              await supabase.auth.signInWithPassword({
                email: userEmail,
                password,
              });

            if (retrySignInError || !retrySignInData.session) {
              throw new BadRequestException('Failed to create session after registration');
            }

            token = retrySignInData.session.access_token;
          } else {
            throw new BadRequestException('Failed to create session after registration');
          }
        } else {
          token = signInData.session?.access_token;
        }
      }

      if (!token) {
        throw new BadRequestException('Failed to get access token after registration');
      }

      // Get user stats (followers/following counts)
      const { data: statsData } = await supabase
        .from('user_stats')
        .select('followers_count, following_count')
        .eq('id', data.user.id)
        .single();

      // Prepare user data for response
      const userData = {
        id: data.user.id,
        username: normalizedUsername,
        email: normalizedEmail || null, // Only return actual email, not placeholder
        mobile: normalizedMobile || null,
        country_code: normalizedCountryCode || null,
        role: data.user.role || 'authenticated',
        stats: {
          followers: statsData?.followers_count || 0,
          following: statsData?.following_count || 0,
        },
      };

      return {
        statusCode: 200,
        token,
        user: userData,
        message: 'Registration successful',
      };
    } catch (error) {
      this.logger.error('Complete registration error:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Sign Up failed. Please try again.');
    }
  }

  /**
   * Complete Register - Update user profile with additional information
   */
  async completeRegister(completeRegisterDto: CompleteRegisterDto) {
    const {
      id,
      profile_picture,
      background_picture,
      name,
      joyer_location,
      joyer_status,
      title,
      sub_title,
    } = completeRegisterDto;

    // Trim and validate ID
    const trimmedId = typeof id === 'string' ? id.trim() : id;
    
    this.logger.log(`Complete register request for user: ${trimmedId}`);

    try {
      // Validate ID format
      if (!trimmedId || typeof trimmedId !== 'string') {
        throw new BadRequestException('User ID is required and must be a valid UUID');
      }

      // Validate UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(trimmedId)) {
        throw new BadRequestException(`Invalid UUID format: ${trimmedId}`);
      }

      const supabase = this.supabaseService.getClient();
      const adminClient = this.supabaseService.getAdminClient();

      if (!adminClient) {
        throw new BadRequestException('Admin client not configured');
      }

      // Validate user exists
      this.logger.log(`Checking if user exists: ${trimmedId}`);
      const { data: userProfile, error: profileError } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('id', trimmedId)
        .maybeSingle();

      if (profileError) {
        this.logger.error('Error finding user profile:', profileError);
        this.logger.error('Profile error details:', JSON.stringify(profileError, null, 2));
        throw new BadRequestException(
          `Error finding user profile: ${profileError.message || 'Database error'}`,
        );
      }

      if (!userProfile) {
        this.logger.warn(`User profile not found for ID: ${trimmedId}`);
        throw new BadRequestException(`User not found with ID: ${trimmedId}`);
      }

      this.logger.log(`User profile found: ${trimmedId}`);

      // Validate required fields
      if (!name || !name.trim()) {
        throw new BadRequestException('Name is required');
      }

      if (!joyer_location || !joyer_location.trim()) {
        throw new BadRequestException('Location is required');
      }

      // Validate name format: 2-45 characters, letters, numbers, hyphens, apostrophes, accents
      // No emojis or special characters
      const nameRegex = /^[\p{L}\p{N}\s'-]{2,45}$/u;
      const trimmedName = name.trim();
      if (!nameRegex.test(trimmedName)) {
        throw new BadRequestException(
          'Display name must be 2-45 characters and may include letters, numbers, hyphens, apostrophes, and accents. No emojis or special characters.',
        );
      }

      const baseUrl = this.configService.get<string>('BASE_URL') || 'http://localhost:3000';
      // Prepare update data
      const updateData: Record<string, any> = {};

      if (profile_picture) {
        updateData.profile_picture = profile_picture;
      }

      if (background_picture) {
        // Store header picture in background_picture JSONB field
        updateData.background_picture = background_picture;
      }


      let profile_pic = null;
      let background_pic = null;

      if (profile_picture) {
        profile_pic = `${profile_picture}`;
      }

      if (background_picture) {
        // Store header picture in background_picture JSONB field
        background_pic = `${background_picture}`;
      }

      // Split name into first_name and last_name if possible
      const nameParts = trimmedName.split(/\s+/);
      if (nameParts.length > 1) {
        updateData.first_name = nameParts[0];
        updateData.last_name = nameParts.slice(1).join(' ');
      } else {
        updateData.first_name = nameParts[0];
        updateData.last_name = null;
      }

      // Location is mandatory, so always set it
      updateData.joyer_location = joyer_location.trim();

      if (joyer_status) {
        updateData.joyer_status = joyer_status;
      }

      if (title) {
        // Check if title_id column exists, if not we might need a migration
        // For now, we'll try to update it
        updateData.title_id = title;
      }


      if (sub_title) {
        // Check if title_id column exists, if not we might need a migration
        // For now, we'll try to update it
        updateData.sub_title_id = sub_title;
      }

      // Update user profile
      // Check if there's anything to update
      if (Object.keys(updateData).length === 0) {
        this.logger.warn('No data to update');
        // Still return success but fetch current profile
      }

      let updatedProfile;
      if (Object.keys(updateData).length > 0) {
        this.logger.log(`Updating profile with data:`, updateData);
        
        // Use admin client to bypass RLS if needed
        const { data: updateResult, error: updateError } = await adminClient
          .from('user_profiles')
          .update(updateData)
          .eq('id', trimmedId)
          .select()
          .maybeSingle();

        if (updateError) {
          this.logger.error('Error updating user profile:', updateError);
          this.logger.error('Update error details:', JSON.stringify(updateError, null, 2));
          
          // Check if error is due to missing columns
          if (updateError.message?.includes('column') && updateError.message?.includes('does not exist')) {
            throw new BadRequestException(
              `Database column error: ${updateError.message}. Please run the migration: database/complete-register-migration.sql`,
            );
          }
          
          throw new BadRequestException(`Failed to update profile: ${updateError.message}`);
        }

        updatedProfile = updateResult;
        this.logger.log(`Update result:`, updatedProfile ? 'Success' : 'No rows updated');
      }

      // If update didn't return profile (or no update needed), fetch it
      if (!updatedProfile) {
        this.logger.log('Fetching profile after update');
        const { data: fetchedProfile, error: fetchError } = await adminClient
          .from('user_profiles')
          .select('*')
          .eq('id', trimmedId)
          .single();

        if (fetchError) {
          this.logger.error('Error fetching user profile:', fetchError);
          throw new BadRequestException(`Error fetching user profile: ${fetchError.message}`);
        }

        if (!fetchedProfile) {
          throw new BadRequestException('User profile not found');
        }

        updatedProfile = fetchedProfile;
      }

      // Get updated user data with stats
      const { data: statsData } = await supabase
        .from('user_stats')
        .select('followers_count, following_count')
        .eq('id', trimmedId)
        .single();

      // Get user email from auth.users
      const { data: userData, error: userError } =
        await adminClient.auth.admin.getUserById(trimmedId);

      // Extract header picture URL from background_picture JSONB
      const headerPictureUrl = updatedProfile.background_picture || null;

      


       

      const userResponse = {
        id: updatedProfile.id,
        username: updatedProfile.username,
        email: userData?.user?.email || null,
        mobile: updatedProfile.mobile || null,
        country_code: updatedProfile.country_code || null,
        first_name: updatedProfile.first_name || null,
        last_name: updatedProfile.last_name || null,
        profile_picture: profile_pic || null,
        background_picture: background_pic || null,
        joyer_location: updatedProfile.joyer_location || null,
        joyer_status: updatedProfile.joyer_status || 'active',
        title_id: updatedProfile.title_id || null,
        sub_title_id: updatedProfile.sub_title_id || null,
        role: updatedProfile.role || 'user',
        stats: {
          followers: statsData?.followers_count || 0,
          following: statsData?.following_count || 0,
        },
      };

      return {
        statusCode: 200,
        message: 'Profile updated successfully',
        user: userResponse,
      };
    } catch (error) {
      this.logger.error('Complete register error:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(
        'Failed to update profile. Please try again.',
        error.message,
      );
    }
  }

  /**
   * Get all joyer types with their selections
   */
  async getTitleTypes() {
    try {
      const supabase = this.supabaseService.getClient();

      // Get all joyer types
      const { data: types, error: typesError } = await supabase
        .from('joyer_types')
        .select('*')
        .order('display_order', { ascending: true });

      if (typesError) {
        this.logger.error('Error fetching joyer types:', typesError);
        throw new BadRequestException('Error fetching joyer types');
      }

      if (!types || types.length === 0) {
        return {
          statusCode: 200,
          data: [],
          message: 'No joyer types found',
        };
      }

      // Get all selections grouped by type
      const { data: selections, error: selectionsError } = await supabase
        .from('joyer_type_selections')
        .select('*')
        .order('display_order', { ascending: true });

      if (selectionsError) {
        this.logger.error('Error fetching joyer type selections:', selectionsError);
        throw new BadRequestException('Error fetching joyer type selections');
      }

      // Group selections by type_id
      const selectionsByType: Record<string, any[]> = {};
      if (selections) {
        selections.forEach((selection) => {
          const typeId = selection.joyer_type_id;
          if (!selectionsByType[typeId]) {
            selectionsByType[typeId] = [];
          }
          selectionsByType[typeId].push({
            id: selection.id,
            name: selection.name,
            description: selection.description,
          });
        });
      }

      // Combine types with their selections
      const result = types.map((type) => ({
        id: type.id,
        name: type.name,
        description: type.description,
        selections: (selectionsByType[type.id] || []).map((selection) => ({
          id: selection.id,
          name: selection.name,
          description: selection.description,
        })),
        selection_count: selectionsByType[type.id]?.length || 0,
      }));

      return {
        statusCode: 200,
        data: result,
        message: 'Joyer types fetched successfully',
      };
    } catch (error) {
      this.logger.error('Get title types error:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Error fetching joyer types');
    }
  }

  /**
   * Get selections for a specific joyer type
   */
  async getTitleTypeSelections(typeName: string) {
    try {
      const supabase = this.supabaseService.getClient();

      // Get the joyer type
      const { data: type, error: typeError } = await supabase
        .from('joyer_types')
        .select('*')
        .eq('name', typeName)
        .single();

      if (typeError || !type) {
        throw new BadRequestException(`Joyer type '${typeName}' not found`);
      }

      // Get selections for this type
      const { data: selections, error: selectionsError } = await supabase
        .from('joyer_type_selections')
        .select('*')
        .eq('joyer_type_id', type.id)
        .order('display_order', { ascending: true });

      if (selectionsError) {
        this.logger.error('Error fetching selections:', selectionsError);
        throw new BadRequestException('Error fetching selections');
      }

      return {
        statusCode: 200,
        data: {
          type: {
            id: type.id,
            name: type.name,
            description: type.description,
          },
          selections: (selections || []).map((selection) => ({
            id: selection.id,
            name: selection.name,
            description: selection.description,
          })),
          count: selections?.length || 0,
        },
        message: 'Selections fetched successfully',
      };
    } catch (error) {
      this.logger.error('Get title type selections error:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Error fetching selections');
    }
  }

  
}

