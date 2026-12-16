import { IsIn, IsInt, IsISO8601, IsString, IsUUID, Length, Matches, Max, Min, ValidateIf } from 'class-validator';

export class CheckinDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsUUID()
  patientId?: string;

  @ValidateIf(body => !body.patientId)
  @IsString() @Matches(/\S/) @Length(1, 120)
  fullName: string;

  @ValidateIf(body => !body.patientId)
  @IsInt() @Min(0) @Max(130)
  age: number;

  @ValidateIf(body => !body.patientId)
  @IsString() @Matches(/\S/) @Length(1, 40)
  gender: string;

  @ValidateIf(body => !body.patientId)
  @Matches(/^\+?[0-9]{7,15}$/)
  phone: string;

  @IsUUID()
  doctorId: string;

  @IsIn(['emergency', 'priority', 'appointment', 'walk_in'])
  priority: string;

  @ValidateIf((body, value) => body.priority === 'appointment' || value !== undefined)
  @IsISO8601({ strict: true })
  appointmentSlot?: string;
}
