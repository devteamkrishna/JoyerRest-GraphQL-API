import {
  Controller,
  Post,
  Get,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  Request,
  Headers,
  Logger,
  Param,
  BadRequestException,
  InternalServerErrorException,
  UnauthorizedException,
  Query,
} from '@nestjs/common';
import { UserService } from './user.service';
import { AuthGuard } from '../auth/auth.guard';
import { UploadService } from './upload.service';
import { FavoriteDto } from './dto/favorite.dto';
import { JoyPostsDto } from './dto/joy-posts.dto';
import { UpdateUserProfileDto } from './dto/updateUserProfileDto'


@Controller('user')
export class UserController {
  private readonly logger = new Logger(UserController.name);

  constructor(
    private userService: UserService,
    private uploadService: UploadService,
  ) { }

  /**
   * Helper method to catch exceptions and return as HTTP 200/201 with statusCode in body
   */




  private handleResponse(
    result: any,
    defaultStatusCode: number = 200,
  ): any {
    // If result already has statusCode, return as-is
    if (result && typeof result === 'object' && 'statusCode' in result) {
      return result;
    }
    // Otherwise, wrap in statusCode
    return {
      statusCode: defaultStatusCode,
      ...result,
    };
  }

  private async catchAndReturn(
    fn: () => Promise<any>,
    httpStatus: number = 200,
  ): Promise<any> {
    try {
      const result = await fn();
      return this.handleResponse(result, httpStatus);
    } catch (error) {
      if (error instanceof BadRequestException) {
        const response = error.getResponse();
        if (typeof response === 'object' && response !== null && 'statusCode' in response) {
          return response;
        }
        return {
          statusCode: 400,
          message: error.message || 'Bad Request',
          error: 'Bad Request',
        };
      }
      if (error instanceof UnauthorizedException) {
        const response = error.getResponse();
        if (typeof response === 'object' && response !== null && 'statusCode' in response) {
          return response;
        }
        return {
          statusCode: 400,
          message: error.message || 'Unauthorized',
          error: 'Bad Request',
        };
      }
      if (error instanceof InternalServerErrorException) {
        return {
          statusCode: 500,
          message: error.message || 'Internal Server Error',
          error: 'Internal Server Error',
        };
      }
      // For any other error
      this.logger.error('Unexpected error:', error);
      return {
        statusCode: 500,
        message: 'Internal Server Error',
        error: 'Internal Server Error',
      };
    }
  }
  @Get('get-user-qr')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async getUserQr(@Request() req: any) {

    const userId = req.user?.id;
    if (!userId) {
      return {
        statusCode: 400,
        message: 'User ID not found in token',
        error: 'Bad Request',
      };
    }

    return this.catchAndReturn(
      () => this.userService.getUserProfile1(userId),
      HttpStatus.OK,
    );
  }

  // @Get('get-user-list')
  // @UseGuards(AuthGuard)
  // @HttpCode(HttpStatus.OK)
  // async getUserList(@Request() req: any, page: number, limit: number) {

  //   const userId = req.user?.id;
  //   if (!userId) {
  //     return {
  //       statusCode: 400,
  //       message: 'User ID not found in token',
  //       error: 'Bad Request',
  //     };
  //   }

  //   return this.catchAndReturn(
  //     () => this.userService.getUserList(userId, Number(page),
  //   Number(limit)),
  //     HttpStatus.OK,
  //   );
  // }

  @Get('get-user-list')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async getUserList(
    @Request() req: any,
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Query('search') search?: string,
  ) {
    const userId = req.user?.id;

    if (!userId) {
      return {
        statusCode: 400,
        message: 'User ID not found in token',
        error: 'Bad Request',
      };
    }

    return this.catchAndReturn(
      () => this.userService.getUserList(
        userId, Number(page), Number(limit), search

      ),
      HttpStatus.OK,
    );
  }



  @Get('get-user-profile')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async getUserProfile(@Request() req: any) {

    const userId = req.user?.id;
    if (!userId) {
      return {
        statusCode: 400,
        message: 'User ID not found in token',
        error: 'Bad Request',
      };
    }

    return this.catchAndReturn(
      () => this.userService.getUserProfile(userId),
      HttpStatus.OK,
    );
  }


  @Post('update-user-profile')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async updateUserProfile(@Request() req: any, @Body() updateUserProfileDto: UpdateUserProfileDto) {

    const userId = req.user?.id;
    if (!userId) {
      return {
        statusCode: 400,
        message: 'User ID not found in token',
        error: 'Bad Request',
      };
    }

    
    return this.catchAndReturn(
      () =>
        this.userService.updateUserProfile(
          userId,
          updateUserProfileDto,
        ),
      HttpStatus.OK,
    );    
  }




