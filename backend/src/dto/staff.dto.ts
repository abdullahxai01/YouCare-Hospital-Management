import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsNumber, IsString, Length, Max, Min, ValidateIf } from 'class-validator';

const trim = Transform(({ value }) => typeof value === 'string' ? value.trim() : value);

export class RegisterStaffDto {
  @trim @IsString() @Length(1, 120)
  fullName: string;

  @trim @IsEmail()
  email: string;

  @IsString() @Length(8, 128)
  password: string;

  @IsIn(['doctor', 'receptionist', 'lab_tech', 'billing_clerk'])
  role: string;

  @trim @IsString() @Length(1, 120)
  department: string;

  @ValidateIf((staff, value) => staff.role === 'doctor' || value !== undefined)
  @trim @IsString() @Length(1, 80)
  roomNumber?: string;

  @ValidateIf((staff, value) => staff.role === 'doctor' || value !== undefined)
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(9999999999.99)
  consultationFee?: number;
}

export class UpdateStaffDto {
  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @Length(1, 120)
  fullName?: string;

  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @Length(1, 120)
  department?: string;

  @ValidateIf((_, value) => value !== undefined)
  @trim @IsString() @Length(1, 80)
  roomNumber?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(9999999999.99)
  consultationFee?: number;
}
