import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseService } from '../auth/supabase.service';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);
  private readonly uploadDir: string;
  private readonly headerUploadDir: string;

  constructor(
    private configService: ConfigService,
    private supabaseService: SupabaseService,
  ) {
    // Create uploads directory if it doesn't exist
    this.uploadDir = path.join(process.cwd(), 'uploads', 'profiles');
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
    // Create header uploads directory if it doesn't exist
    this.headerUploadDir = path.join(process.cwd(), 'uploads', 'headers');
    if (!fs.existsSync(this.headerUploadDir)) {
      fs.mkdirSync(this.headerUploadDir, { recursive: true });
    }
  }

  /**
   * Upload profile picture to local filesystem
   */
  async uploadProfilePictureServer(
    file: any,
    userId: string,
  ): Promise<string> {
    try {
      // Validate file
      if (!file) {
        throw new BadRequestException('No file provided');
      }

      // Get file buffer and metadata
      const fileBuffer = file.buffer || file.data || (file.file ? await this.readFileBuffer(file.file) : null);
      const mimetype = file.mimetype || file.type || 'image/jpeg';
      const originalname = file.originalname || file.filename || 'image.jpg';
      const fileSize = file.size || (fileBuffer ? fileBuffer.length : 0);

      if (!fileBuffer) {
        throw new BadRequestException('Invalid file data');
      }

      // Validate file type
      const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedMimeTypes.includes(mimetype)) {
        throw new BadRequestException(
          'Invalid file type. Only JPEG, PNG, GIF, and WebP images are allowed.',
        );
      }

      // Validate file size (max 5MB)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (fileSize > maxSize) {
        throw new BadRequestException('File size exceeds 5MB limit');
      }


      const timestamp = Date.now();

      // Generate unique filename
      const fileExtension = path.extname(originalname) || '.jpg';
      const fileName = `${userId}-${timestamp}-${uuidv4()}${fileExtension}`;

      //const fileName = `${userId}-${uuidv4()}${fileExtension}`;

      // Try to upload to Supabase Storage first
      // const supabase = this.supabaseService.getClient();
      
      // try {
      //   // Upload to Supabase Storage bucket 'profiles'
      //   const { data: uploadData, error: uploadError } = await supabase.storage
      //     .from('profiles')
      //     .upload(fileName, fileBuffer, {
      //       contentType: mimetype,
      //       upsert: false,
      //     });

      //   if (!uploadError && uploadData) {
      //     // Get public URL
      //     const { data: urlData } = supabase.storage
      //       .from('profiles')
      //       .getPublicUrl(fileName);

      //     if (urlData?.publicUrl) {
      //       this.logger.log(`Profile picture uploaded to Supabase: ${urlData.publicUrl}`);
      //       return urlData.publicUrl;
      //     }
      //   }

      //   // If Supabase upload fails, fall back to local storage
      //   this.logger.warn('Supabase storage upload failed, using local storage:', uploadError?.message);
      // } catch (supabaseError) {
      //   this.logger.warn('Supabase storage not available, using local storage:', supabaseError);
      // }

      // Fallback: Save to local filesystem
      const localFilePath = path.join(this.uploadDir, fileName);
      fs.writeFileSync(localFilePath, fileBuffer);

      // Return local URL (you may want to configure a base URL in your .env)
      const baseUrl = this.configService.get<string>('BASE_URL') || 'http://localhost:3000';
      const publicUrl = `profiles/${fileName}`;

      this.logger.log(`Profile picture saved locally: ${publicUrl}`);
      return publicUrl;
    } catch (error) {
      this.logger.error('Error uploading profile picture:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Failed to upload profile picture');
    }
  }

  /**
   * Upload profile picture to Supabase Storage or local filesystem
   */
  async uploadProfilePicture(
    file: any,
    userId: string,
  ): Promise<string> {
    try {
      // Validate file
      if (!file) {
        throw new BadRequestException('No file provided');
      }

      // Get file buffer and metadata
      const fileBuffer = file.buffer || file.data || (file.file ? await this.readFileBuffer(file.file) : null);
      const mimetype = file.mimetype || file.type || 'image/jpeg';
      const originalname = file.originalname || file.filename || 'image.jpg';
      const fileSize = file.size || (fileBuffer ? fileBuffer.length : 0);

      if (!fileBuffer) {
        throw new BadRequestException('Invalid file data');
      }

      // Validate file type
      const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedMimeTypes.includes(mimetype)) {
        throw new BadRequestException(
          'Invalid file type. Only JPEG, PNG, GIF, and WebP images are allowed.',
        );
      }

      // Validate file size (max 5MB)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (fileSize > maxSize) {
        throw new BadRequestException('File size exceeds 5MB limit');
      }

      // Generate unique filename
      const fileExtension = path.extname(originalname) || '.jpg';
      const fileName = `${userId}-${uuidv4()}${fileExtension}`;

      // Try to upload to Supabase Storage first
      const supabase = this.supabaseService.getClient();
      
      try {
        // Upload to Supabase Storage bucket 'profiles'
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('profiles')
          .upload(fileName, fileBuffer, {
            contentType: mimetype,
            upsert: false,
          });

        if (!uploadError && uploadData) {
          // Get public URL
          const { data: urlData } = supabase.storage
            .from('profiles')
            .getPublicUrl(fileName);

          if (urlData?.publicUrl) {
            this.logger.log(`Profile picture uploaded to Supabase: ${urlData.publicUrl}`);
            return urlData.publicUrl;
          }
        }

        // If Supabase upload fails, fall back to local storage
        this.logger.warn('Supabase storage upload failed, using local storage:', uploadError?.message);
      } catch (supabaseError) {
        this.logger.warn('Supabase storage not available, using local storage:', supabaseError);
      }

      // Fallback: Save to local filesystem
      const localFilePath = path.join(this.uploadDir, fileName);
      fs.writeFileSync(localFilePath, fileBuffer);

      // Return local URL (you may want to configure a base URL in your .env)
      const baseUrl = this.configService.get<string>('BASE_URL') || 'http://localhost:3000';
      const publicUrl = `profiles/${fileName}`;

      this.logger.log(`Profile picture saved locally: ${publicUrl}`);
      return publicUrl;
    } catch (error) {
      this.logger.error('Error uploading profile picture:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Failed to upload profile picture');
    }
  }

  /**
   * Read file buffer from Fastify multipart stream
   */
  private async readFileBuffer(file: any): Promise<Buffer> {
    const chunks: Buffer[] = [];
    for await (const chunk of file) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }

   /**
   * Upload header picture to Supabase Storage or local filesystem
   */
   async uploadHeaderPictureServer(
    file: any,
    userId: string,
  ): Promise<string> {
    try {
      // Validate file
      if (!file) {
        throw new BadRequestException('No file provided');
      }

      // Get file buffer and metadata
      const fileBuffer = file.buffer || file.data || (file.file ? await this.readFileBuffer(file.file) : null);
      const mimetype = file.mimetype || file.type || 'image/jpeg';
      const originalname = file.originalname || file.filename || 'image.jpg';
      const fileSize = file.size || (fileBuffer ? fileBuffer.length : 0);

      if (!fileBuffer) {
        throw new BadRequestException('Invalid file data');
      }

      // Validate file type
      const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedMimeTypes.includes(mimetype)) {
        throw new BadRequestException(
          'Invalid file type. Only JPEG, PNG, GIF, and WebP images are allowed.',
        );
      }

      // Validate file size (max 5MB)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (fileSize > maxSize) {
        throw new BadRequestException('File size exceeds 5MB limit');
      }


      const timestamp = Date.now();

      // Generate unique filename
      const fileExtension = path.extname(originalname) || '.jpg';
      const fileName = `${userId}-${timestamp}-${uuidv4()}${fileExtension}`;

      // Try to upload to Supabase Storage first
      // const supabase = this.supabaseService.getClient();
      
      // try {
      //   // Upload to Supabase Storage bucket 'profiles' (or create a 'headers' bucket)
      //   // Using 'profiles' bucket for now, but you can create a separate 'headers' bucket if needed
      //   const { data: uploadData, error: uploadError } = await supabase.storage
      //     .from('profiles')
      //     .upload(`headers/${fileName}`, fileBuffer, {
      //       contentType: mimetype,
      //       upsert: false,
      //     });

      //   if (!uploadError && uploadData) {
      //     // Get public URL
      //     const { data: urlData } = supabase.storage
      //       .from('profiles')
      //       .getPublicUrl(`headers/${fileName}`);

      //     if (urlData?.publicUrl) {
      //       this.logger.log(`Header picture uploaded to Supabase: ${urlData.publicUrl}`);
      //       return urlData.publicUrl;
      //     }
      //   }

      //   // If Supabase upload fails, fall back to local storage
      //   this.logger.warn('Supabase storage upload failed, using local storage:', uploadError?.message);
      // } catch (supabaseError) {
      //   this.logger.warn('Supabase storage not available, using local storage:', supabaseError);
      // }

      // Fallback: Save to local filesystem
      const localFilePath = path.join(this.headerUploadDir, fileName);
      fs.writeFileSync(localFilePath, fileBuffer);

      // Return local URL (you may want to configure a base URL in your .env)
      const baseUrl = this.configService.get<string>('BASE_URL') || 'http://localhost:3000';
      const publicUrl = `headers/${fileName}`;

      this.logger.log(`Header picture saved locally: ${publicUrl}`);
      return publicUrl;
    } catch (error) {
      this.logger.error('Error uploading header picture:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Failed to upload header picture');
    }
  }

  /**
   * Upload header picture to Supabase Storage or local filesystem
   */
  async uploadHeaderPicture(
    file: any,
    userId: string,
  ): Promise<string> {
    try {
      // Validate file
      if (!file) {
        throw new BadRequestException('No file provided');
      }

      // Get file buffer and metadata
      const fileBuffer = file.buffer || file.data || (file.file ? await this.readFileBuffer(file.file) : null);
      const mimetype = file.mimetype || file.type || 'image/jpeg';
      const originalname = file.originalname || file.filename || 'image.jpg';
      const fileSize = file.size || (fileBuffer ? fileBuffer.length : 0);

      if (!fileBuffer) {
        throw new BadRequestException('Invalid file data');
      }

      // Validate file type
      const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedMimeTypes.includes(mimetype)) {
        throw new BadRequestException(
          'Invalid file type. Only JPEG, PNG, GIF, and WebP images are allowed.',
        );
      }

      // Validate file size (max 5MB)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (fileSize > maxSize) {
        throw new BadRequestException('File size exceeds 5MB limit');
      }

      // Generate unique filename
      const fileExtension = path.extname(originalname) || '.jpg';
      const fileName = `${userId}-${uuidv4()}${fileExtension}`;

      // Try to upload to Supabase Storage first
      const supabase = this.supabaseService.getClient();
      
      try {
        // Upload to Supabase Storage bucket 'profiles' (or create a 'headers' bucket)
        // Using 'profiles' bucket for now, but you can create a separate 'headers' bucket if needed
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('profiles')
          .upload(`headers/${fileName}`, fileBuffer, {
            contentType: mimetype,
            upsert: false,
          });

        if (!uploadError && uploadData) {
          // Get public URL
          const { data: urlData } = supabase.storage
            .from('profiles')
            .getPublicUrl(`headers/${fileName}`);

          if (urlData?.publicUrl) {
            this.logger.log(`Header picture uploaded to Supabase: ${urlData.publicUrl}`);
            return urlData.publicUrl;
          }
        }

        // If Supabase upload fails, fall back to local storage
        this.logger.warn('Supabase storage upload failed, using local storage:', uploadError?.message);
      } catch (supabaseError) {
        this.logger.warn('Supabase storage not available, using local storage:', supabaseError);
      }

      // Fallback: Save to local filesystem
      const localFilePath = path.join(this.headerUploadDir, fileName);
      fs.writeFileSync(localFilePath, fileBuffer);

      // Return local URL (you may want to configure a base URL in your .env)
      const baseUrl = this.configService.get<string>('BASE_URL') || 'http://localhost:3000';
      const publicUrl = `headers/${fileName}`;

      this.logger.log(`Header picture saved locally: ${publicUrl}`);
      return publicUrl;
    } catch (error) {
      this.logger.error('Error uploading header picture:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Failed to upload header picture');
    }
  }

  /**
   * Delete profile picture
   */
  async deleteProfilePicture(fileUrl: string): Promise<void> {
    try {
      // If it's a Supabase Storage URL, try to delete from storage
      if (fileUrl.includes('supabase.co/storage')) {
        const supabase = this.supabaseService.getClient();
        const fileName = fileUrl.split('/').pop()?.split('?')[0];
        
        if (fileName) {
          const { error } = await supabase.storage
            .from('profiles')
            .remove([fileName]);

          if (error) {
            this.logger.warn('Failed to delete from Supabase storage:', error);
          } else {
            this.logger.log(`Deleted profile picture from Supabase: ${fileName}`);
            return;
          }
        }
      }

      // If it's a local file, delete from filesystem
      if (fileUrl.includes('/uploads/profiles/')) {
        const fileName = fileUrl.split('/').pop()?.split('?')[0];
        if (fileName) {
          const filePath = path.join(this.uploadDir, fileName);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            this.logger.log(`Deleted local profile picture: ${fileName}`);
          }
        }
      }
    } catch (error) {
      this.logger.error('Error deleting profile picture:', error);
      // Don't throw error, just log it
    }
  }
}

