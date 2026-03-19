import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { SupabaseService } from './supabase.service';
import { AuthGuard } from './auth.guard';
import { EmailService } from './email.service';
import { UploadService } from './upload.service';

@Module({
  providers: [AuthService, SupabaseService, AuthGuard, EmailService, UploadService],
  controllers: [AuthController],
  exports: [AuthService, SupabaseService, AuthGuard],
})
export class AuthModule {}