  @Post('update-user-profile-graph')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async updateUserProfileGraph(@Request() req: any, @Body() updateUserProfileDto: UpdateUserProfileDto) {

    const userId = req.user?.id;
    if (!userId) {
      return {
        statusCode: 400,
        message: 'User ID not found in token',
        error: 'Bad Request',
      };
    }

    
    return this.catchAndReturn(
      () =>
        this.userService.updateUserProfileGraph(
          userId,
          updateUserProfileDto,
        ),
      HttpStatus.OK,
    );    
  }


  @Post('favorite')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async favorite(@Request() req: any, @Body() favoriteDto: FavoriteDto) {
    const userId = req.user?.id;
    if (!userId) {
      return {
        statusCode: 400,
        message: 'User ID not found in token',
        error: 'Bad Request',
      };
    }
    return this.catchAndReturn(
      () =>
        this.userService.favorite(
          userId,
          favoriteDto.favorite_user_id,
          favoriteDto.status_type,
        ),
      HttpStatus.OK,
    );
  }

  @Post('upload-picture-server')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async uploadImageServer(
  @Request() req: any,
  @Headers('client-type') clientType?: string,
) {
  const userId = req.user?.id;

  let profilePictureUrl: string | null = null;
  let backgroundPictureUrl: string | null = null;
  let imageStatus: number | null = null;

  const formData: any = {};
  const files: any[] = [];

  if (req.isMultipart && req.isMultipart()) {
    try {
      const parts = req.parts();

      for await (const part of parts) {

        // Collect files → process later
        if (part.type === 'file') {
          const chunks: Buffer[] = [];
          for await (const chunk of part.file) chunks.push(chunk);
          const buffer = Buffer.concat(chunks);

          files.push({
            fieldname: part.fieldname,
            mimetype: part.mimetype,
            originalname: part.filename,
            size: buffer.length,
            buffer,
          });
        }

        // Collect fields first
        if (part.type === 'field') {
          const value = typeof part.value === 'string' ? part.value.trim() : part.value;
          formData[part.fieldname] = value;

          if (part.fieldname === 'image_status') {
            imageStatus = Number(value);
          }
        }
      }

      // Validate image_status
      if (![1, 2].includes(imageStatus)) {
        throw new BadRequestException('image_status must be 1 or 2');
      }

      // Now process files using imageStatus
      for (const file of files) {
        if (imageStatus === 1 && file.fieldname === 'profile_picture') {
          profilePictureUrl = await this.uploadService.uploadProfilePictureServer(file, userId);
        }

        if (imageStatus === 2 && file.fieldname === 'background_picture') {
          backgroundPictureUrl = await this.uploadService.uploadHeaderPictureServer(file, userId);
        }
      }

      // URL fallback support
      if (imageStatus === 1 && formData.profile_picture) {
        profilePictureUrl = formData.profile_picture;
      }

      if (imageStatus === 2 && formData.background_picture) {
        backgroundPictureUrl = formData.background_picture;
      }

    } catch (err) {
      this.logger.error('File upload failed:', err);
      throw new BadRequestException('Upload failed');
    }
  }

  const profile_picture = imageStatus === 1 ? profilePictureUrl : null;
  const background_picture = imageStatus === 2 ? backgroundPictureUrl : null;

  return this.catchAndReturn(
    () =>
      this.userService.uploadPictureServer(
        userId,
        profile_picture,
        background_picture,
        imageStatus,
      ),
    HttpStatus.OK,
  );
}

  @Post('upload-picture')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async uploadImage(
  @Request() req: any,
  @Headers('client-type') clientType?: string,
) {
  const userId = req.user?.id;

  let profilePictureUrl: string | null = null;
  let backgroundPictureUrl: string | null = null;
  let imageStatus: number | null = null;

  const formData: any = {};
  const files: any[] = [];

  if (req.isMultipart && req.isMultipart()) {
    try {
      const parts = req.parts();

      for await (const part of parts) {

        // Collect files → process later
        if (part.type === 'file') {
          const chunks: Buffer[] = [];
          for await (const chunk of part.file) chunks.push(chunk);
          const buffer = Buffer.concat(chunks);

          files.push({
            fieldname: part.fieldname,
            mimetype: part.mimetype,
            originalname: part.filename,
            size: buffer.length,
            buffer,
          });
        }

        // Collect fields first
        if (part.type === 'field') {
          const value = typeof part.value === 'string' ? part.value.trim() : part.value;
          formData[part.fieldname] = value;

          if (part.fieldname === 'image_status') {
            imageStatus = Number(value);
          }
        }
      }

      // Validate image_status
      if (![1, 2].includes(imageStatus)) {
        throw new BadRequestException('image_status must be 1 or 2');
      }

      // Now process files using imageStatus
      for (const file of files) {
        if (imageStatus === 1 && file.fieldname === 'profile_picture') {
          profilePictureUrl = await this.uploadService.uploadProfilePicture(file, userId);
        }

        if (imageStatus === 2 && file.fieldname === 'background_picture') {
          backgroundPictureUrl = await this.uploadService.uploadHeaderPicture(file, userId);
        }
      }

      // URL fallback support
      if (imageStatus === 1 && formData.profile_picture) {
        profilePictureUrl = formData.profile_picture;
      }

      if (imageStatus === 2 && formData.background_picture) {
        backgroundPictureUrl = formData.background_picture;
      }

    } catch (err) {
      this.logger.error('File upload failed:', err);
      throw new BadRequestException('Upload failed');
    }
  }

  const profile_picture = imageStatus === 1 ? profilePictureUrl : null;
  const background_picture = imageStatus === 2 ? backgroundPictureUrl : null;

  return this.catchAndReturn(
    () =>
      this.userService.uploadPicture(
        userId,
        profile_picture,
        background_picture,
        imageStatus,
      ),
    HttpStatus.OK,
  );
}

  

  



