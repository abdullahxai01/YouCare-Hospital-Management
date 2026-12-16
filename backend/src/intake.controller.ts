import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { IsIn, IsISO8601, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';
import { CheckinDto } from './dto/checkin.dto.js';
import { AuthGuard } from './guards/auth.guard.js';
import type { StaffRequest } from './guards/auth.guard.js';
import { Roles, RolesGuard } from './guards/roles.guard.js';
import { HospitalService } from './hospital.service.js';

class DutyDto {
  @IsIn(['on_duty', 'on_break', 'off_duty'])
  dutyStatus: string;
}

class AppointmentFilters {
  @IsOptional() @IsUUID()
  doctorId?: string;

  @IsOptional() @IsISO8601({ strict: true })
  date?: string;

  @IsOptional() @IsIn(['scheduled', 'waiting_opd', 'in_consultation', 'waiting_diagnostics', 'results_ready', 'pending_billing', 'discharged', 'cancelled'])
  status?: string;
}

class RescheduleDto {
  @IsISO8601({ strict: true })
  appointmentSlot: string;
}

class ConsultationDto {
  @IsString() @Matches(/\S/) @MaxLength(12000)
  clinicalNotes: string;

  @IsString() @MaxLength(12000)
  prescription: string;
}

@Controller()
@UseGuards(AuthGuard, RolesGuard)
export class IntakeController {
  constructor(private readonly hospital: HospitalService) {}

  @Get('doctors')
  @Roles('admin', 'receptionist', 'doctor')
  doctors() {
    return this.hospital.doctors();
  }

  @Get('visits/queue')
  @Roles('admin', 'receptionist', 'doctor')
  queue(@Req() request: StaffRequest) {
    return this.hospital.queue(request.user);
  }

  @Patch('visits/:id/call')
  @Roles('admin', 'doctor')
  call(@Param('id', ParseUUIDPipe) visitId: string, @Req() request: StaffRequest) {
    return this.hospital.callPatient(request.user, { visitId });
  }

  @Post('doctors/:id/call-next')
  @Roles('admin', 'doctor')
  callNext(@Param('id', ParseUUIDPipe) doctorId: string, @Req() request: StaffRequest) {
    return this.hospital.callPatient(request.user, { doctorId });
  }

  @Patch('visits/:id/discharge')
  @Roles('admin', 'doctor')
  completeConsultation(@Param('id', ParseUUIDPipe) id: string, @Body() body: ConsultationDto, @Req() request: StaffRequest) {
    return this.hospital.completeConsultation(id, request.user, body.clinicalNotes, body.prescription);
  }

  @Patch('doctors/:id/duty')
  @Roles('admin', 'doctor')
  duty(@Param('id', ParseUUIDPipe) id: string, @Body() body: DutyDto, @Req() request: StaffRequest) {
    return this.hospital.setDuty(id, body.dutyStatus, request.user);
  }

  @Get('visits/appointments')
  @Roles('admin', 'receptionist')
  appointments(@Query() filters: AppointmentFilters) {
    return this.hospital.appointments(filters.doctorId, filters.date, filters.status);
  }

  @Patch('visits/:id/activate')
  @Roles('admin', 'receptionist')
  activate(@Param('id', ParseUUIDPipe) id: string) {
    return this.hospital.changeAppointment(id, 'activate');
  }

  @Patch('visits/:id/cancel')
  @Roles('admin', 'receptionist')
  cancel(@Param('id', ParseUUIDPipe) id: string) {
    return this.hospital.changeAppointment(id, 'cancel');
  }

  @Patch('visits/:id/reschedule')
  @Roles('admin', 'receptionist')
  reschedule(@Param('id', ParseUUIDPipe) id: string, @Body() body: RescheduleDto) {
    return this.hospital.changeAppointment(id, 'reschedule', body.appointmentSlot);
  }

  @Get('patients/search')
  @Roles('admin', 'receptionist')
  search(@Query('query') query?: string) {
    return this.hospital.searchPatients(query);
  }

  @Post('visits/checkin')
  @Roles('admin', 'receptionist')
  checkin(@Body() dto: CheckinDto) {
    return this.hospital.checkin(dto);
  }
}
