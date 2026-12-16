import { Controller, Get, UseGuards } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { User, Visit } from './entities/hospital.entities.js';
import { AuthGuard } from './guards/auth.guard.js';
import { Roles, RolesGuard } from './guards/roles.guard.js';

@Controller('analytics')
@UseGuards(AuthGuard, RolesGuard)
@Roles('admin')
export class AnalyticsController {
  constructor(private readonly db: DataSource) {}

  @Get()
  async stats() {
    const [visits, staff] = await Promise.all([this.db.getRepository(Visit).find(), this.db.getRepository(User).find()]);
    const date = (at: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(at);
    const count = (rows: Visit[], stages: string[]) => rows.filter(visit => stages.includes(visit.currentStage)).length;
    const doctors = staff.filter(user => user.role === 'doctor' && user.dutyStatus === 'on_duty');
    const waits = visits.flatMap(visit => visit.calledAt && visit.checkedInAt && visit.currentStage !== 'cancelled'
      ? [(visit.calledAt.getTime() - visit.checkedInAt.getTime()) / 60000] : []).filter(minutes => minutes >= 0);
    const groups = [...new Set([...staff.filter(user => user.role === 'doctor').map(user => user.department), ...visits.map(visit => visit.doctor.department)])];
    const dailyPatientCounts = Array.from({ length: 7 }, (_, index) => {
      const day = date(new Date(Date.now() - (6 - index) * 86400000));
      return { day, patientCount: visits.filter(visit => visit.checkedInAt && date(visit.checkedInAt) === day && visit.currentStage !== 'cancelled').length };
    });
    const waiting = visits.filter(visit => ['waiting_opd', 'results_ready'].includes(visit.currentStage));
    const priorities = ['emergency', 'priority', 'appointment', 'walk_in'];
    const rank = (visit: Visit) => visit.currentStage === 'results_ready' ? -1 : priorities.indexOf(visit.priority);
    waiting.sort((a, b) => rank(a) - rank(b) || (a.checkedInAt ?? a.createdAt).getTime() - (b.checkedInAt ?? b.createdAt).getTime());
    const first = waiting[0];
    return {
      activeQueue: waiting.length, scheduledAppointments: count(visits, ['scheduled']),
      dischargedToday: visits.filter(visit => visit.dischargedAt && date(visit.dischargedAt) === date(new Date())).length,
      pendingDiagnostics: count(visits, ['waiting_diagnostics']),
      avgWaitMins: waits.length ? Math.round(waits.reduce((a, b) => a + b, 0) / waits.length) : null,
      dailyPatientCounts, staffCount: staff.length,
      activePriorityPatient: first ? { tokenNumber: first.tokenNumber, mrnNumber: first.patient.mrnNumber,
        doctorName: first.doctor.fullName, roomNumber: first.doctor.roomNumber, priority: first.priority,
        currentStage: first.currentStage, trackingToken: first.trackingToken } : null,
      onDutyDoctors: doctors.map(({ id, fullName, department, roomNumber }) => ({ id, fullName, department, roomNumber })),
      departmentWiseFlow: groups.map(department => {
        const rows = visits.filter(visit => visit.doctor.department === department);
        return { department: department ?? 'Unassigned', waiting: count(rows, ['waiting_opd']), consultation: count(rows, ['in_consultation']),
          diagnostics: count(rows, ['waiting_diagnostics']), ready: count(rows, ['results_ready']), billing: count(rows, ['pending_billing']),
          discharged: count(rows, ['discharged']), doctors: doctors.filter(doctor => doctor.department === department).length };
      }),
    };
  }
}

