import { Controller, ForbiddenException, Get, NotFoundException, Param } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { Visit } from './entities/hospital.entities.js';
import { ForecastService } from './forecast.service.js';

const eligible = ['waiting_opd', 'results_ready'];
const order = ['emergency', 'priority', 'appointment', 'walk_in'];
const rank = (visit: Visit) => visit.currentStage === 'results_ready' ? -1 : order.indexOf(visit.priority);
const sort = (a: Visit, b: Visit) => rank(a) - rank(b) ||
  (a.checkedInAt?.getTime() ?? a.createdAt.getTime()) - (b.checkedInAt?.getTime() ?? b.createdAt.getTime());

@Controller()
export class DisplayController {
  constructor(private readonly db: DataSource, private readonly forecast: ForecastService) {}

  @Get('display')
  async display() {
    const visits = await this.db.getRepository(Visit).findBy({ currentStage: In([...eligible, 'in_consultation']) });
    const summary = (visit: Visit) => ({ tokenNumber: visit.tokenNumber, roomNumber: visit.doctor.roomNumber, department: visit.doctor.department });
    return {
      nowServing: visits.filter(visit => visit.currentStage === 'in_consultation')
        .sort((a, b) => (b.consultationStartedAt?.getTime() ?? 0) - (a.consultationStartedAt?.getTime() ?? 0)).map(summary),
      upNext: visits.filter(visit => eligible.includes(visit.currentStage)).sort(sort).slice(0, 10).map(summary),
    };
  }

  @Get('track/:trackingToken')
  async track(@Param('trackingToken') token: string) {
    const visit = await this.findTracked(token);
    const prediction = this.forecast.waiting(visit, await this.forecast.records());
    return {
      tokenNumber: visit.tokenNumber, doctorName: visit.doctor.fullName, roomNumber: visit.doctor.roomNumber,
      currentStage: visit.currentStage, appointmentSlot: visit.appointmentSlot, peopleAhead: prediction.peopleAhead,
      estimatedWaitingMinutes: prediction.predictedWaitingMinutes, predictionMethod: prediction.predictionMethod,
      historicalSampleCount: prediction.historicalSampleCount, meanAbsoluteError: prediction.meanAbsoluteError,
      paymentStatus: visit.invoice?.paymentStatus ?? 'unpaid', hasDiagnostics: visit.diagnosticOrders.length > 0,
    };
  }

  @Get('track/:trackingToken/reports')
  async reports(@Param('trackingToken') token: string) {
    const visit = await this.findTracked(token);
    if (visit.invoice?.paymentStatus !== 'paid') throw new ForbiddenException('Pay the bill to unlock reports');
    return visit.diagnosticOrders.filter(order => order.status === 'completed').map(({ testName, category, reportText, completedAt }) =>
      ({ testName, category, reportText, completedAt }));
  }

  private async findTracked(token: string) {
    const visit = await this.db.getRepository(Visit).findOneBy({ trackingToken: token });
    if (!visit) throw new NotFoundException('Tracking link not found');
    return visit;
  }
}

