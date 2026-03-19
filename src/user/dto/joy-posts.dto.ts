import { IsNotEmpty, IsString, IsIn } from 'class-validator';

export class JoyPostsDto {
  @IsString()
  id: string;

  @IsString()
  user_id: string;


  @IsString()
  post_type: string;

  @IsString()
  description: string;
  
  @IsString()
  image: string;

  @IsString()
  status_type: string;

  @IsString()
  created_at: string;

  @IsString()
  updated_at: string;

}

