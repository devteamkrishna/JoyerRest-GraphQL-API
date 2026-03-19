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
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';
import { UploadService } from './upload.service';
import { SignUpDto } from './dto/sign-up.dto';
import { SignInDto } from './dto/sign-in.dto';
import { RegisterDto } from './dto/register.dto';
import { RegisterInitDto } from './dto/register-init.dto';
import { CompleteRegistrationDto } from './dto/complete-registration.dto';
import { CompleteRegisterDto } from './dto/complete-register.dto';
import { CheckUsernameDto } from './dto/check-username.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { FavoriteDto } from './dto/favorite.dto';
import { AdminChangePasswordDto } from './dto/admin-change-password.dto';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private authService: AuthService,
    private uploadService: UploadService,
  ) {}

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

  /**
   * Helper method to catch exceptions and return as HTTP 200/201
   */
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

  @Post('check-username')
  @HttpCode(HttpStatus.OK)
  async checkUsername(@Body() body: any) {
    try {
      // First check if the field name is correct
      if (!body.hasOwnProperty('username')) {
        // Find the incorrect field name
        const incorrectField = Object.keys(body)[0];
        return {
          statusCode: false,
          message: `${incorrectField} is invalid`,
          error: 'Bad Request',
        };
      }

      // Manually validate to control error format
      const checkUsernameDto = plainToInstance(CheckUsernameDto, body);
      const errors = await validate(checkUsernameDto);

      if (errors.length > 0) {
        const allMessages: string[] = [];
        errors.forEach((error) => {
          const constraints = error.constraints || {};
          Object.values(constraints).forEach((msg: unknown) => {
            if (typeof msg === 'string') {
              allMessages.push(msg);
            }
          });
        });

        const message =
          allMessages.length > 0
            ? allMessages[0]
            : 'Validation failed for username';

        return {
          statusCode: false,
          message,
          error: 'Bad Request',
        };
      }

      try {
        return await this.authService.checkUsername(checkUsernameDto.username);
      } catch (serviceError) {
        // Catch exceptions from service and return as 200 with statusCode in body
        if (serviceError instanceof BadRequestException) {
          const response = serviceError.getResponse();
          if (typeof response === 'object' && response !== null && 'statusCode' in response) {
            // Return the response object directly (already has statusCode)
            return response;
          }
          return {
            statusCode: false,
            message: serviceError.message || 'Bad Request',
            error: 'Bad Request',
          };
        }
        if (serviceError instanceof InternalServerErrorException) {
          return {
            statusCode: 500,
            message: serviceError.message || 'Internal Server Error',
            error: 'Internal Server Error',
          };
        }
        // For any other error, return 500
        return {
          statusCode: 500,
          message: 'Error checking username',
          error: 'Internal Server Error',
        };
      }
    } catch (error) {
      // Catch any other unexpected errors
      return {
        statusCode: 500,
        message: 'Error checking username',
        error: 'Internal Server Error',
      };
    }
  }

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body() registerInitDto: RegisterInitDto,
    @Headers('client-type') clientType?: string,
  ) {
    // Step 1: Check username uniqueness and send OTP
    // clientType can be used for future mobile/web specific logic
    return this.catchAndReturn(
      () => this.authService.register(registerInitDto),
      HttpStatus.CREATED,
    );
  }

  @Post('complete-registration')
  @HttpCode(HttpStatus.CREATED)
  async completeRegistration(
    @Body() completeRegistrationDto: CompleteRegistrationDto,
    @Headers('client-type') clientType?: string,
  ) {
    // Step 3: Verify OTP and create user with password
    // clientType can be used for future mobile/web specific logic
    return this.catchAndReturn(
      () => this.authService.completeRegistration(completeRegistrationDto),
      HttpStatus.CREATED,
    );
  }

  @Post('multistep-register')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async completeRegister(
    @Request() req: any,
    @Body() body: any,
    @Headers('client-type') clientType?: string,
  ) {
    // Complete profile registration with additional information
    // Handle file upload if provided (Fastify multipart)
    let profilePictureUrl: string | undefined;
    let headerPictureUrl: string | undefined;
    let completeRegisterDto: CompleteRegisterDto;

    // Check if request has multipart file
    if (req.isMultipart()) {
      const formData: any = {};
      let userId: string | undefined;

      try {
        // Process all parts (fields and files) in one pass
        const parts = req.parts();
        
        for await (const part of parts) {
          if (part.type === 'file') {
            // Handle file upload
            if (part.fieldname === 'profile_picture') {
              try {
                // Read file buffer from the file stream
                const chunks: Buffer[] = [];
                for await (const chunk of part.file) {
                  chunks.push(chunk);
                }
                const buffer = Buffer.concat(chunks);

                // Create file-like object for upload service
                const file = {
                  buffer,
                  mimetype: part.mimetype || 'image/jpeg',
                  originalname: part.filename || 'profile.jpg',
                  size: buffer.length,
                };

                // Upload file and get URL (will use userId from formData after processing)
                profilePictureUrl = await this.uploadService.uploadProfilePicture(
                  file,
                  userId || body.id || formData.id || '',
                );
              } catch (fileError) {
                this.logger.error('Error processing profile picture upload:', fileError);
                // Continue without file upload
              }
            } else if (part.fieldname === 'background_picture') {
              try {
                // Read file buffer from the file stream
                const chunks: Buffer[] = [];
                for await (const chunk of part.file) {
                  chunks.push(chunk);
                }
                const buffer = Buffer.concat(chunks);

                // Create file-like object for upload service
                const file = {
                  buffer,
                  mimetype: part.mimetype || 'image/jpeg',
                  originalname: part.filename || 'header.jpg',
                  size: buffer.length,
                };

                // Upload file and get URL (will use userId from formData after processing)
                headerPictureUrl = await this.uploadService.uploadHeaderPicture(
                  file,
                  userId || body.id || formData.id || '',
                );
              } catch (fileError) {
                this.logger.error('Error processing header picture upload:', fileError);
                // Continue without file upload
              }
            }
          } else if (part.type === 'field') {
            // Handle form fields - trim whitespace
            const fieldValue = typeof part.value === 'string' ? part.value.trim() : part.value;
            formData[part.fieldname] = fieldValue;
            if (part.fieldname === 'id') {
              userId = fieldValue;
            }
            // If profile_picture is sent as text (URL), use it directly
            if (part.fieldname === 'profile_picture' && !profilePictureUrl) {
              profilePictureUrl = fieldValue;
            }
            // If background_picture is sent as text (URL), use it directly
            if (part.fieldname === 'background_picture' && !headerPictureUrl) {
              headerPictureUrl = fieldValue;
            }
          }
        }

        // If we uploaded a file but didn't have userId yet, try to get it
        if ((profilePictureUrl || headerPictureUrl) && !userId) {
          userId = formData.id || body.id;
        }

        // Merge form data with body and trim ID
        completeRegisterDto = {
          ...body,
          ...formData,
          profile_picture: profilePictureUrl || formData.profile_picture,
          background_picture: headerPictureUrl || formData.background_picture,
          // Ensure ID is trimmed
          id: (formData.id || body.id || '').toString().trim(),
        };
      } catch (error) {
        // If multipart parsing fails, fall back to regular body
        this.logger.error('Multipart parsing error:', error);
        this.logger.warn('Falling back to body:', body);
        completeRegisterDto = body;
      }
    } else {
      // Regular JSON request
      completeRegisterDto = body;
    }

    // clientType can be used for future mobile/web specific logic
    return this.catchAndReturn(
      () => this.authService.completeRegister(completeRegisterDto),
      HttpStatus.OK,
    );
  }

  @Post('signup')
  @HttpCode(HttpStatus.CREATED)
  async signUp(@Body() signUpDto: SignUpDto) {
    return this.catchAndReturn(
      () => this.authService.signUp(signUpDto.email, signUpDto.password),
      HttpStatus.CREATED,
    );
  }

  @Post('signin')
  @HttpCode(HttpStatus.OK)
  async signIn(@Body() signInDto: SignInDto) {
    return this.catchAndReturn(
      () => this.authService.signIn(signInDto.email, signInDto.password),
      HttpStatus.OK,
    );
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() signInDto: SignInDto,
    @Headers('client-type') clientType?: string,
  ) {
    return this.catchAndReturn(
      () =>
        this.authService.login(
          signInDto.email,
          signInDto.username,
          signInDto.password,
          clientType,
          signInDto.mobile,
          signInDto.country_code,
        ),
      HttpStatus.OK,
    );
  }

  @Post('signout')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async signOut(@Request() req) {
    return this.catchAndReturn(
      () => this.authService.signOut(req.user?.access_token),
      HttpStatus.OK,
    );
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Request() req,
    @Headers('authorization') authorization?: string,
  ) {
    // Extract token from Authorization header or request
    let token: string | undefined;

    if (authorization) {
      // Extract Bearer token
      token = authorization.replace('Bearer ', '');
    } else if (req.user?.access_token) {
      // If user is authenticated via guard
      token = req.user.access_token;
    }

    return this.catchAndReturn(
      () => this.authService.logout(token),
      HttpStatus.OK,
    );
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return this.catchAndReturn(
      () =>
        this.authService.forgotPassword(
          forgotPasswordDto.email,
          forgotPasswordDto.username,
          forgotPasswordDto.mobile,
          forgotPasswordDto.country_code,
        ),
      HttpStatus.OK,
    );
  }

  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  async verifyOtp(@Body() verifyOtpDto: VerifyOtpDto) {
    return this.catchAndReturn(
      () =>
        this.authService.verifyOtp(
          verifyOtpDto.email,
          verifyOtpDto.username,
          verifyOtpDto.otp_code,
          verifyOtpDto.purpose,
          verifyOtpDto.mobile,
          verifyOtpDto.country_code,
        ),
      HttpStatus.OK,
    );
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  async changePassword(@Body() changePasswordDto: ChangePasswordDto) {
    return this.catchAndReturn(
      () =>
        this.authService.changePassword(
          changePasswordDto.email,
          changePasswordDto.username,
          changePasswordDto.otp_code,
          changePasswordDto.new_password,
          changePasswordDto.confirm_password,
        ),
      HttpStatus.OK,
    );
  }

  @Post('admin-change-password')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async adminchangePassword(@Request() req: any, @Body() AdminChangePasswordDto: AdminChangePasswordDto) {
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
        this.authService.adminchangePassword(
          userId,
          AdminChangePasswordDto.email,
          AdminChangePasswordDto.new_password,
          AdminChangePasswordDto.confirm_password,
        ),
      HttpStatus.OK,
    );
  }


  @Post('verify')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async verify(@Request() req) {
    return this.catchAndReturn(
      () =>
        Promise.resolve({
          statusCode: 200,
          user: req.user,
          message: 'Token is valid',
        }),
      HttpStatus.OK,
    );
  }

  @Post('title-type')
  @HttpCode(HttpStatus.OK)
  async getTitleTypes() {
    return this.catchAndReturn(
      () => this.authService.getTitleTypes(),
      HttpStatus.OK,
    );
  }

  @Post('title-type/:typeName')
  @HttpCode(HttpStatus.OK)
  async getTitleTypeSelectionsPost(
    @Param('typeName') typeName: string,
    @Body() body?: any,
  ) {
    return this.catchAndReturn(
      () => {
        const type = typeName || body?.type_name;
        if (!type) {
          throw new BadRequestException('Type name is required');
        }
        return this.authService.getTitleTypeSelections(type);
      },
      HttpStatus.OK,
    );
  }

  @Get('title-type')
  @HttpCode(HttpStatus.OK)
  async getTitleTypesGet() {
    return this.catchAndReturn(
      () => this.authService.getTitleTypes(),
      HttpStatus.OK,
    );
  }

  @Get('title-type/:typeName')
  @HttpCode(HttpStatus.OK)
  async getTitleTypeSelectionsGet(@Param('typeName') typeName: string) {
    return this.catchAndReturn(
      () => this.authService.getTitleTypeSelections(typeName),
      HttpStatus.OK,
    );
  }

  
}

