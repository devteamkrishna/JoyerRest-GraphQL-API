import { IsUUID } from 'class-validator';

export class PoliticalItemDto {
  @IsUUID()
  id: string;

}
