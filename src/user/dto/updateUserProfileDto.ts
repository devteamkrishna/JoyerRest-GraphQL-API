import { Transform, Type } from 'class-transformer';

import {
    IsOptional,
    IsUUID,
    IsString,
    IsDateString,
    IsArray,
    ArrayMaxSize,
    ValidateIf,
    Matches,
    IsNotEmpty,
    ValidateNested,
  } from 'class-validator';
import { MaxCombinedArraySize } from 'src/common/validators/maxCombinedArraySize.decorator';

import { LanguageItemDto } from './language-item.dto';
 

export class UpdateUserProfileDto {
    // ------------------------------
    // Base profile fields
    // ------------------------------
    @IsOptional()
    @ValidateIf((o) => o.mobile !== '' && o.mobile !== null && o.mobile !== undefined)
    @Matches(/^[0-9]+$/, {
      message: 'Mobile number must contain only digits',
    })
    mobile?: string;

    
    @IsOptional()
    @ValidateIf((o) => o.country_code !== '')
    @IsNotEmpty({ message: 'Country code is required when mobile is provided' })
    country_code?: string;
 
    @IsOptional()
    @IsString()
    profile_picture?: string;
  
    @IsOptional()
    @IsString()
    background_picture?: string;


    // @IsOptional()
    // //@ValidateIf((o) => o.birth_date !== '')  // skip validation if empty
    // @ValidateIf(o => o.birth_date !== '' && o.birth_date !== null)
    // @IsDateString()
    // birth_date?: string; // YYYY-MM-DD

    @Transform(({ value }) => value === '' ? null : value)
    @IsOptional()
    @IsDateString()
    birth_date?: string | null; // YYYY-MM-DD


    @IsOptional()
    @IsString()
    gender?: string;

    @IsOptional()
    @IsString()
    first_name?: string;

    @IsOptional()
    @IsString()
    last_name?: string;

    @IsOptional()
    @IsString()
    joyer_location?: string;

    @IsOptional()
    @IsString()
    website_url?: string;


    @IsOptional()
    @IsString()
    title_id?: string;

    @IsOptional()
    @IsString()
    sub_title_id?: string;

    @IsOptional()
    @IsString()
    joyer_status?: string;

    @IsOptional()
    @IsString()
    bio?: string;

    // ------------------------------
    // Dropdown relations (single IDs)
    // ------------------------------
    // @IsOptional()
    // @ValidateIf((o) => o.nationality_id !== '')
    // @IsUUID()
    // nationality_id?: string;
    
    @IsOptional()
    @ValidateIf((o) => o.ethnicity_id !== '')
    @IsUUID()
    ethnicity_id?: string;
    
    @IsOptional()
    @ValidateIf((o) => o.faith_id !== '')
    @IsUUID()
    faith_id?: string;
    
    @IsOptional()
    @ValidateIf((o) => o.education_id !== '')
    @IsUUID()
    education_id?: string;
    
    @IsOptional()
    @ValidateIf((o) => o.relationship_id !== '')
    @IsUUID()
    relationship_id?: string;
    
    // @IsOptional()
    // @ValidateIf((o) => o.political_ideology_id !== '')
    // @IsUUID()
    // political_ideology_id?: string;
    
    @IsOptional()
    @ValidateIf((o) => o.joyer_location_id !== '')
    @IsUUID()
    joyer_location_id?: string;
    

    // ------------------------------
    // Languages (max 5)
    // ------------------------------
    // @IsOptional()
    // @IsArray()
    // @IsUUID(undefined, { each: true })
    // language_id?: string[];

    // @IsOptional()
    // @IsArray()
    // @IsUUID(undefined, { each: true })
    // sub_language_id?: string[];



    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => LanguageItemDto)
    language_id?: LanguageItemDto[];

    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => LanguageItemDto)
    sub_language_id?: LanguageItemDto[];


    @MaxCombinedArraySize(99, {
      message: 'Total languages cannot exceed 99',
    })
    _dummy?: any;
    


 

    

    // ------------------------------
    // Interests (max 5)
    // ------------------------------
    @IsOptional()
    @IsArray()
    @IsUUID(undefined, { each: true })
    interest_ids?: string[];


    @IsOptional()
    @IsArray()
    @IsUUID(undefined, { each: true })
    political_ideology_id?: string[];

    @IsOptional()
    @IsArray()
    @IsUUID(undefined, { each: true })
    sub_political_ideology_id?: string[];

    @IsOptional()
    @IsArray()
    @IsUUID(undefined, { each: true })
    nationality_id?: string[];
     

    @IsOptional()
    @IsArray()
    @IsUUID(undefined, { each: true })
    user_bio_id?: string[];
}
