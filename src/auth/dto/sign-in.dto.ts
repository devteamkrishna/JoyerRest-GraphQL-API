import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  ValidateIf,
} from 'class-validator';

export class SignInDto {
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

  @IsOptional()
@IsString()
@ValidateIf((o) => o.mobile !== undefined && o.mobile !== '')
@Matches(/^[0-9]+$/, {
  message: 'Mobile number must contain only digits',
})
mobile?: string;

  


  // @IsOptional()
  // @IsString()
  // @ValidateIf((o) => o.mobile)
  // @IsNotEmpty({ message: 'Country code is required when mobile is provided' })
  // country_code?: string;

  @IsOptional()
@IsString()
@ValidateIf((o) => o.mobile !== undefined && o.mobile !== '')
@IsNotEmpty({ message: 'Country code is required when mobile is provided' })
country_code?: string;


  @IsString()
  @IsNotEmpty()
  password: string;
}

