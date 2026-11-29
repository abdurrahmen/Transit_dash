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

const ROLE_LABELS_FR: Record<string, string> = {
  owner: 'Propriétaire',
  chef_declarant: 'Chef déclarant',
  declarant: 'Déclarant',
  documentation_clerk: 'Agent de documentation',
  port_agent: 'Agent de port',
  accountant: 'Comptable',
};

const ROLE_LABELS_AR: Record<string, string> = {
  owner: 'المالك',
  chef_declarant: 'رئيس المصرحين',
  declarant: 'مصرح جمركي',
  documentation_clerk: 'عون التوثيق',
  port_agent: 'عون الميناء',
  accountant: 'محاسب',
};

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
 * Formats the notification text.
 */
export function formatNotificationMessage(
  notification: NotificationRecord,
  locale: 'fr' | 'ar' = 'fr'
): string {
  const { type, payload } = notification;

  switch (type) {
    case 'file_assigned': {
      const assignedBy = payload.assigned_by_name || (locale === 'ar' ? 'أحد الزملاء' : 'Un collaborateur');
      const number = payload.number || '';
      if (locale === 'ar') {
        return `${assignedBy} عيّن لك الملف ${number}`;
      }
      return `${assignedBy} vous a assigné le dossier ${number}`;
    }

    case 'document_rejected': {
      const docType = payload.document_type_name || (locale === 'ar' ? 'المستند' : 'Le document');
      const reason = payload.reason ? ` : ${payload.reason}` : '';
      if (payload.scope === 'client' || (!payload.number && payload.client_name)) {
        const clientName = payload.client_name || '';
        if (locale === 'ar') {
          return `تم رفض ${docType} للعميل ${clientName}${reason}`;
        }
        return `${docType} a été rejeté pour ${clientName}${reason}`;
      } else {
        const number = payload.number || '';
        if (locale === 'ar') {
          return `تم رفض ${docType} في الملف ${number}${reason}`;
        }
        return `${docType} a été rejeté sur le dossier ${number}${reason}`;
      }
    }

    case 'invitation_accepted': {
      const memberName = payload.member_name || payload.email || (locale === 'ar' ? 'عضو جديد' : 'Un nouveau membre');
      if (locale === 'ar') {
        return `${memberName} انضم إلى المؤسسة`;
      }
      return `${memberName} a rejoint l'équipe`;
    }

    case 'roles_changed': {
      const roleKeys: string[] = Array.isArray(payload.role_keys)
        ? payload.role_keys
        : Array.isArray(payload.roles)
        ? payload.roles
        : [];

      const roleMap = locale === 'ar' ? ROLE_LABELS_AR : ROLE_LABELS_FR;
      const roleLabels = roleKeys.map((k) => roleMap[k] || k);
      let joinedRoles = roleLabels.join(', ');

      try {
        const formatter = new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' });
        joinedRoles = formatter.format(roleLabels);
      } catch {}

      if (locale === 'ar') {
        return `أدوارك أصبحت الآن: ${joinedRoles}`;
      }
      return `Vos rôles sont désormais : ${joinedRoles}`;
    }

    default:
      return locale === 'ar' ? 'إشعار جديد' : 'Nouvelle notification';
  }
}
