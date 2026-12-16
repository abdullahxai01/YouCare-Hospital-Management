import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { User, Visit } from './entities/hospital.entities.js';
import { Observation, PredictionService } from './prediction.service.js';

const dayMs = 86400000;
const offset = 5 * 3600000;
const day = (date: Date) => Math.floor((date.getTime() + offset) / dayMs);
const priorities = ['emergency', 'priority', 'appointment', 'walk_in'];
const rank = (visit: Visit) => visit.currentStage === 'results_ready' ? -1 : priorities.indexOf(visit.priority);
const arrival = (visit: Visit) => visit.checkedInAt?.getTime() ?? Infinity;
const eligible = (visit: Visit) => ['waiting_opd', 'results_ready'].includes(visit.currentStage);
const average = (values: number[]) => values.reduce((sum, n) => sum + n, 0) / values.length;
const duration = (rows: Visit[]) => rows.filter(v => v.consultationCompletedAt && v.totalConsultationMinutes > 0).map(v => v.totalConsultationMinutes);
const trend = (a: Visit, b: Visit) => rank(a) - rank(b) || arrival(a) - arrival(b) || a.id.localeCompare(b.id);

@Injectable()
export class ForecastService {
  constructor(private readonly db: DataSource, private readonly regression: PredictionService) {}

  private model(rows: Observation[], minimum: number) {
    const split = Math.floor(rows.length * 0.8);
    const canEvaluate = split >= minimum && split < rows.length;
    const training = canEvaluate ? rows.slice(0, split) : rows;
    const model = training.length >= minimum ? this.regression.fit(training) : null;
    if (!model || model.method !== 'linear_regression') return null;
    const mae = canEvaluate ? average(rows.slice(split).map(row => Math.abs(row.output - model.predict(row.input)))) : null;
    return { predict: model.predict, mae: mae === null ? null : Number(mae.toFixed(2)) };
  }

  async records() {
    return this.db.getRepository(Visit).find({ loadEagerRelations: false, relations: { doctor: true } });
  }

  waiting(visit: Visit, rows: Visit[]) {
    const peers = rows.filter(v => v.doctor.id === visit.doctor.id);
    const department = rows.filter(v => v.doctor.department === visit.doctor.department);
    const valid = (v: Visit) => v.currentStage !== 'cancelled' && !!v.checkedInAt && !!v.calledAt && !!v.consultationCompletedAt && v.calledAt >= v.checkedInAt;
    const observations = (group: Visit[]) => group.filter(valid).sort((a, b) => arrival(a) - arrival(b)).map(target => ({
      input: peersAhead(rows, target),
      output: (target.calledAt!.getTime() - arrival(target)) / 60000,
    }));
    const doctorHistory = observations(peers);
    const departmentHistory = observations(department);
    const doctorModel = this.model(doctorHistory, 10);
    const model = doctorModel ?? this.model(departmentHistory, 10);
    const peopleAhead = eligible(visit) ? peers.filter(v => v.id !== visit.id && eligible(v) && trend(v, visit) < 0).length : 0;
    const durations = duration(peers);
    const fallback = durations.length ? durations : duration(department);
    const minutes = fallback.length ? average(fallback) : 12;
    const active = peers.find(v => v.currentStage === 'in_consultation' && v.consultationStartedAt);
    const remaining = active ? Math.max(0, minutes - (Date.now() - active.consultationStartedAt!.getTime()) / 60000) : 0;
    const estimate = model?.predict(peopleAhead) ?? peopleAhead * minutes + remaining;
    return {
      visitId: visit.id, peopleAhead, averageConsultationMinutes: Number(minutes.toFixed(1)),
      predictedWaitingMinutes: eligible(visit) ? Math.max(0, Math.round(estimate)) : null,
      predictionMethod: !eligible(visit) ? 'not_waiting' : model ? 'linear_regression' : fallback.length ? 'historical_average' : 'default_estimate',
      historicalSampleCount: doctorModel ? doctorHistory.length : departmentHistory.length,
      meanAbsoluteError: model?.mae ?? null,
    };
  }

  async demand() {
    const [rows, doctors] = await Promise.all([this.records(), this.db.getRepository(User).findBy({ role: 'doctor' })]);
    const today = day(new Date());
    const arrivals = rows.filter(v => v.checkedInAt && day(v.checkedInAt) < today && v.currentStage !== 'cancelled');
    const departments = [...new Set(doctors.map(doctor => doctor.department ?? 'Unassigned'))];
    return [null, ...departments].flatMap(department => {
      const group = arrivals.filter(v => department === null || (v.doctor.department ?? 'Unassigned') === department);
      const days = new Map<number, number>();
      const hours = new Map<number, number>();
      for (const visit of group) {
        const date = day(visit.checkedInAt!);
        const hour = new Date(arrival(visit) + offset).getUTCHours();
        days.set(date, (days.get(date) ?? 0) + 1);
        hours.set(hour, (hours.get(hour) ?? 0) + 1);
      }
      const start = days.size ? Math.min(...days.keys()) : today;
      const history = Array.from({ length: today - start }, (_, index) => ({ input: index, output: days.get(start + index) ?? 0 }));
      const model = this.model(history, 14);
      const recent = history.slice(-7).map(row => row.output);
      const availableDoctors = doctors.filter(d => d.dutyStatus === 'on_duty' && (department === null || (d.department ?? 'Unassigned') === department)).length;
      const durations = duration(group);
      const configured = Number(process.env.DEMO_WORKING_HOURS ?? 8);
      const capacity = Math.floor(availableDoctors * (Number.isFinite(configured) && configured > 0 ? configured : 8) * 60 / (durations.length ? average(durations) : 12));
      const peakHours = [...hours].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 3).map(([hour]) => String(hour).padStart(2, '0') + ':00');
      return Array.from({ length: 7 }, (_, index) => {
        const nextDay = today + index + 1;
        const estimate = model?.predict(nextDay - start) ?? (recent.length ? average(recent) : null);
        const predictedPatients = estimate === null ? null : Math.max(0, Math.round(estimate));
        return {
          date: new Date(nextDay * dayMs).toISOString().slice(0, 10), department: department ?? 'Overall', predictedPatients,
          peakHours, availableDoctors, capacity, historicalSampleCount: history.length, meanAbsoluteError: model?.mae ?? null,
          predictionMethod: model ? 'linear_regression' : recent.length ? 'moving_average' : 'insufficient_data',
          alert: !availableDoctors ? 'No Doctor Available' : predictedPatients === null ? 'Insufficient Historical Data' :
            predictedPatients > capacity ? 'High Demand' : predictedPatients >= capacity * 0.8 ? 'Moderate Demand' : 'Normal Demand',
        };
      });
    });
  }
}

function peersAhead(rows: Visit[], target: Visit) {
  const time = arrival(target);
  // Cancellation time is not stored. Avoid using the eventual stage to reconstruct an earlier queue.
  return rows.filter(v => v.id !== target.id && v.doctor.id === target.doctor.id &&
    arrival(v) <= time && (v.calledAt?.getTime() ?? Infinity) > time &&
    (priorities.indexOf(v.priority) < priorities.indexOf(target.priority) ||
      (v.priority === target.priority && arrival(v) < time))).length;
}

