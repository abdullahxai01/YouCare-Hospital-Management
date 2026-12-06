import { Body, Controller, Get, Headers, HttpCode, Post } from '@nestjs/common';
import { IsEmail, IsString, Length } from 'class-validator';
import { AuthService } from './auth.service.js';

class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @Length(1, 128)
  password: string;
}

@Controller('auth')
export class HospitalController {
  constructor(private readonly auth: AuthService) {}

  @Post('seed')
  seed() {
    return this.auth.seed();
  }

  @Post('login')
  @HttpCode(200)
  login(@Body() body: LoginDto) {
    return this.auth.login(body.email, body.password);
  }

  @Get('me')
  profile(@Headers('authorization') authorization?: string) {
    return this.auth.profile(this.token(authorization));
  }

  @Post('logout')
  @HttpCode(200)
  async logout(@Headers('authorization') authorization?: string) {
    const token = this.token(authorization);
    await this.auth.profile(token);
    return this.auth.logout(token);
  }

  private token(header?: string) {
    return /^Bearer ([a-f0-9]{64})$/i.exec(header ?? '')?.[1] ?? '';
  }
}
