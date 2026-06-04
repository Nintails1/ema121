/**
 * types
 *
 * Domain-level TypeScript interfaces used by the roster app. These types
 * represent the core entities (User, Contubernium, Century, Watch, Duty,
 * Task) and the `Assignment` shape used across the UI and API.
 *
 * Intent:
 * - Provide a single place to keep shared domain types so components,
 *   services and hooks can interoperate with type safety.
 *
 * Considerations:
 * - These interfaces are intentionally lightweight and map closely to the
 *   JSON structures returned by the server. Enriched fields on `Assignment`
 *   (e.g. `assigneeLabel`, `label`) are meant for UI consumption and may be
 *   absent on raw API responses.
 *
 * @packageDocumentation
 */

import { PickerBoxItem } from "components/PickerBox";

// Domain interfaces for roster app
export interface Task extends PickerBoxItem { id: string; name: string; scale?: string }

export interface Duty extends PickerBoxItem { id: string; name: string }

export interface Watch extends PickerBoxItem{ id: string; name: string; startHour: string; endHour: string }

export interface Century extends PickerBoxItem{ id: string; name: string }

export interface Contubernium extends PickerBoxItem { id: string; name: string; centuryId?: string }

export interface Cohort extends PickerBoxItem { id: string; name: string }

export interface User extends PickerBoxItem { id: string; name: string; roleId: string; contuberniumId?: string; centuryId: string }

export interface Assignment {
  id: string;
  date?: string;
  taskId?: string;
  watchId?: string;
  dutyId?: string;
  userId?: string;
  contuberniumId?: string;
  centuryId?: string;
  cohortId?: string;
  originCenturyId?: string;
  // enriched fields
  assigneeUserName?: string;
  assigneeContuberniumName?: string;
  assigneeCenturyName?: string;
  assigneeCohortName?: string;
  label?: string;
  assigneeLabel?: string;
  watchLabel?: string;
}

export interface RosterForCentury {
  contubernia: Contubernium[];
  centuries: Century[];
  users: User[];
  tasks: Task[];
  watches?: Watch[];
  cohort?: Cohort | null;
}

export type Role = 'PREFECT' | 'CENTURION' | 'LEGIONARY' ;

