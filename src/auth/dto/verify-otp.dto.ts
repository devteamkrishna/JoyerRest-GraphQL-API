import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  ValidateIf,
} from 'class-validator';

export class VerifyOtpDto {
  @IsOptional()
  @IsString()
  @IsEnum(['password_reset', 'registration'], {
    message: 'Purpose must be either "password_reset" or "registration"',
  })
  purpose?: string;

  @IsOptional()
  @IsEmail()
  @ValidateIf((o) => !o.username && !o.mobile)
  @IsNotEmpty({ message: 'Either email, username, or mobile is required' })
  email?: string;

  @IsOptional()
  @IsString()
  @ValidateIf((o) => !o.email && !o.mobile)
  @IsNotEmpty({ message: 'Either email, username, or mobile is required' })
  username?: string;

  // @IsOptional()
  // @IsString()
  // @ValidateIf((o) => !o.email)
  // @IsNotEmpty({ message: 'Either email or mobile is required' })
  // @Matches(/^[0-9]+$/, {
  //   message: 'Mobile number must contain only digits',
  // })
  // mobile?: string;
  

  // @IsOptional()
  // @IsString()
  // @ValidateIf((o) => o.mobile)
  // @IsNotEmpty({ message: 'Country code is required when mobile is provided' })
  // country_code?: string;

  @IsOptional()
@IsString()
@ValidateIf((o) => o.mobile && o.mobile.trim() !== '')
@Matches(/^[0-9]+$/, {
  message: 'Mobile number must contain only digits',
})
mobile?: string;

@IsOptional()
@IsString()
@ValidateIf((o) => o.mobile && o.mobile.trim() !== '')
@IsNotEmpty({ message: 'Country code is required when mobile is provided' })
country_code?: string;


  @IsString()
  @IsNotEmpty()
  @Length(6, 6, { message: 'Validation code is incorrect or has expired.' })
  otp_code: string;
}

