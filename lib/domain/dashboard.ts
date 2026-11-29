import type { PermissionKey } from './permissions';

export const STUCK_AFTER_DAYS = 7;

export type WidgetSize = 'normal' | 'wide';

export interface DashboardWidgetConfig {
  id: string;
  needs?: PermissionKey | PermissionKey[];
  size?: WidgetSize;
}

export const DASHBOARD_WIDGETS: DashboardWidgetConfig[] = [
  { id: 'signing_authority', needs: 'delegates.manage' },
  { id: 'my_files', size: 'wide' },
  { id: 'my_declarations', needs: 'declarations.prepare' },
  { id: 'deadlines_at_risk', needs: ['files.update', 'files.read_all'] },
  { id: 'documents_queue', needs: 'documents.read' },
  { id: 'authorisations', needs: 'authorisations.read' },
  { id: 'attention_files', needs: 'files.assign' },
  { id: 'team_workload', needs: 'files.assign' },
  { id: 'files_by_stage', needs: 'files.read_all', size: 'wide' },
  { id: 'recently_closed', needs: 'files.read_all' },
];
