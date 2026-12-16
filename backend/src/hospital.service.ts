import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { DataSource, In, Not } from 'typeorm';
import { CheckinDto } from './dto/checkin.dto.js';
import { Invoice, Patient, User, Visit } from './entities/hospital.entities.js';
import { ForecastService } from './forecast.service.js';

@Injectable()
export class HospitalService {
  constructor(private readonly database: DataSource, private readonly forecast: ForecastService) {}

  async queue(actor: User) {
    const visits = await this.database.getRepository(Visit).findBy({
      currentStage: Not(In(actor.role === 'doctor' ? ['discharged', 'cancelled', 'scheduled'] : ['discharged', 'cancelled'])),
      ...(actor.role === 'doctor' ? { doctor: { id: actor.id } } : {}),
    });
    const rows = await this.forecast.records();
    const sorted = this.sortQueue(visits).map(visit => ({
      ...visit,
      prediction: ['waiting_opd', 'results_ready'].includes(visit.currentStage) ? this.forecast.waiting(visit, rows) : null,
    }));
    if (actor.role !== 'receptionist') return sorted;
    return sorted.map(({ clinicalNotes, prescription, diagnosticOrders, invoice, ...summary }) => summary);
  }

  private sortQueue(visits: Visit[]) {
    const rank = new Map(['emergency', 'priority', 'appointment', 'walk_in'].map((priority, index) => [priority, index + 1]));
    const score = (visit: Visit) => visit.currentStage === 'results_ready' ? 0 : rank.get(visit.priority) ?? 5;
    return visits.sort((a, b) => score(a) - score(b) ||
      (a.checkedInAt?.getTime() ?? Infinity) - (b.checkedInAt?.getTime() ?? Infinity) ||
      a.createdAt.getTime() - b.createdAt.getTime());
  }

  async completeConsultation(id: string, actor: User, clinicalNotes: string, prescription: string) {
    return this.database.transaction(async manager => {
      await manager.query('SELECT pg_advisory_xact_lock(421101)');
      const visits = manager.getRepository(Visit);
      const visit = await visits.findOneBy({ id });
      if (!visit) throw new NotFoundException('Visit not found');
      if (actor.role !== 'admin' && actor.id !== visit.doctor.id) throw new ForbiddenException();
      if (visit.currentStage !== 'in_consultation' || !visit.consultationStartedAt) {
        throw new ConflictException('Patient must be in consultation');
      }
      if (visit.diagnosticOrders.some(order => order.status !== 'completed')) {
        throw new ConflictException('Diagnostic tests are still pending');
      }
      const now = new Date();
      const elapsed = Math.max(0, Math.round((now.getTime() - visit.consultationStartedAt.getTime()) / 60000));
      await visits.update(id, {
        clinicalNotes: clinicalNotes.trim(),
        prescription: prescription.trim(),
        currentStage: 'pending_billing',
        consultationStartedAt: null,
        consultationCompletedAt: now,
        totalConsultationMinutes: visit.totalConsultationMinutes + elapsed,
      });
      return visits.findOneByOrFail({ id });
    });
  }

  async callPatient(actor: User, target: { visitId: string } | { doctorId: string }) {
    return this.database.transaction(async manager => {
      await manager.query('SELECT pg_advisory_xact_lock(421101)');
      const visits = manager.getRepository(Visit);
      const specified = 'visitId' in target ? await visits.findOneBy({ id: target.visitId }) : null;
      if ('visitId' in target && !specified) throw new NotFoundException('Visit not found');
      const doctorId = 'doctorId' in target ? target.doctorId : specified!.doctor.id;
      if (actor.role !== 'admin' && actor.id !== doctorId) throw new ForbiddenException();
      const doctor = await manager.getRepository(User).findOneBy({ id: doctorId, role: 'doctor' });
      if (!doctor) throw new NotFoundException('Doctor not found');
      if (doctor.dutyStatus !== 'on_duty') throw new ConflictException('Doctor must be on duty');
      if (await visits.existsBy({ doctor: { id: doctorId }, currentStage: 'in_consultation' })) {
        throw new ConflictException('Doctor already has an active consultation');
      }
      const eligible = ['waiting_opd', 'results_ready'];
      const visit = specified ?? this.sortQueue(await visits.findBy({
        doctor: { id: doctorId }, currentStage: In(eligible),
      }))[0];
      if (!visit) throw new NotFoundException('No eligible patients in queue');
      if (!eligible.includes(visit.currentStage)) throw new ConflictException('Patient is not eligible to be called');
      const now = new Date();
      await visits.update(visit.id, { currentStage: 'in_consultation', consultationStartedAt: now, calledAt: visit.calledAt ?? now });
      return visits.findOneByOrFail({ id: visit.id });
    });
  }

