export type NotificationType =
  | 'file_assigned'
  | 'document_rejected'
  | 'invitation_accepted'
  | 'roles_changed';

export interface NotificationPayload {
  assigned_by_name?: string;
  number?: string;
  document_type_name?: string;
  reason?: string;
  scope?: string;
  client_id?: string;
  client_name?: string;
  membership_id?: string;
  member_name?: string;
  email?: string;
  role_keys?: string[];
  roles?: string[];
  [key: string]: unknown;
}

export interface NotificationRecord {
  id: string;
  firm_id: string;
  user_id: string;
  type: NotificationType;
  file_id: string | null;
  payload: NotificationPayload;
  read_at: string | null;
  created_at: string;
}

export type NotificationMessageKey =
  | 'defaultColleague'
  | 'defaultDocument'
  | 'defaultMember'
  | 'documentRejectedClient'
  | 'documentRejectedClientWithReason'
  | 'documentRejectedFile'
  | 'documentRejectedFileWithReason'
  | 'fallback'
  | 'fileAssigned'
  | 'invitationAccepted'
  | 'rolesChanged';

export type NotificationTranslator = (
  key: NotificationMessageKey,
  values?: Record<string, string>,
) => string;

/**
 * Resolves the destination URL for a notification.
 */
export function getNotificationUrl(notification: NotificationRecord): string {
  const { type, file_id, payload } = notification;

  switch (type) {
    case 'file_assigned':
      return file_id ? `/files/${file_id}` : '/files';

    case 'document_rejected':
      if (payload.scope === 'client' && payload.client_id) {
        return `/clients/${payload.client_id}?tab=documents`;
      }
      if (file_id) {
        return `/files/${file_id}?tab=documents`;
      }
      return '/documents';

    case 'invitation_accepted':
      return payload.membership_id ? `/team/${payload.membership_id}` : '/team';

    case 'roles_changed':
      return '/dashboard';

    default:
      return '/dashboard';
  }
}

/**
 * Formats a notification using next-intl message translators (`notifications.messages` and `team.roles`).
 */
export function formatNotificationMessage(
  notification: NotificationRecord,
  tMessages: NotificationTranslator,
  translateRole: (roleKey: string) => string,
  locale: 'fr' | 'ar' = 'fr',
): string {
  const { type, payload } = notification;

  switch (type) {
    case 'file_assigned': {
      const assignedBy = payload.assigned_by_name || tMessages('defaultColleague');
      const number = payload.number || '';
      return tMessages('fileAssigned', { assignedBy, number });
    }

    case 'document_rejected': {
      const docType = payload.document_type_name || tMessages('defaultDocument');
      const reason = payload.reason || '';
      if (payload.scope === 'client' || (!payload.number && payload.client_name)) {
        const clientName = payload.client_name || '';
        return reason
          ? tMessages('documentRejectedClientWithReason', { docType, clientName, reason })
          : tMessages('documentRejectedClient', { docType, clientName });
      }
      const number = payload.number || '';
      return reason
        ? tMessages('documentRejectedFileWithReason', { docType, number, reason })
        : tMessages('documentRejectedFile', { docType, number });
    }

    case 'invitation_accepted': {
      const memberName = payload.member_name || payload.email || tMessages('defaultMember');
      return tMessages('invitationAccepted', { memberName });
    }

    case 'roles_changed': {
      const roleKeys: string[] = Array.isArray(payload.role_keys)
        ? payload.role_keys
        : Array.isArray(payload.roles)
        ? payload.roles
        : [];

      const roleLabels = roleKeys.map((k) => translateRole(k));
      let joinedRoles = roleLabels.join(', ');

      try {
        const formatter = new Intl.ListFormat(locale, {
          style: 'long',
          type: 'conjunction',
        });
        joinedRoles = formatter.format(roleLabels);
      } catch {
        // Fallback to comma-separated list
      }

      return tMessages('rolesChanged', { roles: joinedRoles });
    }

    default:
      return tMessages('fallback');
  }
}
