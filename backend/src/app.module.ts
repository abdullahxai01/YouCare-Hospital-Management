import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { loadEnvFile } from 'node:process';
import { User, Patient, Visit, DiagnosticOrder, Invoice } from './entities/hospital.entities.js';

import { AuthService } from './auth.service.js';
import { HospitalController } from './hospital.controller.js';
import { StaffController } from './staff.controller.js';
import { AuthGuard } from './guards/auth.guard.js';
import { RolesGuard } from './guards/roles.guard.js';

import { IntakeController } from './intake.controller.js';
import { HospitalService } from './hospital.service.js';
import { DiagnosticsController } from './diagnostics.controller.js';
import { DiagnosticsService } from './diagnostics.service.js';
import { BillingController } from './billing.controller.js';
import { HistoryController } from './history.controller.js';
import { DisplayController } from './display.controller.js';
import { AnalyticsController } from './analytics.controller.js';
import { ForecastService } from './forecast.service.js';
import { PredictionService } from './prediction.service.js';
import { PredictionsController } from './predictions.controller.js';

loadEnvFile();

@Module({
  controllers: [HospitalController, StaffController, IntakeController, DiagnosticsController, BillingController, HistoryController, DisplayController, AnalyticsController, PredictionsController],
  providers: [AuthService, AuthGuard, RolesGuard, HospitalService, DiagnosticsService, ForecastService, PredictionService],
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


