import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { QueryFailedError, Repository } from 'typeorm';
import type { RegisterStaffDto, UpdateStaffDto } from './dto/staff.dto.js';
import { User } from './entities/hospital.entities.js';

@Injectable()
export class AuthService {
  private readonly sessions = new Map<string, { id: string; expires: number }>();

  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  token(header?: string) {
    return /^Bearer ([a-f0-9]{64})$/i.exec(header ?? '')?.[1] ?? '';
  }

  listStaff() {
    return this.users.find({ order: { fullName: 'ASC' } });
  }

  async registerStaff(dto: RegisterStaffDto) {
    const { password, consultationFee, ...fields } = dto;
    const user = this.users.create({
      ...fields,
      email: fields.email.toLowerCase(),
      consultationFee: consultationFee?.toFixed(2),
      ...this.passwordCredentials(password),
    });
    try {
      await this.users.save(user);
    } catch (error) {
      if (error instanceof QueryFailedError && (error.driverError as { code?: string }).code === '23505') {
        throw new ConflictException('Email already registered');
      }
      throw error;
    }
    return this.users.findOneByOrFail({ id: user.id });
  }

  async updateStaff(id: string, dto: UpdateStaffDto) {
    const { consultationFee, ...fields } = dto;
    const changes = consultationFee === undefined ? fields : { ...fields, consultationFee: consultationFee.toFixed(2) };
    if (Object.keys(changes).length) {
      const result = await this.users.update(id, changes);
      if (!result.affected) throw new NotFoundException('Staff member not found');
    }
    const updated = await this.users.findOneBy({ id });
    if (!updated) throw new NotFoundException('Staff member not found');
    return updated;
  }

  private passwordCredentials(password: string) {
    const passwordSalt = randomBytes(16).toString('hex');
    return { passwordSalt, passwordHash: scryptSync(password, passwordSalt, 64).toString('hex') };
  }

  async login(email: string, password: string) {
    const user = await this.users.createQueryBuilder('staff')
      .addSelect(['staff.passwordHash', 'staff.passwordSalt'])
      .where('staff.email = :email', { email: email.toLowerCase() }).getOne();
    const passwordHash = scryptSync(password, user?.passwordSalt ?? 'missing-user', 64);
    if (!user || !timingSafeEqual(Buffer.from(user.passwordHash, 'hex'), passwordHash)) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const now = Date.now();
    for (const [token, session] of this.sessions) {
      if (session.expires <= now) this.sessions.delete(token);
    }
    const access_token = randomBytes(32).toString('hex');
    this.sessions.set(access_token, { id: user.id, expires: now + 8 * 60 * 60 * 1000 });
    return { access_token, user: await this.users.findOneByOrFail({ id: user.id }) };
  }

  async profile(token: string) {
    const session = this.sessions.get(token);
    if (!session || session.expires <= Date.now()) {
      this.sessions.delete(token);
      throw new UnauthorizedException();
    }
    const user = await this.users.findOneBy({ id: session.id });
    if (!user) throw new UnauthorizedException();
    return user;
  }

  logout(token: string) {
    this.sessions.delete(token);
    return { loggedOut: true };
  }
}