  /*-----------------------------*/

  @Post('get-countries-list')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async getCountriesList(@Request() req: any) {

    const userId = req.user?.id;
    if (!userId) {
      return {
        statusCode: 400,
        message: 'User ID not found in token',
        error: 'Bad Request',
      };
    }
    return this.catchAndReturn(
      () => this.userService.getCountriesList(),
      HttpStatus.OK,
    );
  }


  @Post('get-education-list')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async getEducationList(@Request() req: any) {

    const userId = req.user?.id;
    if (!userId) {
      return {
        statusCode: 400,
        message: 'User ID not found in token',
        error: 'Bad Request',
      };
    }
    return this.catchAndReturn(
      () => this.userService.getEducationList(),
      HttpStatus.OK,
    );
  }


  @Post('get-ethnicity-list')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async getEthnicityList(@Request() req: any) {

    const userId = req.user?.id;
    if (!userId) {
      return {
        statusCode: 400,
        message: 'User ID not found in token',
        error: 'Bad Request',
      };
    }
    return this.catchAndReturn(
      () => this.userService.getEthnicityList(),
      HttpStatus.OK,
    );
  }

  @Post('get-faith-religions-list')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async getFaithReligionsList(@Request() req: any) {

    const userId = req.user?.id;
    if (!userId) {
      return {
        statusCode: 400,
        message: 'User ID not found in token',
        error: 'Bad Request',
      };
    }
    return this.catchAndReturn(
      () => this.userService.getFaithReligionsList(),
      HttpStatus.OK,
    );
  }  


  @Post('get-interests-list')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async getInterestsList(@Request() req: any) {

    const userId = req.user?.id;
    if (!userId) {
      return {
        statusCode: 400,
        message: 'User ID not found in token',
        error: 'Bad Request',
      };
    }
    return this.catchAndReturn(
      () => this.userService.getInterestsList(),
      HttpStatus.OK,
    );
  }  


  @Post('get-political-ideology-list-old')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async getPoliticalIdeologyList(@Request() req: any) {

    const userId = req.user?.id;
    if (!userId) {
      return {
        statusCode: 400,
        message: 'User ID not found in token',
        error: 'Bad Request',
      };
    }
    return this.catchAndReturn(
      () => this.userService.getPoliticalIdeologyList(),
      HttpStatus.OK,
    );
  }  


  @Post('get-political-ideology-list')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async getPoliticalIdeologyListt(@Request() req: any) {

    const userId = req.user?.id;
    if (!userId) {
      return {
        statusCode: 400,
        message: 'User ID not found in token',
        error: 'Bad Request',
      };
    }
    return this.catchAndReturn(
      () => this.userService.getPoliticalIdeologyListt(),
      HttpStatus.OK,
    );
  } 


  @Post('get-relationship-status-list')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async getRelationshipStatusList(@Request() req: any) {

    const userId = req.user?.id;
    if (!userId) {
      return {
        statusCode: 400,
        message: 'User ID not found in token',
        error: 'Bad Request',
      };
    }
    return this.catchAndReturn(
      () => this.userService.getRelationshipStatusList(),
      HttpStatus.OK,
    );
  }   

  @Post('get-language-list')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async getLanguageList(@Request() req: any) {

    const userId = req.user?.id;
    if (!userId) {
      return {
        statusCode: 400,
        message: 'User ID not found in token',
        error: 'Bad Request',
      };
    }
    return this.catchAndReturn(
      () => this.userService.getLanguageList(),
      HttpStatus.OK,
    );
  }
  
  
  @Post('get-language-list/:id')
  @HttpCode(HttpStatus.OK)
  async getTitleTypeSelectionsPost(
    @Param('id') id: string,
    @Body() body?: any,
  ) {
    return this.catchAndReturn(
      () => {
        const type = id || body?.sub_name;
        if (!type) {
          throw new BadRequestException('Id is required');
        }
        return this.userService.getSubLanguageList(type);
      },
      HttpStatus.OK,
    );
  }


}

