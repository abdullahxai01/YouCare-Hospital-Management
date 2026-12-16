import { Controller, Get, Param, Req, UseGuards } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Visit } from './entities/hospital.entities.js';
import { HospitalService } from './hospital.service.js';
import { AuthGuard, type StaffRequest } from './guards/auth.guard.js';
import { Roles, RolesGuard } from './guards/roles.guard.js';

@Controller('patients')
@UseGuards(AuthGuard, RolesGuard)
export class HistoryController {
  constructor(private readonly db: DataSource, private readonly hospital: HospitalService) {}

  @Get(':query/history')
  @Roles('admin', 'doctor', 'receptionist', 'billing_clerk')
  async history(@Param('query') query: string, @Req() request: StaffRequest) {
    const actor = request.user;
    const patients = await this.hospital.searchPatients(query);
    const clinical = ['admin', 'doctor'].includes(actor.role);
    const billing = ['admin', 'billing_clerk'].includes(actor.role);
    const histories = await Promise.all(patients.map(async patient => {
      const visits = await this.db.getRepository(Visit).find({
        where: { patient: { id: patient.id }, ...(actor.role === 'doctor' ? { doctor: { id: actor.id } } : {}) },
        order: { createdAt: 'DESC' },
      });
      return {
        patient: actor.role === 'billing_clerk' ? { id: patient.id, fullName: patient.fullName, mrnNumber: patient.mrnNumber } : patient,
        visits: visits.map(visit => ({
          id: visit.id, tokenNumber: visit.tokenNumber, currentStage: visit.currentStage,
          appointmentSlot: visit.appointmentSlot, createdAt: visit.createdAt, dischargedAt: visit.dischargedAt,
          doctor: { fullName: visit.doctor.fullName, department: visit.doctor.department },
          ...(clinical ? { clinicalNotes: visit.clinicalNotes, prescription: visit.prescription, diagnosticOrders: visit.diagnosticOrders } : {}),
          ...(billing ? { invoice: visit.invoice } : {}),
        })),
      };
    }));
    return histories.filter(history => actor.role !== 'doctor' || history.visits.length);
  }
}

