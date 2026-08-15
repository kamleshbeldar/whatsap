import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { SessionService } from '../session/session.service';
import { CreateLeadImportDto } from './dto/lead-import.dto';
import { LeadImport, LeadImportRow, LeadProfile } from './entities/lead-import.entity';

const PHONE_HEADER_PATTERN = /^(phone|phone_number|mobile|mobile_number|number|whatsapp|whatsapp_number|contact|contact_number)$/i;

function valueToString(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return JSON.stringify(value);
}

function mergePresentFields(previous: Record<string, string>, incoming: Record<string, string>): Record<string, string> {
  const merged = { ...previous };
  for (const [key, value] of Object.entries(incoming)) {
    if (value.trim()) merged[key] = value;
  }
  return merged;
}

/** Normalizes common local/international CSV phone formats without guessing an invalid number. */
export function normalizeLeadPhone(value: unknown, defaultCountryCode?: string): string | null {
  let digits = valueToString(value).replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  const countryCode = (defaultCountryCode ?? '').replace(/\D/g, '');

  // An Indian/local 10-digit number needs its configured country prefix for duplicate matching.
  if (digits.length === 10 && countryCode) digits = `${countryCode}${digits}`;
  if (digits.length < 7 || digits.length > 15) return null;
  return digits;
}

function resolvePhoneValue(fields: Record<string, string>, selectedColumn?: string): string {
  if (selectedColumn && selectedColumn in fields) return fields[selectedColumn];

  const discovered = Object.entries(fields).find(([header, value]) => PHONE_HEADER_PATTERN.test(header.trim()) && value.trim());
  return discovered?.[1] ?? '';
}

function normalizeHeaders(headers: string[]): string[] {
  const used = new Set<string>();
  return headers.map((header, index) => {
    const base = header.trim() || `column_${index + 1}`;
    let key = base;
    let duplicateIndex = 2;
    while (used.has(key)) {
      key = `${base}_${duplicateIndex}`;
      duplicateIndex += 1;
    }
    used.add(key);
    return key;
  });
}

export interface LeadImportSummary {
  id: string;
  sourceName: string | null;
  headers: string[];
  phoneColumnKey: string | null;
  totalRows: number;
  newRows: number;
  duplicateRows: number;
  noPhoneRows: number;
  createdAt: Date;
}

@Injectable()
export class LeadImportService {
  constructor(
    @InjectDataSource('data') private readonly dataSource: DataSource,
    @InjectRepository(LeadImport, 'data') private readonly importRepository: Repository<LeadImport>,
    private readonly sessionService: SessionService,
  ) {}

  async create(sessionId: string, dto: CreateLeadImportDto): Promise<LeadImportSummary> {
    await this.sessionService.findOne(sessionId);
    if (dto.rows.length === 0) throw new BadRequestException('The CSV has no data rows to import');

    const headers = normalizeHeaders(dto.headers);
    if (headers.length === 0) throw new BadRequestException('The CSV must contain at least one header');
    const selectedPhoneColumn = dto.phoneColumnKey && headers.includes(dto.phoneColumnKey) ? dto.phoneColumnKey : undefined;

    return this.dataSource.transaction(async manager => {
      const imports = manager.getRepository(LeadImport);
      const existing = await imports.findOne({ where: { sessionId, clientImportKey: dto.clientImportKey } });
      if (existing) return this.toSummary(existing);

      const leadImport = await imports.save(
        imports.create({
          sessionId,
          clientImportKey: dto.clientImportKey,
          sourceName: dto.sourceName?.trim() || null,
          headers,
          phoneColumnKey: selectedPhoneColumn ?? null,
          defaultCountryCode: dto.defaultCountryCode?.replace(/\D/g, '') || null,
          totalRows: dto.rows.length,
          newRows: 0,
          duplicateRows: 0,
          noPhoneRows: 0,
          createdAt: new Date(),
        }),
      );

      let newRows = 0;
      let duplicateRows = 0;
      let noPhoneRows = 0;
      for (const [index, row] of dto.rows.entries()) {
        const fields = this.toStoredFields(headers, row.fields);
        const rawPhone = resolvePhoneValue(fields, selectedPhoneColumn);
        const normalizedPhone = normalizeLeadPhone(rawPhone, leadImport.defaultCountryCode ?? undefined);
        const result = await this.saveRow(manager, leadImport, index + 2, fields, rawPhone, normalizedPhone);
        if (result === 'new') newRows += 1;
        if (result === 'duplicate') duplicateRows += 1;
        if (result === 'no_phone') noPhoneRows += 1;
      }

      leadImport.newRows = newRows;
      leadImport.duplicateRows = duplicateRows;
      leadImport.noPhoneRows = noPhoneRows;
      await imports.save(leadImport);
      return this.toSummary(leadImport);
    });
  }

