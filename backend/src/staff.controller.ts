import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterStaffDto, UpdateStaffDto } from './dto/staff.dto.js';
import { AuthGuard } from './guards/auth.guard.js';
import { Roles, RolesGuard } from './guards/roles.guard.js';

@Controller('staff')
@UseGuards(AuthGuard, RolesGuard)
@Roles('admin')
export class StaffController {
  constructor(private readonly auth: AuthService) {}

  @Get()
  list() {
    return this.auth.listStaff();
  }

  @Post('register')
  register(@Body() dto: RegisterStaffDto) {
    return this.auth.registerStaff(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateStaffDto) {
    return this.auth.updateStaff(id, dto);
  }
}
