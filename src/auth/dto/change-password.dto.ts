import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class ChangePasswordDto {
  // Case 1: Email
  @ValidateIf((o) => !(o.username?.trim()) && (!o.mobile?.trim() && !o.country_code?.trim()))
  @IsEmail({}, { message: 'Invalid email format. Please try again.' })
  @IsNotEmpty({ message: 'Email cannot be empty' })
  email?: string;

  // Case 2: Username
  @ValidateIf((o) => !(o.email?.trim()) && (!o.mobile?.trim() && !o.country_code?.trim()))
  @IsString()
  @IsNotEmpty({ message: 'Username cannot be empty' })
  username?: string;

  // Case 3: Mobile + Country Code
  @ValidateIf((o) => (o.country_code?.trim()) && (!(o.email?.trim()) && !(o.username?.trim())))
  @IsString()
  @IsNotEmpty({ message: 'Mobile cannot be empty when using mobile login' })
  mobile?: string;

  @ValidateIf((o) => (o.mobile?.trim()) && (!(o.email?.trim()) && !(o.username?.trim())))
  @IsString()
  @IsNotEmpty({ message: 'Country code cannot be empty when using mobile login' })
  country_code?: string;

  @IsString()
  @IsNotEmpty()
  @Length(6, 6, { message: 'Validation code is incorrect or has expired.' })
  otp_code: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/,
    {
      message:
        'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
    },
  )
  new_password: string;

  @IsString()
  @IsNotEmpty()
  confirm_password: string;
}

