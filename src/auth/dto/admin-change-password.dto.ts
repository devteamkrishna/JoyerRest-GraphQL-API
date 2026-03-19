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
  
  export class AdminChangePasswordDto {

    @ValidateIf((o) => !(o.email?.trim()))
    @IsEmail({}, { message: 'Invalid email format. Please try again.' })
    @IsNotEmpty({ message: 'Email cannot be empty' })
    email?: string;
  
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
  
  