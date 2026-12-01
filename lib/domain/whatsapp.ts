/**
 * WhatsApp message builder and link generator for Algerian transit operations.
 * Generates formatted updates for importer clients in French and Arabic.
 */

import { formatDate } from '@/lib/format';
import { calculateDemurrageStatus } from '@/lib/deadlines';
import { parseContainerNotes } from './container';

export interface WhatsAppMessageOptions {
  fileNumber: string;
  clientName: string;
  clientReference?: string | null;
  goodsDescription?: string | null;
  stage: string;
  arrivedOn?: string | null;
  shippingLine?: string | null;
  vesselName?: string | null;
  billOfLadingNo?: string | null;
  deliveryOrderNo?: string | null;
  declarationNo?: string | null;
  customsChannel?: 'green' | 'orange' | 'red' | null;
  firmName?: string | null;
  containers?: Array<{
    container_no: string;
    container_type?: string | null;
    notes?: string | null;
  }>;
  locale: 'fr' | 'ar';
}

/**
 * Sanitizes phone numbers for wa.me links.
 * Converts local Algerian numbers (05xx, 06xx, 07xx) to international 213xxxxxxxxx format.
 */
export function sanitizeWhatsAppPhone(phone: string): string {
  // Strip all non-digit characters except leading plus
  let cleaned = phone.replace(/[^\d+]/g, '');

  if (cleaned.startsWith('+')) {
    cleaned = cleaned.substring(1);
  } else if (cleaned.startsWith('00')) {
    cleaned = cleaned.substring(2);
  } else if (cleaned.startsWith('0') && (cleaned.length === 10 || cleaned.length === 9)) {
    // Local Algerian phone number (05xx, 06xx, 07xx, 02xx, etc.) -> prefix 213 without 0
    cleaned = '213' + cleaned.substring(1);
  }

  return cleaned;
}

/**
 * Generates a wa.me URL for the specified recipient and text message.
 */
export function buildWhatsAppLink(phone: string, text: string): string {
  const cleanPhone = sanitizeWhatsAppPhone(phone);
  const encodedText = encodeURIComponent(text);
  return cleanPhone ? `https://wa.me/${cleanPhone}?text=${encodedText}` : `https://wa.me/?text=${encodedText}`;
}

/**
 * Builds a professional, structured WhatsApp status update message.
 */
