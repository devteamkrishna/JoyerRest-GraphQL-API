import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { SupabaseService } from '../auth/supabase.service';


// import { CompleteRegisterDto } from './dto/complete-register.dto';
import { EmailService } from './email.service';

import { DateTime } from "luxon";
import * as QRCode from 'qrcode';
import { QrService } from './qr.service';

import * as fs from 'fs';
import * as path from 'path';
import axios from 'axios';
import { UpdateUserProfileDto } from './dto/updateUserProfileDto';


@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    private supabaseService: SupabaseService,
    private emailService: EmailService,
    private readonly qrService: QrService,
  ) { }

  async validateUser(token: string) {
    try {
      const supabase = this.supabaseService.getClient();
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser(token);

      if (error || !user) {
        throw new UnauthorizedException('Invalid token');
      }

      return user;
    } catch (error) {
      throw new UnauthorizedException('Authentication failed');
    }
  }


  async getPoliticalIdeologyListt() {
    try {
      const supabase = this.supabaseService.getClient();

    
      const { data:datta, error:typesError } = await supabase
        .from('dropdown_political_ideology')
        .select(`
          id,
          name,
          description,
          description,
          dropdown_sub_political_ideology (
            id,name,description,description
          )
        `)
        .order('display_order', { ascending: true });   

      if (typesError) {
        this.logger.error('Error fetching joyer political ideology:', typesError);
        throw new BadRequestException('Error fetching joyer political ideology');
      }

      if (!datta || datta.length === 0) {
        return {
          statusCode: 200,
          data: [],
          message: 'No joyer political ideology found',
        };
      }
      
      return {
        statusCode: 200,
        data: datta,
        message: 'Joyer political ideology fetched successfully',
      };
    } catch (error) {
      this.logger.error('Get political ideology error:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Error fetching political ideology');
    }
  }

  async getUserProfile(userId: string) {
    try {
      const supabase = this.supabaseService.getClient();
      const adminClient = this.supabaseService.getAdminClient();
      if (!adminClient) {
        throw new BadRequestException('Admin client not configured');
      }

      let profileUser = {};
      const { data: currentUser, error: currentUserError } = await supabase
      .from('user_profiles')
      .select(`
        *,
        ethnicity:dropdown_ethnicity_list!fk_user_ethnicity ( id, name, description ),

        faith:dropdown_faith_religions_list!fk_user_faith ( id, name, description ),
        education:dropdown_education!fk_user_education ( id, name, description ),
        relationship:dropdown_relationship_status!fk_user_relationship ( id, name, description ),
        joyer_location_id:dropdown_countries!fk_user_joyer_location ( id, name, description ),

        nationality:user_nationality (
          dropdown_countries ( id, name, description )
        ),
        interests:user_interests (
          dropdown_interests ( id, name, description )
        ),
        user_bios!user_bios_user_id_fkey (
          user_bio_id
        ),
        languages:user_languages (
          label,
          language:dropdown_langauge_list!fk_language ( id, name, description ),
          sublanguage:dropdown_sub_langauge_list!fk_sub_language ( id, name, description )
        ),
        ideology:user_political_ideologyy (
          political_ideology:dropdown_political_ideology!fk_political_ideology ( id, name, description ),
          subpolitical_ideology:dropdown_sub_political_ideology!fk_sub_political_ideology ( id, name, description )
        )
       
      `)
      .eq('id', userId)
      .maybeSingle();

           
    
 
      if (currentUserError) throw currentUserError;

   

      // if (currentUser?.languages) {
      //   currentUser.languages = currentUser.languages.map(lang => {
      //     const { label, language, sublanguage } = lang;
      
      //     return {
      //       language: language
      //         ? { ...language, label }
      //         : null,
      //       sublanguage: sublanguage
      //         ? { ...sublanguage, label }
      //         : null,
      //     };
      //   });
      // }


      






      if (currentUser?.languages) {
        const languageMap = new Map<string, any>();
      
        currentUser.languages.forEach(item => {
          const { label, language, sublanguage } = item;
      
          if (!language) return;
      
          // Create main language entry if not exists
          if (!languageMap.has(language.id)) {
            languageMap.set(language.id, {
              language: {
                ...language,
                label: label || '',
              },
              sublanguages: [],
            });
          }
      
          // Add sublanguage under the correct language
          if (sublanguage) {
            languageMap.get(language.id).sublanguages.push({
              sublanguage: {
                ...sublanguage,
                label: label || '',
              },
            });
          }
        });
      
        // Convert map → array
        currentUser.languages2 = Array.from(languageMap.values());
      
       
      }


      
      
      


      // if (currentUser?.languages) {
      //   const languageMap = new Map();
      
      //   currentUser.languages.forEach(lang => {
      //     const { label, language, sublanguage } = lang;
      
      //     if (!language) return;
      
      //     // Create language entry if not exists
      //     if (!languageMap.has(language.id)) {
      //       languageMap.set(language.id, {
      //         language: { ...language, label },
      //         sublanguage: [],
      //       });
      //     }
      
      //     // Add sublanguage if exists and not duplicate
      //     if (sublanguage) {
      //       const existing = languageMap.get(language.id).sublanguage;
      
      //       const alreadyAdded = existing.some(
      //         (sl) => sl.id === sublanguage.id
      //       );
      
      //       if (!alreadyAdded) {
      //         existing.push({ ...sublanguage, label });
      //       }
      //     }
      //   });
      
      //   currentUser.languages = Array.from(languageMap.values()).map(item => ({
      //     language: item.language,
      //     sublanguage: item.sublanguage.length ? item.sublanguage : null,
      //   }));
      // }

      // return {
      //   data: currentUser,
      //   message: "User Profile fetch successfully."
      // };
      
      

      if (currentUser?.languages) {   
        const sublanguages: any[] = [];
        currentUser.languages.forEach(item => {
          const { label, sublanguage } = item;
      
          if (sublanguage) {
            sublanguages.push({
              sublanguage: {
                ...sublanguage,
                label,
              },
            });
          }
        });
        currentUser.sublanguages = sublanguages;
      }

   
      

      const titleId = currentUser?.title_id;
      const subTitleId = currentUser?.sub_title_id;
      currentUser.title_name = null;
      currentUser.sub_title_name = null;
      currentUser.title_data = null;
      currentUser.sub_title_data = null;

      

      if(titleId) {
        const { data: selection2, error: selection2Error } = await supabase
          .from('joyer_types')
          .select('id, name, description')
          .eq('id', titleId)
          .maybeSingle();

        if (selection2) {
          currentUser.title_name = selection2.name;
          currentUser.title_data = selection2;
        }
      }

      if(subTitleId) {
        const { data: selection3, error: selection3Error } = await supabase
          .from('joyer_type_selections')
          .select('id, name, description')
          .eq('id', subTitleId)
          .maybeSingle();

        if (selection3) {
          currentUser.sub_title_name = selection3.name;
          currentUser.sub_title_data = selection3;
        }
      }


 
      const { formattedDate, formattedDiff } = await this.formatProfileDate(currentUser.created_at);
      currentUser.joy_since = formattedDate;
      currentUser.joy_since_duration = formattedDiff;

      //   const like_count = await this.likecount(currentUser.id);

      //   currentUser.like_count = like_count;


      //   const { data: posts } = await supabase
      //   .from('joy_posts')
      //   .select('id')
      //   .eq('user_id', userId);

      // return {
      //    post_ids: posts ? posts.map(p => p.id) : [],
      // };


       //if (!currentUser.qr_code) {
        console.log('QR NOT FOUND — Generating new QR for user:', userId);
        let avatarBuffer;
        const root = process.cwd();
        const uploadsPath = path.join(root, 'uploads');
        const qrDir = path.join(root, 'uploads', 'qrcodes');

        //const mediaUrl = process.env.MEDIA_URL;
        if (!fs.existsSync(qrDir)) fs.mkdirSync(qrDir, { recursive: true });
    

        //if (!currentUser?.profile_picture) {
          const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
          const defaultImage = `${baseUrl.replace(/\/$/, '')}//images/default_icon2.png`;        
          const localUserImagePath = path.join(
            uploadsPath,
            this.convertUrlToLocalPath(defaultImage),
          );
 
          if (!fs.existsSync(localUserImagePath)) {
            throw new BadRequestException(
              `Profile image not found at: ${localUserImagePath}`,
            );
          }
          avatarBuffer = await fs.promises.readFile(localUserImagePath);    
        //}

        const snapQrPng = await this.qrService.generateDottedQrWithCenterImage(
          avatarBuffer,
          currentUser.id,
        );

        const snapFileName = `${currentUser.id}-snapqr.png`;
        const snapFilePath = path.join(qrDir, snapFileName);
        await fs.promises.writeFile(snapFilePath, snapQrPng);

        const qrFullUrl = `qrcodes/${snapFileName}`;
        currentUser.qr_code = qrFullUrl;

        await adminClient
          .from('user_profiles')
          .update({ qr_code: qrFullUrl })
          .eq('id', userId);
    

          profileUser = {
            "id": currentUser?.id,
            "username": currentUser?.username,
            "mobile": currentUser?.mobile ?? null,
            "country_code": currentUser?.country_code ?? null,
            "first_name": currentUser?.first_name ?? null,
            "last_name": currentUser?.last_name ?? null,
            "gender": currentUser?.gender ?? null,
            "background_picture": currentUser?.background_picture ?? null,
            "profile_picture": currentUser?.profile_picture ?? null,
            "bio": currentUser?.bio ?? null,
            "website_url": currentUser?.website_url ?? null,
            
            "birth_date": currentUser?.birth_date ?? null,
            "joyer_location": currentUser?.joyer_location ?? null,
            "joyer_status": currentUser?.joyer_status ?? null,
            
            "joy_since": currentUser?.joy_since ?? null,
            "joy_since_duration": currentUser?.joy_since_duration ?? null,
            "qr_code": currentUser?.qr_code ?? null,
            "likes_count": "11100",
            "following_count": "599",
            "followers_count": "155000000",
            "account_status": "1",
     
            "title": currentUser?.title_data ?? null,
            "sub_title": currentUser?.sub_title_data ?? null,
    
            "location": currentUser?.joyer_location_id ?? null,
    
            "nationality": currentUser?.nationality ?? [],
            "ethnicity": currentUser?.ethnicity ?? null,
            "faith": currentUser?.faith ?? null,
            "education": currentUser?.education ?? null,
            "relationship": currentUser?.relationship ?? null,
     
            "interests": currentUser?.interests ?? [],

            "languages": currentUser?.languages2 ?? [],
            "sublanguages": currentUser?.sublanguages ?? [],

            "user_bios": currentUser?.user_bios ?? [],
            "political_ideology": currentUser?.ideology ?? [],
          };
      

      
    

      return {
            data: profileUser,
            message: "User Profile fetch successfully."
      };

    } catch (error) {
      this.logger.error('getUserProfile error:', error);
      if (
        error instanceof BadRequestException ||
        error instanceof UnauthorizedException
      ) {
        throw error;
      }
      throw new BadRequestException('Failed to get user profile');
    }
  }

  
  // async getUserList(userId: string, page: number, limit: number, search?: string) {
  //   try {
  //     if (!userId) {
  //       throw new BadRequestException('User ID is required');
  //     }

  //     const supabase = this.supabaseService.getClient();

  //     const from = (page - 1) * limit;
  //     const to = from + limit - 1;

  //     const { data, count, error } = await supabase
  //     .from('user_profiles')
  //     .select('*', { count: 'exact' })
  //     .neq('id', userId)
  //     .range(from, to)
  //     .order('created_at', { ascending: false });

  //     if (error) {
  //       throw new BadRequestException(error.message);
  //     }

  //     return {
  //       data,
  //       pagination: {
  //         totalRecords: count,
  //         currentPage: page,
  //         totalPages: Math.ceil(count / limit),
  //         limit,
  //       },
  //     };
     
  //   } catch (error) {
  //     throw new UnauthorizedException('Authentication failed');
  //   }
  // }


  async getUserList(
    userId: string,
    page: number,
    limit: number,
    search?: string,
  ) {
    const supabase = this.supabaseService.getClient();
  
    const from = (page - 1) * limit;
    const to = from + limit - 1;
  
    let query = supabase
      .from('user_profiles')
      .select(
        `
          id,
          username,
          first_name,
          last_name,
          profile_picture
        `,
        { count: 'exact' },
      )
      .neq('id', userId);
  
    if (search && search.trim()) {
      const searchText = search.trim();
      const parts = searchText.split(' ').filter(Boolean);
  
      // 🔹 Case 1: Single word → first_name starts with
      if (parts.length === 1) {
        query = query.ilike('first_name', `${parts[0]}%`);
      }
  
      // 🔹 Case 2: First + Last name
      if (parts.length >= 2) {
        query = query
          .ilike('first_name', `${parts[0]}%`)
          .ilike('last_name', `${parts[1]}%`);
      }
    }
  
    const { data, count, error } = await query
      .range(from, to)
      .order('created_at', { ascending: false });
  
    if (error) {
      throw new BadRequestException(error.message);
    }
  
    return {
      data,
      pagination: {
        totalRecords: count,
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        limit,
      },
    };
  }
  
  
  

  async uploadPicture(
    userId: string,
    profile_picture: string | null,
    background_picture: string | null,
    image_status: number, // 1 or 2
  ) {
  
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }
  
    if (![1, 2].includes(image_status)) {
      throw new BadRequestException('image_status must be 1 or 2');
    }
  
    const adminClient = this.supabaseService.getAdminClient();
    if (!adminClient) {
      throw new BadRequestException('Admin client not configured');
    }
  
    const updateData: Record<string, any> = {};
  
    // Update ONLY profile picture
    if (image_status === 1) {
      updateData.profile_picture = profile_picture ?? null;
    }
  
    // Update ONLY background picture
    if (image_status === 2) {
      updateData.background_picture = background_picture ?? null;
    }
  
    // Perform update
    const { data, error } = await adminClient
      .from('user_profiles')
      .update(updateData)
      .eq('id', userId)
      .select('*')
      .single();
  
    if (error) {
      throw new BadRequestException(`Failed to update: ${error.message}`);
    }
  
    return {
      statusCode: 200,
      message: 'Update success',
      user: data,
    };
  }




  async uploadPictureServer(
    userId: string,
    profile_picture: string | null,
    background_picture: string | null,
    image_status: number, // 1 or 2
  ) {
  
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }
  
    if (![1, 2].includes(image_status)) {
      throw new BadRequestException('image_status must be 1 or 2');
    }
  
    const adminClient = this.supabaseService.getAdminClient();
    if (!adminClient) {
      throw new BadRequestException('Admin client not configured');
    }
  
    const updateData: Record<string, any> = {};

    let profileUser = {};
  
    // Update ONLY profile picture
    if (image_status === 1) {
      updateData.profile_picture = profile_picture ?? null;

    

      profileUser = {
        profile_picture: profile_picture ?? null,
        background_picture: "",
       };
       
       return {
         statusCode: 200,
         message: 'Image updated successfully.',
         data: profileUser
       };


    }
  
    // Update ONLY background picture
    if (image_status === 2) {
      updateData.background_picture = background_picture ?? null;

      profileUser = {
       "background_picture": background_picture ?? null,
        "profile_picture": ""
      };
      
      return {
        statusCode: 200,
        message: 'Image updated successfully.',
        data: profileUser
      };

    }
  
    // Perform update
    // const { data, error } = await adminClient
    //   .from('user_profiles')
    //   .update(updateData)
    //   .eq('id', userId)
    //   .select('*')
    //   .single();
  
    // if (error) {
    //   throw new BadRequestException(`Failed to update: ${error.message}`);
    // }
  
    
  }
  
  

  async favorite(userId: string, favoriteUserId: string, statusType: number) {
    try {
      const supabase = this.supabaseService.getClient();
      const adminClient = this.supabaseService.getAdminClient();

      if (!adminClient) {
        throw new BadRequestException('Admin client not configured');
      }

      // Validate that favorite_user_id exists
      const { data: favoriteUser, error: userError } = await supabase
        .from('user_profiles')
        .select('id, username')
        .eq('id', favoriteUserId)
        .maybeSingle();

      if (userError) {
        this.logger.error('Error checking favorite user:', userError);
        throw new BadRequestException('Error validating favorite user');
      }

      if (!favoriteUser) {
        throw new BadRequestException('User not found');
      }

      // Prevent self-favorite
      if (userId === favoriteUserId) {
        throw new BadRequestException('Cannot favorite yourself');
      }

      // Check if favorite record already exists
      const { data: existingFavorite, error: checkError } = await adminClient
        .from('favorite')
        .select('id, status_type')
        .eq('user_id', userId)
        .eq('favorite_user_id', favoriteUserId)
        .maybeSingle();

      if (checkError) {
        this.logger.error('Error checking existing favorite:', checkError);
        throw new BadRequestException('Error checking favorite status');
      }

      let favoriteId: string;

      if (existingFavorite) {
        // Update existing favorite
        const { data: updatedFavorite, error: updateError } = await adminClient
          .from('favorite')
          .update({
            status_type: statusType,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existingFavorite.id)
          .select()
          .single();

        if (updateError) {
          this.logger.error('Error updating favorite:', updateError);
          throw new BadRequestException('Failed to update favorite');
        }

        favoriteId = updatedFavorite.id;
      } else {
        // Insert new favorite
        const { data: newFavorite, error: insertError } = await adminClient
          .from('favorite')
          .insert({
            user_id: userId,
            favorite_user_id: favoriteUserId,
            status_type: statusType,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (insertError) {
          this.logger.error('Error creating favorite:', insertError);
          throw new BadRequestException('Failed to create favorite');
        }

        favoriteId = newFavorite.id;
      }

      // Create notification in user_notifications when favoriting (status_type = 1)
      if (statusType === 1) {
        try {
          // Get username of the user who favorited
          const { data: currentUser, error: currentUserError } = await supabase
            .from('user_profiles')
            .select('username')
            .eq('id', userId)
            .maybeSingle();

          const currentUsername =
            currentUser?.username || 'Someone';
          const favoriteUsername =
            favoriteUser?.username || 'User';

          const description = `${currentUsername} favorited you`;

          // Insert notification
          const { error: notificationError } = await adminClient
            .from('user_notifications')
            .insert({
              user_id: favoriteUserId, // Notify the favorited user
              notified_user_id: userId, // The user who favorited
              description: description,
              status_seen: 0, // Unseen
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            });

          if (notificationError) {
            this.logger.error(
              'Error creating favorite notification:',
              notificationError,
            );
            // Don't fail the request if notification fails, just log it
          }
        } catch (notificationErr) {
          this.logger.error(
            'Error creating favorite notification:',
            notificationErr,
          );
          // Don't fail the request if notification fails
        }
      }

      return {
        statusCode: 200,
        message:
          statusType === 1
            ? 'User favorited successfully'
            : 'User unfavorited successfully',
        favorite_id: favoriteId,
        status_type: statusType,
      };
    } catch (error) {
      this.logger.error('Favorite error:', error);
      if (
        error instanceof BadRequestException ||
        error instanceof UnauthorizedException
      ) {
        throw error;
      }
      throw new BadRequestException('Failed to update favorite');
    }
  }

  async getUserProfile1(userId: string) {
    try {
      const supabase = this.supabaseService.getClient();
      const adminClient = this.supabaseService.getAdminClient();
      if (!adminClient) {
        throw new BadRequestException('Admin client not configured');
      }

      let profileUser = {};
      const { data: currentUser, error: currentUserError } = await supabase
      .from('user_profiles')
      .select(`
        *,
        ethnicity:dropdown_ethnicity_list!fk_user_ethnicity ( id, name, description ),

        faith:dropdown_faith_religions_list!fk_user_faith ( id, name, description ),
        education:dropdown_education!fk_user_education ( id, name, description ),
        relationship:dropdown_relationship_status!fk_user_relationship ( id, name, description ),
        joyer_location_id:dropdown_countries!fk_user_joyer_location ( id, name, description ),

        nationality:user_nationality (
          dropdown_countries ( id, name, description )
        ),

        political_ideology:user_political_ideology (
          dropdown_political_ideology ( id, name, description )
        ),

        interests:user_interests (
          dropdown_interests ( id, name, description )
        ),
        user_bios!user_bios_user_id_fkey (
          user_bio_id
        ),
        languages:user_languages (
          label,
          language:dropdown_langauge_list!fk_language ( id, name, description ),
          sublanguage:dropdown_sub_langauge_list!fk_sub_language ( id, name, description )
        )
       
      `)
      .eq('id', userId)
      .maybeSingle();
    
 
      if (currentUserError) throw currentUserError;

   

      if (currentUser?.languages) {
        currentUser.languages = currentUser.languages.map(lang => {
          const { label, language, sublanguage } = lang;
      
          return {
            language: language
              ? { ...language, label }
              : null,
            sublanguage: sublanguage
              ? { ...sublanguage, label }
              : null,
          };
        });
      }

   
      

      const titleId = currentUser?.title_id;
      const subTitleId = currentUser?.sub_title_id;
      currentUser.title_name = null;
      currentUser.sub_title_name = null;
      currentUser.title_data = null;
      currentUser.sub_title_data = null;

      

      if(titleId) {
        const { data: selection2, error: selection2Error } = await supabase
          .from('joyer_types')
          .select('id, name, description')
          .eq('id', titleId)
          .maybeSingle();

        if (selection2) {
          currentUser.title_name = selection2.name;
          currentUser.title_data = selection2;
        }
      }

      if(subTitleId) {
        const { data: selection3, error: selection3Error } = await supabase
          .from('joyer_type_selections')
          .select('id, name, description')
          .eq('id', subTitleId)
          .maybeSingle();

        if (selection3) {
          currentUser.sub_title_name = selection3.name;
          currentUser.sub_title_data = selection3;
        }
      }


 
      const { formattedDate, formattedDiff } = await this.formatProfileDate(currentUser.created_at);
      currentUser.joy_since = formattedDate;
      currentUser.joy_since_duration = formattedDiff;

      //   const like_count = await this.likecount(currentUser.id);

      //   currentUser.like_count = like_count;


      //   const { data: posts } = await supabase
      //   .from('joy_posts')
      //   .select('id')
      //   .eq('user_id', userId);

      // return {
      //    post_ids: posts ? posts.map(p => p.id) : [],
      // };

      


      if (!currentUser.qr_code) {
        console.log('QR NOT FOUND — Generating new QR for user:', userId);
        let avatarBuffer;
        const root = process.cwd();
        const uploadsPath = path.join(root, 'uploads');
        const qrDir = path.join(root, 'uploads', 'qrcodes');

        //const mediaUrl = process.env.MEDIA_URL;
        if (!fs.existsSync(qrDir)) fs.mkdirSync(qrDir, { recursive: true });


        

        if (!currentUser?.profile_picture) {
          const baseUrl = process.env.MEDIA_URL || 'http://localhost:3000';
          const defaultImage = `${baseUrl.replace(/\/$/, '')}//images/default_icon.png`;

          
          const { data } = await axios.get(defaultImage, {
            responseType: 'arraybuffer',
          });
          avatarBuffer = data;

       
          
        } else {

        
          const localUserImagePath = path.join(
            uploadsPath,
            this.convertUrlToLocalPath(currentUser.profile_picture),
          );
 
          if (!fs.existsSync(localUserImagePath)) {
            throw new BadRequestException(
              `Profile image not found at: ${localUserImagePath}`,
            );
          }
          avatarBuffer = await fs.promises.readFile(localUserImagePath);
        }

        

        const snapQrPng = await this.qrService.generateDottedQrWithCenterImage(
          avatarBuffer,
          currentUser.id,
        );

        const snapFileName = `${currentUser.id}-snapqr.png`;
        const snapFilePath = path.join(qrDir, snapFileName);
        await fs.promises.writeFile(snapFilePath, snapQrPng);

        const qrFullUrl = `qrcodes/${snapFileName}`;
        currentUser.qr_code = qrFullUrl;

        await adminClient
          .from('user_profiles')
          .update({ qr_code: qrFullUrl })
          .eq('id', userId);
      } else {
        console.log(
          'QR ALREADY EXISTS — Using existing QR:',
          currentUser.qr_code,
        );
      }


      
    

      profileUser = {
        "id": currentUser?.id,
        "username": currentUser?.username,
        "mobile": currentUser?.mobile ?? null,
        "country_code": currentUser?.country_code ?? null,
        "first_name": currentUser?.first_name ?? null,
        "last_name": currentUser?.last_name ?? null,
        "gender": currentUser?.gender ?? null,
        "background_picture": currentUser?.background_picture ?? null,
        "profile_picture": currentUser?.profile_picture ?? null,
        "bio": currentUser?.bio ?? null,
        "website_url": currentUser?.website_url ?? null,
        
        "birth_date": currentUser?.birth_date ?? null,
        "joyer_location": currentUser?.joyer_location ?? null,
        "joyer_status": currentUser?.joyer_status ?? null,
        
        "joy_since": currentUser?.joy_since ?? null,
        "joy_since_duration": currentUser?.joy_since_duration ?? null,
        "qr_code": currentUser?.qr_code ?? null,
        "likes_count": "11100",
        "following_count": "599",
        "followers_count": "155000000",
        "account_status": "1",
 
        "title": currentUser?.title_data ?? null,
        "sub_title": currentUser?.sub_title_data ?? null,

        location:currentUser?.joyer_location_id ?? null,

        "nationality": currentUser?.nationality ?? [],
        "ethnicity": currentUser?.ethnicity ?? null,
        "faith": currentUser?.faith ?? null,
        "education": currentUser?.education ?? null,
        "relationship": currentUser?.relationship ?? null,
        "political_ideology": currentUser?.political_ideology ?? [],

        "interests": currentUser?.interests ?? [],
        "languages": currentUser?.languages ?? [],
        "user_bios": currentUser?.user_bios ?? [],
      };
      

      
    

      return {
            data: profileUser,
            message: "User Profile fetch successfully."
      };

    } catch (error) {
      this.logger.error('getUserProfile error:', error);
      if (
        error instanceof BadRequestException ||
        error instanceof UnauthorizedException
      ) {
        throw error;
      }
      throw new BadRequestException('Failed to get user profile');
    }
  }

  async updateUserProfile(
    userId: string,
    updateUserProfileDto: UpdateUserProfileDto,
  ) {
    try {
      const supabase = this.supabaseService.getClient();
      const adminClient = this.supabaseService.getAdminClient();
  
      if (!adminClient) {
        throw new BadRequestException('Admin client not configured');
      }
            
      const {
        mobile,
        country_code,
        first_name,
        last_name,
        joyer_location,
        website_url,
        birth_date,
        gender,
        bio,
        title_id,
        sub_title_id,
        nationality_id,
        ethnicity_id,
        faith_id,
        education_id,
        relationship_id,
        political_ideology_id,
        joyer_location_id,
        joyer_status,
        interest_ids,
        language_id,
        sub_language_id,
      } = updateUserProfileDto;
  
      // 🟢 Update user_profiles table
      const { error: profileError } = await adminClient
        .from('user_profiles')
        .update({
          mobile,
          country_code,
          first_name,
          last_name,
          joyer_location,
          website_url,
          birth_date,
          gender,
          bio,
          title_id,
          sub_title_id,
          nationality_id,
          ethnicity_id,
          faith_id,
          education_id,
          relationship_id,
          political_ideology_id,
          joyer_location_id,
          joyer_status,
          // updated_at: new Date().toISOString(),
        })
        .eq('id', userId);
  
      if (profileError) {
        throw new BadRequestException(
          'Failed updating profile: ' + profileError.message,
        );
      }
  
      // 🟢 Update user_interests table
      if (Array.isArray(interest_ids) && interest_ids.length > 0) {
        await adminClient.from('user_interests').delete().eq('user_id', userId);
  
        const interestInsert = interest_ids.slice(0, 5).map((id) => ({
          user_id: userId,
          interest_id: id,
        }));
  
        const { error: interestsErr } = await adminClient
          .from('user_interests')
          .insert(interestInsert);
  
        if (interestsErr) {
          throw new BadRequestException(
            'Failed updating interests: ' + interestsErr.message,
          );
        }
      }
  

      if (
        (Array.isArray(language_id) && language_id.length > 0) ||
        (Array.isArray(sub_language_id) && sub_language_id.length > 0)
      ) {
        await adminClient.from('user_languages').delete().eq('user_id', userId);

        const mainLangInsert = (language_id ?? []).map((id) => ({
          user_id: userId,
          language_id: id,
          sub_language_id: null,
        }));

        const subLangInsert = (sub_language_id ?? []).map((id) => ({
          user_id: userId,
          language_id: null,
          sub_language_id: id,
        }));

        const languageInsert = [...mainLangInsert, ...subLangInsert].slice(0, 5);

        const { error: langErr } = await adminClient
          .from('user_languages')
          .insert(languageInsert);

        if (langErr) {
          throw new BadRequestException(
            'Failed updating languages: ' + langErr.message,
          );
        }
      }
  
      return {
        statusCode: 200,
        message: 'User profile updated successfully.',
      };
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }


  // async updateUserProfileGraph(
  //   userId: string,
  //   updateUserProfileDto: UpdateUserProfileDto,
  // ) {
  //   try {
  //     const supabase = this.supabaseService.getClient();
  //     const adminClient = this.supabaseService.getAdminClient();
  
  //     if (!adminClient) {
  //       throw new BadRequestException('Admin client not configured');
  //     }
            
  //     const profileUpdateData = Object.fromEntries(
  //       Object.entries({
  //         mobile,
  //         country_code,
  //         first_name,
  //         last_name,
  //         joyer_location,
  //         website_url,
  //         birth_date,
  //         gender,
  //         bio,
  //         title_id,
  //         sub_title_id,
  //         nationality_id,
  //         ethnicity_id,
  //         faith_id,
  //         education_id,
  //         relationship_id,
  //         political_ideology_id,
  //         joyer_location_id,
  //         joyer_status,
  //       }).filter(([_, value]) => value !== undefined)
  //     );
      
  //     if (Object.keys(profileUpdateData).length > 0) {
  //       const { error } = await adminClient
  //         .from('user_profiles')
  //         .update(profileUpdateData)
  //         .eq('id', userId);
      
  //       if (error) {
  //         throw new BadRequestException('Failed updating profile: ' + error.message);
  //       }
  //     }
      
  
  //     return {
  //       statusCode: 200,
  //       message: 'User profile updated successfully.',
  //     };
  //   } catch (error) {
  //     throw new InternalServerErrorException(error.message);
  //   }
  // }


  async updateUserProfileGraph(
    userId: string,
    dto: UpdateUserProfileDto,
  ) {
    const adminClient = this.supabaseService.getAdminClient();

    const supabase = this.supabaseService.getClient();
   
    if (!adminClient) {
      throw new BadRequestException('Admin client not configured');
    }
  
    try {
      const {
        interest_ids,
        language_id,
        political_ideology_id,
        sub_political_ideology_id,
        nationality_id,
        sub_language_id,
        user_bio_id,
        ...profileFields
      } = dto;
  
      /**
       * 1️⃣ PROFILE UPDATE (partial)
       */
      const profileUpdateData = Object.fromEntries(
        Object.entries(profileFields).filter(
          ([_, value]) => value !== undefined,
        ),
      );
  
      if (Object.keys(profileUpdateData).length > 0) {
        const { error } = await adminClient
          .from('user_profiles')
          .update(profileUpdateData)
          .eq('id', userId);
  
        if (error) {
          throw new BadRequestException(
            'Failed updating profile: ' + error.message,
          );
        }
      }


      /**
       * 2️⃣ BIO USER 
       */
      if (Array.isArray(user_bio_id)) {
        await adminClient
          .from('user_bios')
          .delete()
          .eq('user_id', userId);
  
        if (user_bio_id.length > 0) {
          const bioInsert = user_bio_id.slice(0, 5).map(id => ({
            user_id: userId,
            user_bio_id: id,
          }));
  
          const { error } = await adminClient
            .from('user_bios')
            .insert(bioInsert);
  
          if (error) {
            throw new BadRequestException(
              'Failed updating bio user ids: ' + error.message,
            );
          }
        }
      }

  
      /**
       * 2️⃣ INTERESTS UPDATE (max 5)
       */
      if (Array.isArray(interest_ids)) {
        await adminClient
          .from('user_interests')
          .delete()
          .eq('user_id', userId);
  
        if (interest_ids.length > 0) {
          const interestInsert = interest_ids.slice(0, 99).map(id => ({
            user_id: userId,
            interest_id: id,
          }));
  
          const { error } = await adminClient
            .from('user_interests')
            .insert(interestInsert);
  
          if (error) {
            throw new BadRequestException(
              'Failed updating interests: ' + error.message,
            );
          }
        }
      }


      // if (Array.isArray(political_ideology_id)) {
      //   await adminClient
      //     .from('user_political_ideology')
      //     .delete()
      //     .eq('user_id', userId);
  
      //   if (political_ideology_id.length > 0) {
      //     const politicalInsert = political_ideology_id.slice(0, 95).map(id => ({
      //       user_id: userId,
      //       political_ideology_id: id,
      //     }));
  
      //     const { error } = await adminClient
      //       .from('user_political_ideology')
      //       .insert(politicalInsert);
  
      //     if (error) {
      //       throw new BadRequestException(
      //         'Failed updating political_ideology: ' + error.message,
      //       );
      //     }
      //   }
      // }

      if (Array.isArray(interest_ids)) {
        await adminClient
          .from('user_interests')
          .delete()
          .eq('user_id', userId);
  
        if (interest_ids.length > 0) {
          const interestInsert = interest_ids.slice(0, 99).map(id => ({
            user_id: userId,
            interest_id: id,
          }));
  
          const { error } = await adminClient
            .from('user_interests')
            .insert(interestInsert);
  
          if (error) {
            throw new BadRequestException(
              'Failed updating interests: ' + error.message,
            );
          }
        }
      }

        if (Array.isArray(political_ideology_id) || Array.isArray(sub_political_ideology_id)) {
          await adminClient
            .from('user_political_ideologyy')
            .delete()
            .eq('user_id', userId);
    
          const mainPoliticals =
          political_ideology_id?.map(political => ({
              user_id: userId,
              political_ideology_id: political,      // store the id
              sub_political_ideology_id: null,
            })) ?? [];
    
          const subPoliticals =
          sub_political_ideology_id?.map(sub_political => ({
              user_id: userId,
              political_ideology_id: null,
              sub_political_ideology_id: sub_political,
            })) ?? [];
    
          const politicalInsert = [...mainPoliticals, ...subPoliticals].slice(0, 99);
    
          if (politicalInsert.length > 0) {
            const { error } = await adminClient
              .from('user_political_ideologyy')
              .insert(politicalInsert);
    
            if (error) {
              throw new BadRequestException(
                'Failed updating political_ideologyy: ' + error.message,
              );
            }
          }
        }




      if (Array.isArray(nationality_id)) {
        await adminClient
          .from('user_nationality')
          .delete()
          .eq('user_id', userId);
  
        if (nationality_id.length > 0) {
          const nationalityInsert = nationality_id.slice(0, 95).map(id => ({
            user_id: userId,
            nationality_id: id,
          }));
  
          const { error } = await adminClient
            .from('user_nationality')
            .insert(nationalityInsert);
  
          if (error) {
            throw new BadRequestException(
              'Failed updating nationality_id: ' + error.message,
            );
          }
        }
      }



      
  
      /**
       * 3️⃣ LANGUAGES + SUB LANGUAGES (max 5)
       */
      // if (
      //   Array.isArray(language_id) ||
      //   Array.isArray(sub_language_id)
      // ) {
      //   await adminClient
      //     .from('user_languages')
      //     .delete()
      //     .eq('user_id', userId);
  
      //   const mainLangs =
      //     language_id?.map(id => ({
      //       user_id: userId,
      //       language_id: id,
      //       sub_language_id: null,
      //     })) ?? [];
  
      //   const subLangs =
      //     sub_language_id?.map(id => ({
      //       user_id: userId,
      //       language_id: null,
      //       sub_language_id: id,
      //     })) ?? [];
  
      //   const languageInsert = [...mainLangs, ...subLangs].slice(0, 5);
  
      //   if (languageInsert.length > 0) {
      //     const { error } = await adminClient
      //       .from('user_languages')
      //       .insert(languageInsert);
  
      //     if (error) {
      //       throw new BadRequestException(
      //         'Failed updating languages: ' + error.message,
      //       );
      //     }
      //   }
      // }
 

      /**
   * 3️⃣ LANGUAGES + SUB LANGUAGES (max 5)
   */
    if (Array.isArray(language_id) || Array.isArray(sub_language_id)) {
      await adminClient
        .from('user_languages')
        .delete()
        .eq('user_id', userId);

      const mainLangs =
        language_id?.map(lang => ({
          user_id: userId,
          language_id: lang.id,      // store the id
          sub_language_id: null,
          label: lang.label,         // store the label
        })) ?? [];

      const subLangs =
        sub_language_id?.map(sub_lang => ({
          user_id: userId,
          language_id: sub_lang.main_language_id,
          sub_language_id: sub_lang.id,
          label: sub_lang.label,              // optional: set label null for sub languages if not needed
        })) ?? [];

      const languageInsert = [...mainLangs, ...subLangs].slice(0, 99);

      if (languageInsert.length > 0) {
        const { error } = await adminClient
          .from('user_languages')
          .insert(languageInsert);

        if (error) {
          throw new BadRequestException(
            'Failed updating languages: ' + error.message,
          );
        }
      }
    }

 


      let profileUser = {};
      const { data: currentUser, error: currentUserError } = await supabase
      .from('user_profiles')
      .select(`
        *,
        ethnicity:dropdown_ethnicity_list!fk_user_ethnicity ( id, name, description ),

        faith:dropdown_faith_religions_list!fk_user_faith ( id, name, description ),
        education:dropdown_education!fk_user_education ( id, name, description ),
        relationship:dropdown_relationship_status!fk_user_relationship ( id, name, description ),
        joyer_location_id:dropdown_countries!fk_user_joyer_location ( id, name, description ),

        nationality:user_nationality (
          dropdown_countries ( id, name, description )
        ),
        interests:user_interests (
          dropdown_interests ( id, name, description )
        ),
        user_bios!user_bios_user_id_fkey (
          user_bio_id
        ),
        languages:user_languages (
          label,
          language:dropdown_langauge_list!fk_language ( id, name, description ),
          sublanguage:dropdown_sub_langauge_list!fk_sub_language ( id, name, description )
        ),
        ideology:user_political_ideologyy (
          political_ideology:dropdown_political_ideology!fk_political_ideology ( id, name, description ),
          subpolitical_ideology:dropdown_sub_political_ideology!fk_sub_political_ideology ( id, name, description )
        )
       
      `)
      .eq('id', userId)
      .maybeSingle();
    
 
      if (currentUserError) throw currentUserError;

     

      // if (currentUser?.languages) {
      //   currentUser.languages = currentUser.languages.map(lang => {
      //     const { label, language, sublanguage } = lang;
      
      //     return {
      //       language: language
      //         ? { ...language, label }
      //         : null,
      //       sublanguage: sublanguage
      //         ? { ...sublanguage, label }
      //         : null,
      //     };
      //   });
      // }


      // if (currentUser?.languages) {
      //   const languages: any[] = [];
      //   const sublanguages: any[] = [];
      
      //   currentUser.languages.forEach(item => {
      //     const { label, language, sublanguage } = item;
      
      //     if (language) {
      //       languages.push({
      //         language: {
      //           ...language,
      //           label,
      //         },
      //       });
      //     }
      
      //     if (sublanguage) {
      //       sublanguages.push({
      //         sublanguage: {
      //           ...sublanguage,
      //           label,
      //         },
      //       });
      //     }
      //   });
      
      //   currentUser.languages = languages;
      //   currentUser.sublanguages = sublanguages;
      // }


      if (currentUser?.languages) {
        const languageMap = new Map<string, any>();
      
        currentUser.languages.forEach(item => {
          const { label, language, sublanguage } = item;
      
          if (!language) return;
      
          // Create main language entry if not exists
          if (!languageMap.has(language.id)) {
            languageMap.set(language.id, {
              language: {
                ...language,
                label: label || '',
              },
              sublanguages: [],
            });
          }
      
          // Add sublanguage under the correct language
          if (sublanguage) {
            languageMap.get(language.id).sublanguages.push({
              sublanguage: {
                ...sublanguage,
                label: label || '',
              },
            });
          }
        });
      
        // Convert map → array
        currentUser.languages2 = Array.from(languageMap.values());
      
        // Optional: remove empty sublanguages arrays
        // currentUser.languages.forEach(lang => {
        //   if (!lang.sublanguages.length) {
        //     delete lang.sublanguages;
        //   }
        // });
      }


      if (currentUser?.languages) {   
        const sublanguages: any[] = [];
        currentUser.languages.forEach(item => {
          const { label, sublanguage } = item;
      
          if (sublanguage) {
            sublanguages.push({
              sublanguage: {
                ...sublanguage,
                label,
              },
            });
          }
        });
        currentUser.sublanguages = sublanguages;
      }
      

      if (currentUser?.ideology) {
        currentUser.ideology = currentUser.ideology.map(lang => {
          const { political_ideology, subpolitical_ideology } = lang;
      
          return {
            political_ideology: political_ideology
              ? { ...political_ideology }
              : null,
              subpolitical_ideology: subpolitical_ideology
              ? { ...subpolitical_ideology }
              : null,
          };
        });
      }
      
      

      const titleId = currentUser?.title_id;
      const subTitleId = currentUser?.sub_title_id;
      currentUser.title_name = null;
      currentUser.sub_title_name = null;
      currentUser.title_data = null;
      currentUser.sub_title_data = null;

      

      if(titleId) {
        const { data: selection2, error: selection2Error } = await supabase
          .from('joyer_types')
          .select('id, name, description')
          .eq('id', titleId)
          .maybeSingle();

        if (selection2) {
          currentUser.title_name = selection2.name;
          currentUser.title_data = selection2;
        }
      }

      if(subTitleId) {
        const { data: selection3, error: selection3Error } = await supabase
          .from('joyer_type_selections')
          .select('id, name, description')
          .eq('id', subTitleId)
          .maybeSingle();

        if (selection3) {
          currentUser.sub_title_name = selection3.name;
          currentUser.sub_title_data = selection3;
        }
      }

      
 
      const { formattedDate, formattedDiff } = await this.formatProfileDate(currentUser.created_at);
      currentUser.joy_since = formattedDate;
      currentUser.joy_since_duration = formattedDiff;

      

      profileUser = {
        "id": currentUser?.id,
        "username": currentUser?.username,
        "mobile": currentUser?.mobile ?? null,
        "country_code": currentUser?.country_code ?? null,
        "first_name": currentUser?.first_name ?? null,
        "last_name": currentUser?.last_name ?? null,
        "gender": currentUser?.gender ?? null,
        "background_picture": currentUser?.background_picture ?? null,
        "profile_picture": currentUser?.profile_picture ?? null,
        "bio": currentUser?.bio ?? null,
        "website_url": currentUser?.website_url ?? null,
        
        "birth_date": currentUser?.birth_date ?? null,
        "joyer_location": currentUser?.joyer_location ?? null,
        "joyer_status": currentUser?.joyer_status ?? null,
        
        "joy_since": currentUser?.joy_since ?? null,
        "joy_since_duration": currentUser?.joy_since_duration ?? null,
        "qr_code": currentUser?.qr_code ?? null,
        "likes_count": "11100",
        "following_count": "599",
        "followers_count": "155000000",
        "account_status": "1",
 
        "title": currentUser?.title_data ?? null,
        "sub_title": currentUser?.sub_title_data ?? null,

        "location": currentUser?.joyer_location_id ?? null,

        "nationality": currentUser?.nationality ?? [],
        "ethnicity": currentUser?.ethnicity ?? null,
        "faith": currentUser?.faith ?? null,
        "education": currentUser?.education ?? null,
        "relationship": currentUser?.relationship ?? null,
 
        "interests": currentUser?.interests ?? [],
        "languages": currentUser?.languages2 ?? [],
        "sublanguages": currentUser?.sublanguages ?? [],
        "user_bios": currentUser?.user_bios ?? [],
        "political_ideology": currentUser?.ideology ?? [],
      };
       
  
      return {
        statusCode: 200,
        data: profileUser,
        message: 'User profile updated successfully',
      };
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }
  
  


  async likecount(userId: string) {
    try {

      const supabase = this.supabaseService.getClient();
      const adminClient = this.supabaseService.getAdminClient();

      if (!adminClient) {
        throw new BadRequestException('Admin client not configured');
      }
    
      const { data: posts, error: postsError } = await supabase
  .from('joy_posts')
  .select('id')
  .eq('user_id', userId);

if (postsError) throw postsError;

const postIds = posts.map(p => p.id);

return postIds; // [1, 5, 8]


       
       
 
      if (postIds.length === 0) {
        return { totalLikes: 0, likedPosts: [] };
      }
      
      const { data: likes, error: likesError } = await supabase
        .from('post_likes')
        .select('post_id')
        .in('post_id', postIds);
      
      if (likesError) throw likesError;
      
    
      return likes;
        

    } catch (error) {
      this.logger.error('getUserProfile error:', error);
      return 0;
    }
  }

  convertUrlToLocalPath(url: string): string {

    const baseUrl = process.env.BASE_URL;

    const normalizedBaseUrl = baseUrl.replace(/\/$/, '');

    if (!url.startsWith(normalizedBaseUrl)) return url;

    const relativePath = url.replace(normalizedBaseUrl, '');

    return relativePath;
  }

  async formatProfileDate(dateString: string) {
    const date = DateTime.fromISO(dateString, { zone: "utc" });

    // 1️⃣ Format date → 2 March 2025
    const formattedDate = date.toFormat("d LLLL yyyy");

    // 2️⃣ Calculate time difference
    const now = DateTime.utc();
    const diff = now.diff(date, ["years", "months", "days"]).toObject();

    const years = Math.floor(diff.years || 0);
    const months = Math.floor(diff.months || 0);
    const days = Math.floor(diff.days || 0);

    const formattedDiff =
      `${years} years, ${months} months, ${days} days`;

    return { formattedDate, formattedDiff };
  }


  async getCountriesList() {
    try {
      const supabase = this.supabaseService.getClient();

      const { data: datta, error: typesError } = await supabase
        .from('dropdown_countries')
        .select('id,name,description,display_order')
        .order('display_order', { ascending: true });

      if (typesError) {
        this.logger.error('Error fetching joyer countries:', typesError);
        throw new BadRequestException('Error fetching joyer countries');
      }

      if (!datta || datta.length === 0) {
        return {
          statusCode: 200,
          data: [],
          message: 'No joyer countries found',
        };
      }
      
      return {
        statusCode: 200,
        data: datta,
        message: 'Joyer countries fetched successfully',
      };
    } catch (error) {
      this.logger.error('Get countries error:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Error fetching countries');
    }
  }

  async getEducationList() {
    try {
      const supabase = this.supabaseService.getClient();

      const { data: datta, error: typesError } = await supabase
        .from('dropdown_education')
        .select('id,name,description,display_order')
        .order('display_order', { ascending: true });

      if (typesError) {
        this.logger.error('Error fetching joyer education:', typesError);
        throw new BadRequestException('Error fetching joyer education');
      }

      if (!datta || datta.length === 0) {
        return {
          statusCode: 200,
          data: [],
          message: 'No joyer education found',
        };
      }
      
      return {
        statusCode: 200,
        data: datta,
        message: 'Joyer education fetched successfully',
      };
    } catch (error) {
      this.logger.error('Get education error:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Error fetching education');
    }
  }


  async getEthnicityList() {
    try {
      const supabase = this.supabaseService.getClient();

      const { data: datta, error: typesError } = await supabase
        .from('dropdown_ethnicity_list')
        .select('id,name,description,display_order')
        .order('display_order', { ascending: true });

      if (typesError) {
        this.logger.error('Error fetching joyer ethnicity:', typesError);
        throw new BadRequestException('Error fetching joyer ethnicity');
      }

      if (!datta || datta.length === 0) {
        return {
          statusCode: 200,
          data: [],
          message: 'No joyer ethnicity found',
        };
      }
      
      return {
        statusCode: 200,
        data: datta,
        message: 'Joyer ethnicity fetched successfully',
      };
    } catch (error) {
      this.logger.error('Get ethnicity error:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Error fetching ethnicity');
    }
  }


  async getFaithReligionsList() {
    try {
      const supabase = this.supabaseService.getClient();

      const { data: datta, error: typesError } = await supabase
        .from('dropdown_faith_religions_list')
        .select('id,name,description,display_order')
        .order('display_order', { ascending: true });

      if (typesError) {
        this.logger.error('Error fetching joyer faith religions:', typesError);
        throw new BadRequestException('Error fetching joyer faith religions');
      }

      if (!datta || datta.length === 0) {
        return {
          statusCode: 200,
          data: [],
          message: 'No joyer faith religions found',
        };
      }
      
      return {
        statusCode: 200,
        data: datta,
        message: 'Joyer faith religions fetched successfully',
      };
    } catch (error) {
      this.logger.error('Get faith religions error:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Error fetching faith religions');
    }
  }
  
  

  async getInterestsList() {
    try {
      const supabase = this.supabaseService.getClient();

      const { data: datta, error: typesError } = await supabase
        .from('dropdown_interests')
        .select('id,name,description,display_order')
        .order('display_order', { ascending: true });

      if (typesError) {
        this.logger.error('Error fetching joyer faith interests:', typesError);
        throw new BadRequestException('Error fetching joyer faith interests');
      }

      if (!datta || datta.length === 0) {
        return {
          statusCode: 200,
          data: [],
          message: 'No joyer faith interests found',
        };
      }
      
      return {
        statusCode: 200,
        data: datta,
        message: 'Joyer faith interests fetched successfully',
      };
    } catch (error) {
      this.logger.error('Get faith interests error:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Error fetching faith interests');
    }
  }


  async getPoliticalIdeologyList() {
    try {
      const supabase = this.supabaseService.getClient();

      const { data: datta, error: typesError } = await supabase
        .from('dropdown_political_ideology')
        .select('id,name,description,display_order')
        .order('display_order', { ascending: true });

      if (typesError) {
        this.logger.error('Error fetching joyer political ideology:', typesError);
        throw new BadRequestException('Error fetching joyer political ideology');
      }

      if (!datta || datta.length === 0) {
        return {
          statusCode: 200,
          data: [],
          message: 'No joyer political ideology found',
        };
      }
      
      return {
        statusCode: 200,
        data: datta,
        message: 'Joyer political ideology fetched successfully',
      };
    } catch (error) {
      this.logger.error('Get political ideology error:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Error fetching political ideology');
    }
  }


  async getRelationshipStatusList() {
    try {
      const supabase = this.supabaseService.getClient();

      const { data: datta, error: typesError } = await supabase
        .from('dropdown_relationship_status')
        .select('id,name,description,display_order')
        .order('display_order', { ascending: true });

      if (typesError) {
        this.logger.error('Error fetching joyer relationship status:', typesError);
        throw new BadRequestException('Error fetching joyer relationship status');
      }

      if (!datta || datta.length === 0) {
        return {
          statusCode: 200,
          data: [],
          message: 'No joyer relationship status found',
        };
      }
      
      return {
        statusCode: 200,
        data: datta,
        message: 'Joyer relationship status fetched successfully',
      };
    } catch (error) {
      this.logger.error('Get relationship status error:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Error fetching relationship status');
    }
  }

  async getLanguageList() {
    try {
      const supabase = this.supabaseService.getClient();

      const { data:datta, error:typesError } = await supabase
      .from('dropdown_langauge_list')
      .select(`
        id,
        name,
        description,
        description,
        dropdown_sub_langauge_list (
          id,name,description,description
        )
      `)
      .order('display_order', { ascending: true }).order('display_order', {
        ascending: true,
        foreignTable: 'dropdown_sub_langauge_list',
      });

 


      if (typesError) {
        this.logger.error('Error fetching joyer langauge:', typesError);
        throw new BadRequestException('Error fetching joyer langauge');
      }

      if (!datta || datta.length === 0) {
        return {
          statusCode: 200,
          data: [],
          message: 'No joyer langauge found',
        };
      }
      
      return {
        statusCode: 200,
        data: datta,
        message: 'Joyer langauge fetched successfully',
      };
    } catch (error) {
      this.logger.error('Get langauge error:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Error fetching langauge');
    }
  }

 
  async getSubLanguageList(typeId: string) {
    try {
      const supabase = this.supabaseService.getClient();

      const { data: type } = await supabase
      .from('dropdown_langauge_list')
      .select('*')
      .eq('id', typeId)
      .maybeSingle();

      if (!type) {
        throw new BadRequestException(`Language '${typeId}' not found`);
      }

      const { data: selections, error } = await supabase
      .from('dropdown_sub_langauge_list')
      .select('*')
      .eq('sub_type_id', type.id)
      .order('display_order', { ascending: true });

      if (error) {
        throw new BadRequestException('Error fetching sub language');
      }

      return {
        statusCode: 200,
        data: {
          type: {
            id: type.id,
            name: type.name,
            description: type.description,
          },
          selections: (selections || []).map((selection) => ({
            id: selection.id,
            name: selection.name,
            description: selection.description,
          })),
          count: selections?.length || 0,
        },
        message: 'Sub language fetched successfully',
      };
    } catch (error) {
      this.logger.error('Get Sub language error:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Error fetching Sub language');
    }
  }
  


}

