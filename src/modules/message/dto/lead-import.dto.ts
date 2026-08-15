import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class LeadImportRowDto {
  @ApiProperty({ description: 'Values keyed by the CSV headers. Empty strings are retained.' })
  @IsObject()
  fields: Record<string, unknown>;
}

export class CreateLeadImportDto {
  @ApiProperty({ description: 'Browser-generated key used to make upload retries idempotent' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  clientImportKey: string;

  @ApiPropertyOptional({ description: 'Original CSV filename or a human-readable import source' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  sourceName?: string;

  @ApiProperty({ type: [String], description: 'CSV headers in source order. Dynamic headers are supported.' })
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  headers: string[];

  @ApiPropertyOptional({ description: 'Header selected as the phone/WhatsApp number field' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  phoneColumnKey?: string;

  @ApiPropertyOptional({ description: 'Country code used when a phone contains only a local 10-digit number', example: '91' })
  @IsOptional()
  @IsString()
  @MaxLength(4)
  defaultCountryCode?: string;

  @ApiProperty({ type: [LeadImportRowDto], description: 'CSV rows. Maximum 500 rows per import.' })
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => LeadImportRowDto)
  rows: LeadImportRowDto[];
}
