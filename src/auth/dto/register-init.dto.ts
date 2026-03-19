import {
  IsEmail,
  IsString,
  IsNotEmpty,
  IsOptional,
  MinLength,
  MaxLength,
  Matches,
  ValidateIf,
} from 'class-validator';

export class RegisterInitDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3, {
    message: 'Username must be 3-15 characters using only letters (A-Z), numbers (0-9), or underscores (_). Spaces and special characters are not allowed.',
  })
  @MaxLength(15, {
    message: 'Username must be 3-15 characters using only letters (A-Z), numbers (0-9), or underscores (_). Spaces and special characters are not allowed.',
  })
  @Matches(/^[a-zA-Z0-9_]+$/, {
    message: 'Username must be 3-15 characters using only letters (A-Z), numbers (0-9), or underscores (_). Spaces and special characters are not allowed.',
  })
  username: string;

  @IsOptional()
  @IsEmail({}, { message: 'Invalid email address. Please try again.' })
  @ValidateIf((o) => !o.mobile)
  @IsNotEmpty({ message: 'Either email or mobile is required' })
  email?: string;

  @IsOptional()
  @IsString()
  @ValidateIf((o) => !o.email)
  @IsNotEmpty({ message: 'Either email or mobile is required' })
  @Matches(/^[0-9]+$/, {
    message: 'Mobile number must contain only digits',
  })
  mobile?: string;
  

  @IsOptional()
  @IsString()
  @ValidateIf((o) => o.mobile)
  @IsNotEmpty({ message: 'Country code is required when mobile is provided' })
  country_code?: string;
}