  async list(sessionId: string): Promise<LeadImportSummary[]> {
    await this.sessionService.findOne(sessionId);
    const imports = await this.importRepository.find({
      where: { sessionId },
      order: { createdAt: 'DESC' },
      take: 30,
    });
    return imports.map(item => this.toSummary(item));
  }

  async get(sessionId: string, importId: string) {
    await this.sessionService.findOne(sessionId);
    const leadImport = await this.importRepository.findOne({ where: { id: importId, sessionId } });
    if (!leadImport) throw new NotFoundException(`Lead import '${importId}' not found`);

    const rows = await this.dataSource.getRepository(LeadImportRow).find({
      where: { importId: leadImport.id },
      order: { sourceRowNumber: 'ASC' },
    });
    return {
      ...this.toSummary(leadImport),
      defaultCountryCode: leadImport.defaultCountryCode,
      rows: rows.map(row => ({
        sourceRowNumber: row.sourceRowNumber,
        fields: row.fields,
        rawPhone: row.rawPhone,
        normalizedPhone: row.normalizedPhone,
        isDuplicate: row.isDuplicate,
        leadId: row.leadId,
        duplicateLeadId: row.duplicateLeadId,
      })),
    };
  }

  private async saveRow(
    manager: EntityManager,
    leadImport: LeadImport,
    sourceRowNumber: number,
    fields: Record<string, string>,
    rawPhone: string,
    normalizedPhone: string | null,
  ): Promise<'new' | 'duplicate' | 'no_phone'> {
    const rowRepository = manager.getRepository(LeadImportRow);
    if (!normalizedPhone) {
      await rowRepository.save(
        rowRepository.create({
          importId: leadImport.id,
          sessionId: leadImport.sessionId,
          sourceRowNumber,
          rawPhone: rawPhone || null,
          normalizedPhone: null,
          fields,
          isDuplicate: false,
          leadId: null,
          duplicateLeadId: null,
          createdAt: new Date(),
        }),
      );
      return 'no_phone';
    }

    const profileRepository = manager.getRepository(LeadProfile);
    let profile = await profileRepository.findOne({ where: { normalizedPhone } });
    const isDuplicate = !!profile;
    if (profile) {
      profile.latestFields = mergePresentFields(profile.latestFields || {}, fields);
      profile.lastImportedAt = new Date();
      profile.importCount += 1;
      await profileRepository.save(profile);
    } else {
      profile = await profileRepository.save(
        profileRepository.create({
          normalizedPhone,
          latestFields: mergePresentFields({}, fields),
          firstImportedAt: new Date(),
          lastImportedAt: new Date(),
          importCount: 1,
          updatedAt: new Date(),
        }),
      );
    }

    await rowRepository.save(
      rowRepository.create({
        importId: leadImport.id,
        sessionId: leadImport.sessionId,
        sourceRowNumber,
        rawPhone: rawPhone || null,
        normalizedPhone,
        fields,
        isDuplicate,
        leadId: profile.id,
        duplicateLeadId: isDuplicate ? profile.id : null,
        createdAt: new Date(),
      }),
    );
    return isDuplicate ? 'duplicate' : 'new';
  }

  private toStoredFields(headers: string[], rawFields: Record<string, unknown>): Record<string, string> {
    return headers.reduce<Record<string, string>>((fields, header) => {
      fields[header] = valueToString(rawFields[header]);
      return fields;
    }, {});
  }

  private toSummary(leadImport: LeadImport): LeadImportSummary {
    return {
      id: leadImport.id,
      sourceName: leadImport.sourceName,
      headers: leadImport.headers,
      phoneColumnKey: leadImport.phoneColumnKey,
      totalRows: leadImport.totalRows,
      newRows: leadImport.newRows,
      duplicateRows: leadImport.duplicateRows,
      noPhoneRows: leadImport.noPhoneRows,
      createdAt: leadImport.createdAt,
    };
  }
}
