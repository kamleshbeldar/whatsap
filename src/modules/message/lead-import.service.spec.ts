import { DataSource, EntityManager, Repository } from 'typeorm';
import { LeadImportService, normalizeLeadPhone } from './lead-import.service';
import { LeadImport, LeadImportRow, LeadProfile } from './entities/lead-import.entity';
import { SessionService } from '../session/session.service';

describe('LeadImportService', () => {
  let service: LeadImportService;
  let imports: LeadImport[];
  let profiles: LeadProfile[];
  let rows: LeadImportRow[];

  beforeEach(() => {
    imports = [];
    profiles = [];
    rows = [];

    const importRepository = {
      findOne: jest.fn(async ({ where }: { where: Partial<LeadImport> }) =>
        imports.find(item => item.sessionId === where.sessionId && item.clientImportKey === where.clientImportKey) ?? null,
      ),
      find: jest.fn(async () => imports),
      create: jest.fn((data: Partial<LeadImport>) => data as LeadImport),
      save: jest.fn(async (item: LeadImport) => {
        if (!item.id) {
          item.id = `import-${imports.length + 1}`;
          item.createdAt = new Date();
          imports.push(item);
        }
        return item;
      }),
    } as unknown as Repository<LeadImport>;

    const profileRepository = {
      findOne: jest.fn(async ({ where }: { where: { normalizedPhone: string } }) =>
        profiles.find(item => item.normalizedPhone === where.normalizedPhone) ?? null,
      ),
      create: jest.fn((data: Partial<LeadProfile>) => data as LeadProfile),
      save: jest.fn(async (item: LeadProfile) => {
        if (!item.id) {
          item.id = `lead-${profiles.length + 1}`;
          profiles.push(item);
        }
        return item;
      }),
    } as unknown as Repository<LeadProfile>;

    const rowRepository = {
      create: jest.fn((data: Partial<LeadImportRow>) => data as LeadImportRow),
      save: jest.fn(async (item: LeadImportRow) => {
        item.id = `row-${rows.length + 1}`;
        rows.push(item);
        return item;
      }),
      find: jest.fn(async () => rows),
    } as unknown as Repository<LeadImportRow>;

    const manager = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === LeadImport) return importRepository;
        if (entity === LeadProfile) return profileRepository;
        return rowRepository;
      }),
    } as unknown as EntityManager;

    const dataSource = {
      transaction: jest.fn((callback: (transactionManager: EntityManager) => unknown) => callback(manager)),
      getRepository: jest.fn(() => rowRepository),
    } as unknown as DataSource;

    const sessions = { findOne: jest.fn().mockResolvedValue({ id: 'session-1' }) } as unknown as SessionService;
    service = new LeadImportService(dataSource, importRepository, sessions);
  });

  it('normalizes an Indian local number only when a default country code is provided', () => {
    expect(normalizeLeadPhone('98765 43210', '91')).toBe('919876543210');
    expect(normalizeLeadPhone('+91 (98765) 43210', '91')).toBe('919876543210');
    expect(normalizeLeadPhone('123', '91')).toBeNull();
  });

  it('stores all rows, marks repeated phones as duplicates, and keeps non-empty lead fields', async () => {
    const result = await service.create('session-1', {
      clientImportKey: 'first-upload',
      sourceName: 'leads.csv',
      headers: ['name', 'phone', 'category'],
      phoneColumnKey: 'phone',
      defaultCountryCode: '91',
      rows: [
        { fields: { name: 'Dental Care', phone: '+91 98765 43210', category: 'Dentist' } },
        { fields: { name: '', phone: '98765-43210', category: '' } },
        { fields: { name: 'No Phone Lead', phone: '', category: 'Retail' } },
      ],
    });

    expect(result).toMatchObject({ totalRows: 3, newRows: 1, duplicateRows: 1, noPhoneRows: 1 });
    expect(rows).toHaveLength(3);
    expect(rows.map(row => row.isDuplicate)).toEqual([false, true, false]);
    expect(profiles).toHaveLength(1);
    expect(profiles[0]).toMatchObject({
      normalizedPhone: '919876543210',
      importCount: 2,
      latestFields: { name: 'Dental Care', category: 'Dentist' },
    });
  });

  it('marks a phone from an earlier import as a duplicate and makes a retry idempotent', async () => {
    const first = {
      sourceName: 'first.csv',
      headers: ['name', 'phone'],
      phoneColumnKey: 'phone',
      defaultCountryCode: '91',
      rows: [{ fields: { name: 'First Name', phone: '9876543210' } }],
    };
    await service.create('session-1', { ...first, clientImportKey: 'one' });
    const second = await service.create('session-1', {
      ...first,
      clientImportKey: 'two',
      rows: [{ fields: { name: 'Latest Name', phone: '+91 9876543210' } }],
    });
    const retried = await service.create('session-1', { ...first, clientImportKey: 'two' });

    expect(second).toMatchObject({ newRows: 0, duplicateRows: 1 });
    expect(retried.id).toBe(second.id);
    expect(rows).toHaveLength(2);
    expect(profiles[0].latestFields.name).toBe('Latest Name');
  });

  it('sets created timestamps before saving a lead import and its source rows', async () => {
    const importRepository = {
      findOne: jest.fn(async () => null),
      find: jest.fn(async () => []),
      create: jest.fn((data: Partial<LeadImport>) => data as LeadImport),
      save: jest.fn(async (item: LeadImport) => {
        if (!item.id) item.id = 'import-1';
        if (!item.createdAt) throw new Error('Lead import createdAt missing');
        return item;
      }),
    } as unknown as Repository<LeadImport>;

    const profileRepository = {
      findOne: jest.fn(async () => null),
      create: jest.fn((data: Partial<LeadProfile>) => data as LeadProfile),
      save: jest.fn(async (item: LeadProfile) => {
        if (!item.id) item.id = 'lead-1';
        if (!item.firstImportedAt || !item.lastImportedAt) throw new Error('Lead profile timestamps missing');
        return item;
      }),
    } as unknown as Repository<LeadProfile>;

    const rowRepository = {
      create: jest.fn((data: Partial<LeadImportRow>) => data as LeadImportRow),
      save: jest.fn(async (item: LeadImportRow) => {
        if (!item.createdAt) throw new Error('Lead import row createdAt missing');
        item.id = 'row-1';
        return item;
      }),
      find: jest.fn(async () => []),
    } as unknown as Repository<LeadImportRow>;

    const manager = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === LeadImport) return importRepository;
        if (entity === LeadProfile) return profileRepository;
        return rowRepository;
      }),
    } as unknown as EntityManager;

    const dataSource = {
      transaction: jest.fn((callback: (transactionManager: EntityManager) => unknown) => callback(manager)),
      getRepository: jest.fn(() => rowRepository),
    } as unknown as DataSource;

    const sessions = { findOne: jest.fn().mockResolvedValue({ id: 'session-1' }) } as unknown as SessionService;
    const repoService = new LeadImportService(dataSource, importRepository, sessions);

    await expect(
      repoService.create('session-1', {
        clientImportKey: 'ts-check',
        sourceName: 'ts.csv',
        headers: ['name', 'phone'],
        phoneColumnKey: 'phone',
        defaultCountryCode: '91',
        rows: [{ fields: { name: 'Demo', phone: '9876543210' } }],
      }),
    ).resolves.toMatchObject({ totalRows: 1, newRows: 1 });
  });
});
