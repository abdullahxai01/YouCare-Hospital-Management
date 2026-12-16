import { Controller, ForbiddenException, Get, NotFoundException, Param, ParseUUIDPipe, Req, UseGuards } from '@nestjs/common';
import { ForecastService } from './forecast.service.js';
import { AuthGuard, type StaffRequest } from './guards/auth.guard.js';
import { Roles, RolesGuard } from './guards/roles.guard.js';

@Controller('predictions')
@UseGuards(AuthGuard, RolesGuard)
export class PredictionsController {
  constructor(private readonly forecast: ForecastService) {}

  @Get('waiting-time/:visitId')
  @Roles('admin', 'doctor', 'receptionist')
  async waiting(@Param('visitId', ParseUUIDPipe) id: string, @Req() request: StaffRequest) {
    const rows = await this.forecast.records();
    const visit = rows.find(row => row.id === id);
    if (!visit) throw new NotFoundException('Visit not found');
    if (request.user.role === 'doctor' && request.user.id !== visit.doctor.id) throw new ForbiddenException();
    return this.forecast.waiting(visit, rows);
  }

  @Get('demand')
  @Roles('admin')
  demand() { return this.forecast.demand(); }
}

