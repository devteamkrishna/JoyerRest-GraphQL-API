import {
  IsEmail,
  IsString,
  IsNotEmpty,
  IsOptional,
  MinLength,
  MaxLength,
  Matches,
  Length,
  ValidateIf,
} from 'class-validator';

export class CompleteRegistrationDto {
  @IsOptional()
  @IsEmail({}, { message: 'Invalid email address. Please try again.' })
  @ValidateIf((o) => !o.mobile)
  @IsNotEmpty({ message: 'Either email or mobile is required' })
  email?: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(50)
  username: string;

  @IsString()
  @IsNotEmpty()
  @Length(6, 6, { message: 'Validation code is incorrect or has expired.' })
  otp_code: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8, {
    message:
      'Password must be 8-16 characters. Adding an uppercase letter, a number, and a special character is recommended for stronger security.',
  })
  @MaxLength(16, {
    message:
      'Password must be 8-16 characters. Adding an uppercase letter, a number, and a special character is recommended for stronger security.',
  })
  @Matches(
    /^(?=[A-Za-z])(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[!@#$%^&*])[A-Za-z0-9!@#$%^&*]{8,16}$/,
    {
      message:
        'Password must be 8-16 characters. Adding an uppercase letter, a number, and a special character is recommended for stronger security.',
    },
  )
  password: string;

  @IsString()
  @IsNotEmpty()
  confirmPassword: string;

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

