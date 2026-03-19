import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService implements OnModuleInit {
  private readonly logger = new Logger(SupabaseService.name);
  private supabaseClient: SupabaseClient;
  private supabaseAdminClient: SupabaseClient;
  private isConfigured = false;

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
    const supabaseAnonKey = this.configService.get<string>('SUPABASE_ANON_KEY');
    const supabaseServiceRoleKey = this.configService.get<string>(
      'SUPABASE_SERVICE_ROLE_KEY',
    );

    // Check if configuration is missing or contains placeholders
    if (
      !supabaseUrl ||
      !supabaseAnonKey ||
      supabaseUrl.includes('your_supabase_url') ||
      supabaseAnonKey.includes('your_supabase_anon_key')
    ) {
      this.logger.warn(
        'Supabase is not configured. Auth endpoints will not work. Please set SUPABASE_URL and SUPABASE_ANON_KEY in your .env file',
      );
      return;
    }

    // Validate URL format
    try {
      const url = new URL(supabaseUrl);
      if (!['http:', 'https:'].includes(url.protocol)) {
        this.logger.warn(
          'Invalid Supabase URL protocol. Must use HTTP or HTTPS.',
        );
        return;
      }
    } catch (error) {
      this.logger.warn(
        `Invalid Supabase URL format: ${supabaseUrl}. Must be a valid HTTP or HTTPS URL.`,
      );
      return;
    }

    try {
      // Client for user operations
      this.supabaseClient = createClient(supabaseUrl, supabaseAnonKey);

      // Admin client for service role operations
      if (supabaseServiceRoleKey && !supabaseServiceRoleKey.includes('your_')) {
        this.supabaseAdminClient = createClient(
          supabaseUrl,
          supabaseServiceRoleKey,
          {
            auth: {
              autoRefreshToken: false,
              persistSession: false,
            },
          },
        );
      }

      this.isConfigured = true;
      this.logger.log('Supabase client initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize Supabase client', error);
    }
  }

  getClient(): SupabaseClient {
    if (!this.isConfigured || !this.supabaseClient) {
      throw new Error(
        'Supabase is not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY in your .env file',
      );
    }
    return this.supabaseClient;
  }

  getAdminClient(): SupabaseClient {
    if (!this.isConfigured) {
      throw new Error(
        'Supabase is not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY in your .env file',
      );
    }
    return this.supabaseAdminClient || this.supabaseClient;
  }

  isSupabaseConfigured(): boolean {
    return this.isConfigured;
  }
}