export function buildWhatsAppMessage(opts: WhatsAppMessageOptions): string {
  const isAr = opts.locale === 'ar';
  const firm = opts.firmName || (isAr ? 'مكتب العبور الجمركي' : 'Cabinet de Transit');
  const lines: string[] = [];

  // 1. Header
  if (isAr) {
    lines.push(`📦 *${firm}*`);
    lines.push(`تحديث حول ملف العبور: *${opts.fileNumber}*`);
  } else {
    lines.push(`📦 *${firm}*`);
    lines.push(`Suivi de votre dossier: *${opts.fileNumber}*`);
  }
  lines.push('');

  // 2. Client & Shipment summary
  if (isAr) {
    lines.push(`👤 *العميل:* ${opts.clientName}`);
    if (opts.clientReference) {
      lines.push(`🔖 *مرجع الطلب:* ${opts.clientReference}`);
    }
    if (opts.billOfLadingNo) {
      lines.push(`📄 *سند الشحن (BL):* ${opts.billOfLadingNo}`);
    }
    if (opts.vesselName || opts.shippingLine) {
      lines.push(`🚢 *الناقل / السفينة:* ${[opts.shippingLine, opts.vesselName].filter(Boolean).join(' - ')}`);
    }
  } else {
    lines.push(`👤 *Client:* ${opts.clientName}`);
    if (opts.clientReference) {
      lines.push(`🔖 *Réf client:* ${opts.clientReference}`);
    }
    if (opts.billOfLadingNo) {
      lines.push(`📄 *Connaissement (BL):* ${opts.billOfLadingNo}`);
    }
    if (opts.vesselName || opts.shippingLine) {
      lines.push(`🚢 *Ligne / Navire:* ${[opts.shippingLine, opts.vesselName].filter(Boolean).join(' - ')}`);
    }
  }

  // Containers count
  if (opts.containers && opts.containers.length > 0) {
    const count = opts.containers.length;
    const sample = opts.containers.slice(0, 3).map((c) => c.container_no).join(', ');
    const more = count > 3 ? ` (+${count - 3})` : '';
    if (isAr) {
      lines.push(`📦 *الحاويات (${count}):* ${sample}${more}`);
    } else {
      lines.push(`📦 *Conteneurs (${count}):* ${sample}${more}`);
    }
  }

  lines.push('');

  // 3. Current Stage & Milestone Status
  lines.push(isAr ? '📍 *الوضع الحالي للملف:*' : '📍 *Statut actuel du dossier:*');

  switch (opts.stage) {
    case 'pre_domiciliation':
      if (isAr) {
        lines.push('⏳ مرحلة التوطين البنكي وجمع الوثائق التأسيسية للملف.');
      } else {
        lines.push('⏳ Étape de domiciliation bancaire et rassemblement des documents.');
      }
      break;

    case 'shipment':
      if (isAr) {
        lines.push('🌊 البضاعة في طريقها بحراً إلى ميناء الوصول.');
      } else {
        lines.push('🌊 Marchandise en cours d\'acheminement maritime vers le port de destination.');
      }
      break;

    case 'arrival':
      if (isAr) {
        const arrivalDate = opts.arrivedOn ? ` بتاريخ ${formatDate(opts.arrivedOn, 'short', 'ar')}` : '';
        lines.push(`🚢 *وصلت البضاعة إلى الميناء*${arrivalDate}. جاري متابعة استلام إذن التسليم (BAD).`);
      } else {
        const arrivalDate = opts.arrivedOn ? ` le ${formatDate(opts.arrivedOn, 'short', 'fr')}` : '';
        lines.push(`🚢 *Navire arrivé au port*${arrivalDate}. Démarches en cours pour récupérer le BAD.`);
      }
      break;

    case 'delivery_order':
      if (isAr) {
        const badInfo = opts.deliveryOrderNo ? ` (رقم ${opts.deliveryOrderNo})` : '';
        lines.push(`📄 *تم استلام إذن التسليم (BAD)*${badInfo} من الوكيل الملاحي. الملف ينتقل لمرحلة التصريح الجمركي.`);
      } else {
        const badInfo = opts.deliveryOrderNo ? ` (N° ${opts.deliveryOrderNo})` : '';
        lines.push(`📄 *Bon à délivrer (BAD) récupéré*${badInfo} auprès de la compagnie maritime. Préparation de la déclaration.`);
      }
      break;

    case 'declaration':
      if (isAr) {
        const declInfo = opts.declarationNo ? ` برقم ${opts.declarationNo}` : '';
        lines.push(`📑 *تم إيداع وتسجيل التصريح الجمركي المفصل*${declInfo}. في انتظار توجيه المسار.`);
      } else {
        const declInfo = opts.declarationNo ? ` sous le N° ${opts.declarationNo}` : '';
        lines.push(`📑 *Déclaration en détail enregistrée*${declInfo}. En attente d'orientation du circuit douanier.`);
      }
      break;

    case 'inspection': {
      const channelLabelAr = opts.customsChannel === 'green' ? 'الأخضر 🟢' : opts.customsChannel === 'orange' ? 'البرتقالي 🟠' : opts.customsChannel === 'red' ? 'الأحمر 🔴' : 'المحدد';
      const channelLabelFr = opts.customsChannel === 'green' ? 'Vert 🟢' : opts.customsChannel === 'orange' ? 'Orange 🟠' : opts.customsChannel === 'red' ? 'Rouge 🔴' : 'attribué';
      if (isAr) {
        lines.push(`🔍 *تم توجيه الملف إلى المسار ${channelLabelAr}*. إجراءات الفحص والمراقبة الجمركية جارية.`);
      } else {
        lines.push(`🔍 *Circuit douanier ${channelLabelFr}*. Visite ou contrôle documentaire en cours de traitement.`);
      }
      break;
    }

    case 'duties':
      if (isAr) {
        lines.push('💳 *تمت تصفية الرسوم والحقوق الجمركية*. جاري تسديد وصل الخزينة العمومية لإصدار الإفراج.');
      } else {
        lines.push('💳 *Droits et taxes douaniers liquidés*. Procédure de règlement de la quittance du Trésor Public en cours.');
      }
      break;

    case 'release':
      if (isAr) {
        lines.push('🎉 *تم الحصول على إذن الرفع (Bon à Enlever - BAE)* من مصالح الجمارك ! البضاعة جاهزة للخروج من الميناء.');
      } else {
        lines.push('🎉 *Mainlevée douanière accordée (Bon à Enlever - BAE)* ! La marchandise est prête pour enlèvement.');
      }
      break;

    case 'delivery_invoicing':
    default:
      if (isAr) {
        lines.push('🚚 *الملف في مرحلة التسليم والفوترة النهائية*.');
      } else {
        lines.push('🚚 *Dossier en phase de livraison finale et facturation*.');
      }
      break;
  }

  // 4. Container demurrage alerts if applicable
  if (opts.containers && opts.containers.length > 0 && opts.arrivedOn) {
    const alerts: string[] = [];
    opts.containers.forEach((c) => {
      const meta = parseContainerNotes(c.notes);
      const status = calculateDemurrageStatus(
        opts.arrivedOn!,
        meta.freeTimeDays,
        meta.returnedAt,
        meta.dailyRate,
        meta.currency
      );

      if (!status) return;

      if (status.severity === 'overdue') {
        const daysOverdue =
          status.estimatedPenalty?.daysOverdue ?? Math.abs(status.daysRemaining);
        if (isAr) {
          alerts.push(`• ${c.container_no}: في فترة غرامات التأخير (+${daysOverdue} يوم)`);
        } else {
          alerts.push(`• ${c.container_no}: en surestaries (+${daysOverdue}j)`);
        }
      } else if (status.severity === 'soon') {
        if (isAr) {
          alerts.push(`• ${c.container_no}: تنتهي فترة السماح خلال ${status.daysRemaining} يوم`);
        } else {
          alerts.push(`• ${c.container_no}: franchise expire dans ${status.daysRemaining}j`);
        }
      }
    });

    if (alerts.length > 0) {
      lines.push('');
      lines.push(isAr ? '⚠️ *تنبيه فترة السماح للحاويات (Surestaries):*' : '⚠️ *Alerte franchise conteneurs (Surestaries):*');
      alerts.forEach((a) => lines.push(a));
    }
  }

  // 5. Footer
  lines.push('');
  if (isAr) {
    lines.push('نحن تحت تصرفكم لأي معلومات إضافية. مع تحيات فريق العمل.');
  } else {
    lines.push('Nous restons à votre entière disposition pour tout renseignement.');
  }

  return lines.join('\n');
}
