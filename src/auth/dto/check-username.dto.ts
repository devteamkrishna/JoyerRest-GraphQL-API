import { IsString, IsNotEmpty, MinLength, MaxLength, Matches } from 'class-validator';

export class CheckUsernameDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(50)
  @Matches(/^[a-zA-Z0-9_]+$/, {
    message: 'Username must be 3-15 characters using only letters (A-Z), numbers (0-9), or underscores (_). Spaces and special characters are not allowed.',
  })
  username: string;
}

