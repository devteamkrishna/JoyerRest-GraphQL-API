import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateIf,
} from 'class-validator';

export class ForgotPasswordDto {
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
}
