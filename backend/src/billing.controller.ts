import { Body, ConflictException, Controller, Get, Param, ParseUUIDPipe, Patch, NotFoundException, UseGuards } from '@nestjs/common';
import { IsIn, IsNumber, Min } from 'class-validator';
import { DataSource } from 'typeorm';
import { Invoice, Visit } from './entities/hospital.entities.js';
import { AuthGuard } from './guards/auth.guard.js';
import { Roles, RolesGuard } from './guards/roles.guard.js';

class PaymentDto {
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0)
  discount: number;

  @IsIn(['cash', 'card', 'online'])
  paymentMethod: string;
}

export function billingSummary(visit: Visit) {
  return {
    id: visit.id, tokenNumber: visit.tokenNumber, currentStage: visit.currentStage,
    patient: { fullName: visit.patient.fullName, mrnNumber: visit.patient.mrnNumber },
    invoice: visit.invoice, dischargedAt: visit.dischargedAt,
  };
}

@Controller('billing')
@UseGuards(AuthGuard, RolesGuard)
@Roles('admin', 'billing_clerk')
export class BillingController {
  constructor(private readonly db: DataSource) {}

  @Get('pending')
  async pending() {
    return (await this.db.getRepository(Visit).find({ where: { currentStage: 'pending_billing' }, order: { consultationCompletedAt: 'ASC' } }))
      .filter(visit => visit.invoice?.paymentStatus === 'unpaid').map(billingSummary);
  }

  @Patch(':visitId/pay')
  pay(@Param('visitId', ParseUUIDPipe) id: string, @Body() body: PaymentDto) {
    return this.db.transaction(async manager => {
      await manager.query('SELECT pg_advisory_xact_lock(421101)');
      const visits = manager.getRepository(Visit);
      const visit = await visits.findOneBy({ id });
      if (!visit) throw new NotFoundException('Visit not found');
      if (visit.currentStage !== 'pending_billing' || !visit.consultationCompletedAt || visit.invoice?.paymentStatus !== 'unpaid') {
        throw new ConflictException('Visit does not have an invoice eligible for payment');
      }
      const subtotal = Math.round(Number(visit.invoice.subtotal) * 100);
      const discount = Math.round(body.discount * 100);
      if (discount > subtotal) throw new ConflictException('Discount exceeds subtotal');
      const now = new Date();
      await manager.getRepository(Invoice).update(visit.invoice.id, {
        discount: (discount / 100).toFixed(2), totalAmount: ((subtotal - discount) / 100).toFixed(2),
        paymentStatus: 'paid', paymentMethod: body.paymentMethod, paidAt: now,
      });
      await visits.update(id, { currentStage: 'discharged', dischargedAt: now });
      return billingSummary(await visits.findOneByOrFail({ id }));
    });
  }

  @Get(':visitId/receipt')
  async receipt(@Param('visitId', ParseUUIDPipe) id: string) {
    const visit = await this.db.getRepository(Visit).findOneBy({ id });
    if (!visit || visit.invoice?.paymentStatus !== 'paid') throw new NotFoundException('Paid receipt not found');
    return billingSummary(visit);
  }
}

