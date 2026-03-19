import { IsNotEmpty, IsString, IsIn } from 'class-validator';

export class FavoriteDto {
  @IsString()
  @IsNotEmpty({ message: 'Favorite user ID is required' })
  favorite_user_id: string;

  @IsIn([1, 2], { message: 'Status type must be 1 (yes) or 2 (no)' })
  @IsNotEmpty({ message: 'Status type is required' })
  status_type: number; // 1 = yes/favorite, 2 = no/unfavorite
}

