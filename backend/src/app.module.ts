import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { loadEnvFile } from 'node:process';
import { User, Patient, Visit, DiagnosticOrder, Invoice } from './entities/hospital.entities.js';

import { AuthService } from './auth.service.js';
import { HospitalController } from './hospital.controller.js';

loadEnvFile();

@Module({
  controllers: [HospitalController],
  providers: [AuthService],
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT ?? 5432),
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_DATABASE,
      synchronize: process.env.NODE_ENV === 'development',
      autoLoadEntities: true,
    }),
    TypeOrmModule.forFeature([User, Patient, Visit, DiagnosticOrder, Invoice]),
  ],
})
export class AppModule {}

