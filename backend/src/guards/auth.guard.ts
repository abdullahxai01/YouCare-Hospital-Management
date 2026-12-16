import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import type { User } from '../entities/hospital.entities.js';
import { AuthService } from '../auth.service.js';

export type StaffRequest = Request & { user: User };

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<StaffRequest>();
    request.user = await this.auth.profile(this.auth.token(request.headers.authorization));
    return true;
  }
}
