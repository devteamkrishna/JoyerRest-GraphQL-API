import {
  IsUUID,
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';

export class CompleteRegisterDto {
  @IsUUID()
  @IsNotEmpty()
  id: string;

  @IsString()
  @IsOptional()
  profile_picture?: string;

  @IsString()
  @IsOptional()
  background_picture?: string;

  @IsString()
  @IsNotEmpty({
    message: 'Name is required',
  })
  @MinLength(2, {
    message:
      'Display name must be 2-45 characters and may include letters, numbers, hyphens, apostrophes, and accents. No emojis or special characters.',
  })
  @MaxLength(45, {
    message:
      'Display name must be 2-45 characters and may include letters, numbers, hyphens, apostrophes, and accents. No emojis or special characters.',
  })
  @Matches(/^[\p{L}\p{N}\s'-]{2,45}$/u, {
    message:
      'Display name must be 2-45 characters and may include letters, numbers, hyphens, apostrophes, and accents. No emojis or special characters.',
  })
  name: string;

  @IsString()
  @IsNotEmpty({
    message: 'Location is required',
  })
  joyer_location: string;

  @IsString()
  @IsOptional()
  @IsEnum(['Classic', 'Celebrity', 'Proficient', 'Leader', 'Provider'], {
    message: 'joyer_status must be one of: Classic, Celebrity, Proficient, Leader, Provider',
  })
  joyer_status?: string;

  @IsString()
  @IsOptional()
  title?: string; // Simple ID from titles table

  @IsString()
  @IsOptional()
  sub_title?: string; // Simple ID from titles table  
}

