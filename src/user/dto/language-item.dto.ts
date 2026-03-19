import { IsUUID, IsString, IsOptional } from 'class-validator';

export class LanguageItemDto {
  @IsUUID()
  id: string;

  @IsString()
  label: string; // matches your request payload

  @IsOptional()
  @IsUUID()
  main_language_id?: string;
}
