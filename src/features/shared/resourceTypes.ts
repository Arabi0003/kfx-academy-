import type { ReactNode } from 'react';
import type { Filter } from '../../lib/db';
import type { Row } from '../../lib/rows';

export interface Option {
  value: string;
  label: string;
}

export type FieldType = 'text' | 'textarea' | 'number' | 'select' | 'checkbox' | 'date' | 'datetime' | 'url' | 'file' | 'relation' | 'json';

export interface RelationDef {
  table: string;
  select: string;
  value: string;
  label: (row: Row) => string;
  filters?: Filter[];
  order?: string;
}

export interface FileDef {
  bucket: string;
  isPublic: boolean;
  folder: string;
  accept: string;
}

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: Option[];
  relation?: RelationDef;
  file?: FileDef;
  hint?: string;
  placeholder?: string;
  defaultValue?: unknown;
  min?: number;
  step?: number;
  /** Cannot be changed after the record exists. */
  editLocked?: boolean;
  wide?: boolean;
}

export interface ColumnDef {
  key: string;
  label: string;
  format?: 'date' | 'datetime' | 'bool' | 'badge' | 'money' | 'text';
  render?: (row: Row) => ReactNode;
}

export interface RowAction {
  label: string;
  tone?: 'primary' | 'danger';
  confirm?: string;
  show?: (row: Row) => boolean;
  run?: (row: Row) => Promise<string | void>;
  href?: (row: Row) => string;
}

export interface FilterDef {
  name: string;
  label: string;
  options: Option[];
}

export interface ResourceConfig {
  title: string;
  subtitle?: string;
  noun: string;
  table: string;
  idColumn?: string;
  select?: string;
  columns: ColumnDef[];
  fields: FieldDef[];
  searchColumns: string[];
  order?: { column: string; ascending: boolean };
  filters?: FilterDef[];
  baseFilters?: Filter[];
  allowCreate?: boolean;
  allowEdit?: boolean;
  allowDelete?: boolean;
  createLabel?: string;
  rowActions?: RowAction[];
  beforeSave?: (values: Row, mode: 'create' | 'edit') => Row;
  csvName?: string;
  notice?: ReactNode;
  renderToolbar?: (reload: () => void) => ReactNode;
  pageSize?: number;
}
