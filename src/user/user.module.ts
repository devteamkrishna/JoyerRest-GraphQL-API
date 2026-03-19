import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { SupabaseService } from '../auth/supabase.service';
import { AuthGuard } from '../auth/auth.guard';
import { EmailService } from './email.service';
import { UploadService } from './upload.service';
import { AuthModule } from 'src/auth/auth.module';
import { QrService } from './qr.service';

@Module({
  imports: [
    AuthModule,   // <-- instead of AuthGuard
  ],  
  providers: [UserService, SupabaseService, EmailService, UploadService, QrService],
  controllers: [UserController],
  exports: [UserService, SupabaseService, EmailService, UploadService, QrService],
})
export class UserModule {}