  searchPatients(query?: string) {
    const value = typeof query === 'string' ? query.trim() : '';
    if (!value || value.length > 40) throw new BadRequestException('Enter an MRN or phone number');
    return this.database.getRepository(Patient).find({
      where: [{ mrnNumber: value.toUpperCase() }, { phone: value }],
      order: { fullName: 'ASC' },
    });
  }

  doctors() {
    return this.database.getRepository(User).find({ where: { role: 'doctor' }, order: { fullName: 'ASC' } });
  }

  async setDuty(id: string, dutyStatus: string, actor: User) {
    if (actor.role !== 'admin' && actor.id !== id) throw new ForbiddenException();
    return this.database.transaction(async manager => {
      await manager.query('SELECT pg_advisory_xact_lock(421101)');
      const doctors = manager.getRepository(User);
      const doctor = await doctors.findOneBy({ id, role: 'doctor' });
      if (!doctor) throw new NotFoundException('Doctor not found');
      doctor.dutyStatus = dutyStatus;
      return doctors.save(doctor);
    });
  }

  appointments(doctorId?: string, date?: string, status?: string) {
    const query = this.database.getRepository(Visit).createQueryBuilder('visit')
      .leftJoinAndSelect('visit.patient', 'patient')
      .leftJoinAndSelect('visit.doctor', 'doctor')
      .where('visit.appointmentSlot IS NOT NULL')
      .andWhere('visit.currentStage = :status', { status: status ?? 'scheduled' })
      .orderBy('visit.appointmentSlot', 'ASC');
    if (doctorId) query.andWhere('doctor.id = :doctorId', { doctorId });
    if (date) {
      const start = new Date(date + 'T00:00:00+05:00');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(start.getTime()) ||
          new Date(start.getTime() + 5 * 3600000).toISOString().slice(0, 10) !== date) {
        throw new BadRequestException('Enter a valid appointment date');
      }
      query.andWhere('visit.appointmentSlot >= :start AND visit.appointmentSlot < :end', {
        start, end: new Date(start.getTime() + 86400000),
      });
    }
    return query.getMany();
  }

  async changeAppointment(id: string, action: 'activate' | 'cancel' | 'reschedule', slot?: string) {
    return this.database.transaction(async manager => {
      await manager.query('SELECT pg_advisory_xact_lock(421101)');
      const visits = manager.getRepository(Visit);
      const visit = await visits.findOneBy({ id });
      if (!visit) throw new NotFoundException('Visit not found');
      if (action === 'cancel') {
        if (!['scheduled', 'waiting_opd'].includes(visit.currentStage) || visit.calledAt ||
            visit.consultationCompletedAt || visit.invoice?.paymentStatus === 'paid') {
          throw new ConflictException('Visit can no longer be cancelled');
        }
        await visits.update(id, { currentStage: 'cancelled' });
      } else {
        if (visit.currentStage !== 'scheduled') throw new ConflictException('Appointment is no longer scheduled');
        if (action === 'activate') {
          await visits.update(id, { currentStage: 'waiting_opd', checkedInAt: new Date() });
        } else {
          const appointmentSlot = new Date(slot ?? '');
          if (!(appointmentSlot.getTime() > Date.now())) throw new BadRequestException('Choose a future appointment time');
          await this.ensureSlotAvailable(visits, visit.doctor.id, appointmentSlot, id);
          await visits.update(id, { appointmentSlot });
        }
      }
      return visits.findOneByOrFail({ id });
    });
  }

  private async ensureSlotAvailable(visits: import('typeorm').Repository<Visit>, doctorId: string, slot: Date, exceptId?: string) {
    const query = visits.createQueryBuilder('visit')
      .innerJoin('visit.doctor', 'doctor')
      .where('doctor.id = :doctorId AND visit.appointmentSlot = :slot', { doctorId, slot })
      .andWhere("visit.currentStage <> 'cancelled'");
    if (exceptId) query.andWhere('visit.id <> :exceptId', { exceptId });
    if (await query.getExists()) throw new ConflictException('Appointment slot already booked');
  }

  async checkin(dto: CheckinDto) {
    const appointmentSlot = dto.appointmentSlot ? new Date(dto.appointmentSlot) : null;
    if (dto.priority === 'appointment') {
      if (!appointmentSlot || !(appointmentSlot.getTime() > Date.now())) {
        throw new BadRequestException('Choose a future appointment time');
      }
    } else if (appointmentSlot) {
      throw new BadRequestException('Only appointments may have a scheduled time');
    }

    return this.database.transaction(async manager => {
      // Serialize identifier allocation and slot checks across concurrent check-ins.
      await manager.query("SELECT pg_advisory_xact_lock(421101)");
      const patients = manager.getRepository(Patient);
      const visits = manager.getRepository(Visit);
      const invoices = manager.getRepository(Invoice);
      const doctor = await manager.getRepository(User).findOneBy({ id: dto.doctorId, role: 'doctor' });
      if (!doctor) throw new NotFoundException('Doctor not found');
      if (doctor.dutyStatus === 'off_duty') throw new ConflictException('Doctor is off duty');
      if (appointmentSlot) await this.ensureSlotAvailable(visits, doctor.id, appointmentSlot);

      let patient: Patient;
      if (dto.patientId) {
        const existing = await patients.findOneBy({ id: dto.patientId });
        if (!existing) throw new NotFoundException('Patient not found');
        patient = existing;
      } else {
        const prefix = 'MRN-' + new Date().getFullYear() + '-';
        const { number } = await patients.createQueryBuilder('patient')
          .select('COALESCE(MAX(CAST(SPLIT_PART(patient.mrnNumber, \'-\', 3) AS integer)), 0) + 1', 'number')
          .where("patient.mrnNumber LIKE :pattern AND patient.mrnNumber ~ '^MRN-[0-9]{4}-[0-9]+$'", { pattern: prefix + '%' })
          .getRawOne<{ number: number }>() ?? { number: 1 };
        patient = await patients.save(patients.create({
          mrnNumber: prefix + String(number).padStart(4, '0'),
          fullName: dto.fullName.trim(), age: dto.age, gender: dto.gender.trim(), phone: dto.phone,
        }));
      }

      const { number } = await visits.createQueryBuilder('visit')
        .select('COALESCE(MAX(CAST(SPLIT_PART(visit.tokenNumber, \'-\', 2) AS integer)), 100) + 1', 'number')
        .where("visit.tokenNumber ~ '^OPD-[0-9]+$'")
        .getRawOne<{ number: number }>() ?? { number: 101 };
      const visit = await visits.save(visits.create({
        patient, doctor, priority: dto.priority, appointmentSlot,
        tokenNumber: 'OPD-' + number,
        trackingToken: randomBytes(24).toString('hex'),
        currentStage: appointmentSlot ? 'scheduled' : 'waiting_opd',
        checkedInAt: appointmentSlot ? null : new Date(),
      }));
      await invoices.save(invoices.create({
        visit, invoiceNumber: 'INV-' + number,
        items: [{ description: 'Consultation', amount: Number(doctor.consultationFee) }],
        subtotal: doctor.consultationFee, totalAmount: doctor.consultationFee,
      }));
      return visits.findOneByOrFail({ id: visit.id });
    });
  }
}
