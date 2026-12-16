import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { DiagnosticOrder, Invoice, User, Visit } from './entities/hospital.entities.js';

export const catalog = [
  { id: 'cbc', testName: 'CBC Blood Panel', category: 'pathology', price: 1200 },
  { id: 'lipid-liver', testName: 'Lipid & Liver Profile', category: 'pathology', price: 2500 },
  { id: 'chest-xray', testName: 'Chest X-Ray Digital', category: 'radiology', price: 1800 },
  { id: 'brain-mri', testName: 'MRI Brain Contrast', category: 'radiology', price: 12000 },
];

@Injectable()
export class DiagnosticsService {
  constructor(private readonly db: DataSource) {}

  order(id: string, actor: User, input: { testIds: string[]; clinicalNotes: string; prescription: string }) {
    const tests = catalog.filter(test => input.testIds.includes(test.id));
    if (tests.length !== input.testIds.length || !tests.length) throw new BadRequestException('Select distinct catalog tests');
    return this.db.transaction(async manager => {
      await manager.query('SELECT pg_advisory_xact_lock(421101)');
      const visits = manager.getRepository(Visit);
      const visit = await visits.findOneBy({ id });
      if (!visit) throw new NotFoundException('Visit not found');
      if (actor.role !== 'admin' && visit.doctor.id !== actor.id) throw new ForbiddenException();
      if (visit.currentStage !== 'in_consultation' || !visit.consultationStartedAt || visit.invoice?.paymentStatus !== 'unpaid') {
        throw new ConflictException('An active consultation and unpaid invoice are required');
      }
      if (tests.some(test => visit.diagnosticOrders.some(order => order.testName === test.testName))) {
        throw new ConflictException('A selected test was already ordered for this visit');
      }
      const orders = manager.getRepository(DiagnosticOrder);
      await orders.save(tests.map(({ testName, category, price }) => orders.create({ visit, testName, category, price: price.toFixed(2) })));
      const items = [...visit.invoice.items, ...tests.map(test => ({ description: test.testName, amount: test.price }))];
      const subtotal = items.reduce((cents, item) => cents + Math.round(item.amount * 100), 0);
      const totalAmount = subtotal - Math.round(Number(visit.invoice.discount) * 100);
      await manager.getRepository(Invoice).update(visit.invoice.id, {
        items, subtotal: (subtotal / 100).toFixed(2), totalAmount: (totalAmount / 100).toFixed(2),
      });
      const elapsed = Math.max(0, Math.round((Date.now() - visit.consultationStartedAt.getTime()) / 60000));
      await visits.update(id, {
        currentStage: 'waiting_diagnostics', consultationStartedAt: null,
        clinicalNotes: input.clinicalNotes.trim(), prescription: input.prescription.trim(),
        totalConsultationMinutes: visit.totalConsultationMinutes + elapsed,
      });
      return visits.findOneByOrFail({ id });
    });
  }

  async worklist() {
    const orders = await this.db.getRepository(DiagnosticOrder).find({
      relations: { visit: { patient: true, doctor: true } }, order: { orderedAt: 'ASC' }, loadEagerRelations: false,
    });
    return orders.map(({ visit, ...order }) => ({
      ...order, tokenNumber: visit.tokenNumber, patientName: visit.patient.fullName, doctorName: visit.doctor.fullName,
    }));
  }

  update(id: string, status: string, reportText?: string) {
    return this.db.transaction(async manager => {
      await manager.query('SELECT pg_advisory_xact_lock(421101)');
      const orders = manager.getRepository(DiagnosticOrder);
      const order = await orders.findOne({ where: { id }, relations: { visit: true }, loadEagerRelations: false });
      if (!order) throw new NotFoundException('Diagnostic order not found');
      if (order.visit.currentStage !== 'waiting_diagnostics' || order.status === 'completed') throw new ConflictException('Order is no longer active');
      if (status === 'sample_collected') {
        if (order.category !== 'pathology' || order.status !== 'ordered') throw new ConflictException('Sample collection is unavailable for this order');
        await orders.update(id, { status, sampleCollectedAt: new Date() });
      } else {
        if (order.category === 'pathology' && order.status !== 'sample_collected') throw new ConflictException('Collect the pathology sample first');
        const report = reportText?.trim();
        if (!report) throw new BadRequestException('Enter diagnostic results');
        await orders.update(id, { status, reportText: report, completedAt: new Date() });
        if (!await orders.createQueryBuilder('diagnostic').where('diagnostic.visitId = :id', { id: order.visit.id })
          .andWhere("diagnostic.status <> 'completed'").getExists()) {
          await manager.getRepository(Visit).update(order.visit.id, { currentStage: 'results_ready' });
        }
      }
      return orders.findOneByOrFail({ id });
    });
  }
}

