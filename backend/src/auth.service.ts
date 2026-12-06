import { Injectable, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { Repository } from 'typeorm';
import { User } from './entities/hospital.entities.js';

const demoAccounts = [
  ['admin', 'Selena Vance', 'admin', 'Hospital Director'],
  ['doctor', 'Dr. Leslie Alexander', 'doctor', 'General OPD', 'Room 3', '2000'],
  ['cardio', 'Dr. Savannah Nguyen', 'doctor', 'Cardiology', 'Room 5', '3000'],
  ['reception', 'Darlene Robertson', 'receptionist', 'Front Desk'],
  ['lab', 'Tech. Cameron Williamson', 'lab_tech', 'Diagnostics'],
  ['billing', 'Bilal Cashier', 'billing_clerk', 'Billing'],
];

@Injectable()
export class AuthService {
  private readonly sessions = new Map<string, { id: string; expires: number }>();

  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  async seed() {
    if (process.env.NODE_ENV !== 'development') throw new ForbiddenException();
    const accounts = demoAccounts.map(([name, fullName, role, department, roomNumber, consultationFee]) => {
      const passwordSalt = randomBytes(16).toString('hex');
      return {
        email: name + '@mediflow.com', fullName, role, department, roomNumber, consultationFee,
        passwordSalt, passwordHash: scryptSync('123456', passwordSalt, 64).toString('hex'),
      };
    });
    await this.users.createQueryBuilder().insert().values(accounts).orIgnore().execute();
    return { seeded: true };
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
