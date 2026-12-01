'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import {
  MessageSquare,
  Copy,
  ExternalLink,
  Phone,
  RotateCcw,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  buildWhatsAppMessage,
  buildWhatsAppLink,
  sanitizeWhatsAppPhone,
} from '@/lib/domain/whatsapp';
import type { ShippingFileDetail } from './file-detail-view';
import type { ContainerRow } from './containers-manager';

interface WhatsAppShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  file: ShippingFileDetail;
  containers?: ContainerRow[];
  firmName?: string | null;
  clientPhone?: string | null;
}

export function WhatsAppShareDialog({
  open,
  onOpenChange,
  file,
  containers = [],
  firmName,
  clientPhone,
}: WhatsAppShareDialogProps) {
  const t = useTranslations('files.whatsapp');
  const tStages = useTranslations('files.stages');
  const appLocale = useLocale() as 'fr' | 'ar';

  const [targetLocale, setTargetLocale] = React.useState<'fr' | 'ar'>(appLocale);
  const [phoneOverride, setPhoneOverride] = React.useState<{
    prop: string | null | undefined;
    value: string;
  } | null>(null);
  const recipientPhone =
    phoneOverride && phoneOverride.prop === clientPhone
      ? phoneOverride.value
      : clientPhone || '';
  const [selectedStage, setSelectedStage] = React.useState<string>(file.stage);
  const [messageOverride, setMessageOverride] = React.useState<{
    key: string;
    value: string;
  } | null>(null);
  const [copied, setCopied] = React.useState(false);

  // Generate template message
  const generateMessage = React.useCallback(
    (lang: 'fr' | 'ar', stage: string) => {
      return buildWhatsAppMessage({
        fileNumber: file.number,
        clientName: file.client_name,
        clientReference: file.client_reference,
        goodsDescription: file.goods_description,
        stage,
        arrivedOn: file.arrived_on || file.expected_arrival_on,
        shippingLine: file.shipping_line,
        vesselName: file.vessel_name,
        billOfLadingNo: file.bill_of_lading_no,
        deliveryOrderNo: file.delivery_order_no,
        declarationNo: file.declaration_no,
        customsChannel: file.customs_channel,
        firmName,
        containers,
        locale: lang,
      });
    },
    [file, firmName, containers]
  );

  const templateKey = `${open ? '1' : '0'}:${targetLocale}:${selectedStage}`;
  const defaultMessage = React.useMemo(
    () => generateMessage(targetLocale, selectedStage),
    [generateMessage, targetLocale, selectedStage]
  );
  const messageText =
    messageOverride && messageOverride.key === templateKey
      ? messageOverride.value
      : defaultMessage;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setCopied(false);
      setMessageOverride(null);
    }
    onOpenChange(nextOpen);
  };

  const handleResetToTemplate = () => {
    setMessageOverride(null);
    toast.info(t('resetNotice'));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopied(true);
      toast.success(t('copySuccess'));
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error(t('copyError'));
    }
  };

  const handleOpenWhatsApp = () => {
    if (!messageText.trim()) return;
    const link = buildWhatsAppLink(recipientPhone, messageText);
    window.open(link, '_blank', 'noopener,noreferrer');
    onOpenChange(false);
  };

  const cleanPhone = sanitizeWhatsAppPhone(recipientPhone);
  const isRtlMessage = targetLocale === 'ar';

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center size-9 rounded-full bg-success-subtle text-success">
              <MessageSquare className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">{t('dialogTitle')}</DialogTitle>
              <DialogDescription className="text-xs">
                {t('dialogDesc', { number: file.number, client: file.client_name })}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2 flex-1 overflow-y-auto">
          {/* Controls: Phone, Language, Template Stage */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Recipient Phone */}
            <div className="space-y-1.5">
              <Label htmlFor="whatsapp-phone" className="text-xs font-semibold flex items-center gap-1.5">
                <Phone className="size-3.5 text-muted-foreground" />
                {t('recipientPhone')}
              </Label>
              <Input
                id="whatsapp-phone"
                type="tel"
                value={recipientPhone}
                onChange={(e) =>
                  setPhoneOverride({ prop: clientPhone, value: e.target.value })
                }
                placeholder="0550 12 34 56 / +213..."
                dir="ltr"
                className="h-9 text-xs font-mono"
              />
              <span className="text-[11px] text-muted-foreground block">
                {cleanPhone ? `${t('formattedNumber')}: +${cleanPhone}` : t('phonePlaceholderTip')}
              </span>
            </div>

            {/* Language & Stage Selection */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t('templateStage')}</Label>
              <div className="flex items-center gap-2">
                <Select value={selectedStage} onValueChange={setSelectedStage}>
                  <SelectTrigger className="h-9 text-xs flex-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="arrival">{tStages('arrival')}</SelectItem>
                    <SelectItem value="delivery_order">{tStages('delivery_order')}</SelectItem>
                    <SelectItem value="declaration">{tStages('declaration')}</SelectItem>
                    <SelectItem value="inspection">{tStages('inspection')}</SelectItem>
                    <SelectItem value="duties">{tStages('duties')}</SelectItem>
                    <SelectItem value="release">{tStages('release')}</SelectItem>
                    <SelectItem value="delivery_invoicing">{tStages('delivery_invoicing')}</SelectItem>
                  </SelectContent>
                </Select>

                {/* Bilingual toggle */}
                <div className="flex items-center border rounded-md p-0.5 bg-muted/40 shrink-0">
                  <Button
                    type="button"
                    variant={targetLocale === 'fr' ? 'secondary' : 'ghost'}
                    size="sm"
                    className="h-7 px-2.5 text-xs font-semibold"
                    onClick={() => setTargetLocale('fr')}
                  >
                    FR
                  </Button>
                  <Button
                    type="button"
                    variant={targetLocale === 'ar' ? 'secondary' : 'ghost'}
                    size="sm"
                    className="h-7 px-2.5 text-xs font-semibold"
                    onClick={() => setTargetLocale('ar')}
                  >
                    عربي
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Editable Message Textarea */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="whatsapp-message" className="text-xs font-semibold">
                {t('messagePreview')}
              </Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetToTemplate}
                className="h-6 text-[11px] text-muted-foreground hover:text-foreground gap-1 px-1.5"
              >
                <RotateCcw className="size-3" />
                {t('resetToDefault')}
              </Button>
            </div>

            <Textarea
              id="whatsapp-message"
              value={messageText}
              onChange={(e) =>
                setMessageOverride({ key: templateKey, value: e.target.value })
              }
              rows={9}
              dir={isRtlMessage ? 'rtl' : 'ltr'}
              className="font-sans text-xs leading-relaxed resize-y"
            />
            <p className="text-[11px] text-muted-foreground">
              {t('editHint')}
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopy}
            className="gap-1.5 text-xs"
          >
            <Copy className="size-3.5" />
            {copied ? t('copied') : t('copyBtn')}
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleOpenWhatsApp}
            className="gap-1.5 text-xs bg-success text-success-foreground hover:bg-success/90"
          >
            <ExternalLink className="size-3.5" />
            {t('sendViaWhatsApp')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
