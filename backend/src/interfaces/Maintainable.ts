import { MaintenanceLogData } from '../models/types';

/**
 * Contract for fleet assets that undergo scheduled and corrective maintenance.
 * Implemented by Vehicle using composition of MaintenanceLog[].
 */
export interface Maintainable {
  scheduleMaintenance(description: string, estimatedCost: number, technician: string): MaintenanceLogData;
  completeMaintenance(notes?: string): void;
  getMaintenanceLogs(): MaintenanceLogData[];
  needsService(): boolean;
}
