import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { jsonColumnType, dateColumnType } from '../../../common/utils/column-types';
import { DateTransformer } from '../../../common/transformers/date.transformer';
import { Session } from '../../session/entities/session.entity';

/** One uploaded CSV, including summary counts and the headers as supplied by the operator. */
@Index('IDX_lead_imports_session_created', ['sessionId', 'createdAt'])
@Index('IDX_lead_imports_session_client_key', ['sessionId', 'clientImportKey'], { unique: true })
@Entity('lead_imports')
export class LeadImport {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  sessionId: string;

  @ManyToOne(() => Session, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sessionId' })
  session: Session;

  /** Makes a retry of the same browser upload idempotent. */
  @Column({ type: 'varchar', length: 80 })
  clientImportKey: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  sourceName: string | null;

  @Column({ type: jsonColumnType() })
  headers: string[];

  @Column({ type: 'varchar', length: 120, nullable: true })
  phoneColumnKey: string | null;

  @Column({ type: 'varchar', length: 4, nullable: true })
  defaultCountryCode: string | null;

  @Column({ type: 'integer', default: 0 })
  totalRows: number;

  @Column({ type: 'integer', default: 0 })
  newRows: number;

  @Column({ type: 'integer', default: 0 })
  duplicateRows: number;

  /** Rows are still logged when no usable phone can be derived, but cannot be deduplicated. */
  @Column({ type: 'integer', default: 0 })
  noPhoneRows: number;

  @CreateDateColumn({ type: dateColumnType(), transformer: DateTransformer })
  createdAt: Date;
}

/** Canonical lead identity. A normalized phone number is deliberately global across imports. */
@Index('IDX_lead_profiles_normalized_phone', ['normalizedPhone'], { unique: true })
@Entity('lead_profiles')
export class LeadProfile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 20 })
  normalizedPhone: string;

  /** Latest non-empty value known for every dynamic CSV header. */
  @Column({ type: jsonColumnType(), default: '{}' })
  latestFields: Record<string, string>;

  @Column({ type: dateColumnType(), transformer: DateTransformer })
  firstImportedAt: Date;

  @Column({ type: dateColumnType(), transformer: DateTransformer })
  lastImportedAt: Date;

  @Column({ type: 'integer', default: 1 })
  importCount: number;

  @UpdateDateColumn({ type: dateColumnType(), transformer: DateTransformer })
  updatedAt: Date;
}

/** Immutable source row retained for audit, re-import review, and later follow-up workflows. */
@Index('IDX_lead_import_rows_import_row', ['importId', 'sourceRowNumber'])
@Index('IDX_lead_import_rows_phone', ['normalizedPhone'])
@Entity('lead_import_rows')
export class LeadImportRow {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  importId: string;

  @ManyToOne(() => LeadImport, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'importId' })
  leadImport: LeadImport;

  @Column({ type: 'uuid' })
  sessionId: string;

  @Column({ type: 'integer' })
  sourceRowNumber: number;

  @Column({ type: 'varchar', length: 80, nullable: true })
  rawPhone: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  normalizedPhone: string | null;

  /** Every supplied header is retained, including empty values. */
  @Column({ type: jsonColumnType() })
  fields: Record<string, string>;

  @Column({ type: 'boolean', default: false })
  isDuplicate: boolean;

  @Column({ type: 'uuid', nullable: true })
  leadId: string | null;

  @Column({ type: 'uuid', nullable: true })
  duplicateLeadId: string | null;

  @CreateDateColumn({ type: dateColumnType(), transformer: DateTransformer })
  createdAt: Date;
}
