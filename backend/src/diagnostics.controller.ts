import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ArrayMaxSize, ArrayNotEmpty, ArrayUnique, IsArray, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { catalog, DiagnosticsService } from './diagnostics.service.js';
import { AuthGuard, type StaffRequest } from './guards/auth.guard.js';
import { Roles, RolesGuard } from './guards/roles.guard.js';

class OrderTestsDto {
  @IsArray() @ArrayNotEmpty() @ArrayMaxSize(4) @ArrayUnique() @IsString({ each: true })
  testIds: string[];

  @IsString() @Matches(/\S/) @MaxLength(12000)
  clinicalNotes: string;

  @IsString() @MaxLength(12000)
  prescription: string;
}

class OrderStatusDto {
  @IsIn(['sample_collected', 'completed'])
  status: string;

  @IsOptional() @IsString() @MaxLength(12000)
  reportText?: string;
}

@Controller('diagnostics')
@UseGuards(AuthGuard, RolesGuard)
export class DiagnosticsController {
  constructor(private readonly diagnostics: DiagnosticsService) {}

  @Get('catalog')
  @Roles('admin', 'doctor', 'lab_tech')
  catalog() { return catalog; }

  @Post('order/:visitId')
  @Roles('admin', 'doctor')
  order(@Param('visitId', ParseUUIDPipe) id: string, @Body() input: OrderTestsDto, @Req() request: StaffRequest) {
    return this.diagnostics.order(id, request.user, input);
  }

  @Get('worklist')
  @Roles('admin', 'lab_tech')
  worklist() { return this.diagnostics.worklist(); }

  @Patch(':orderId/status')
  @Roles('admin', 'lab_tech')
  update(@Param('orderId', ParseUUIDPipe) id: string, @Body() body: OrderStatusDto) {
    return this.diagnostics.update(id, body.status, body.reportText);
  }
}

