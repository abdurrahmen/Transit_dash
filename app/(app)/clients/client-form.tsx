'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PhoneField } from '@/components/ui/phone-field';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  createClientAction,
  updateClientAction,
  type ClientActionResult,
} from './actions';
import { LEGAL_FORMS, type LegalForm } from '@/lib/validation/client';
import { useErrorMessage } from '@/lib/use-error-message';

interface ClientInitialData {
  id: string;
  name: string;
  legal_form?: string | null;
  trade_register_no?: string | null;
  nif?: string | null;
  nis?: string | null;
  tax_article?: string | null;
  address?: string | null;
  city?: string | null;
  wilaya?: string | null;
  phone?: string | null;
  email?: string | null;
  bank_name?: string | null;
  notes?: string | null;
  updated_at: string;
}

interface ClientFormProps {
  initialData?: ClientInitialData;
}

export function ClientForm({ initialData }: ClientFormProps) {
  const t = useTranslations('clients.form');
  const tLegal = useTranslations('clients.legalForms');
  const tErr = useErrorMessage();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState(initialData?.name || '');
  const [legalForm, setLegalForm] = useState<string>(initialData?.legal_form || '');
  const [tradeRegisterNo, setTradeRegisterNo] = useState(
    initialData?.trade_register_no || '',
  );
  const [nif, setNif] = useState(initialData?.nif || '');
  const [nis, setNis] = useState(initialData?.nis || '');
  const [taxArticle, setTaxArticle] = useState(initialData?.tax_article || '');
  const [address, setAddress] = useState(initialData?.address || '');
  const [city, setCity] = useState(initialData?.city || '');
  const [wilaya, setWilaya] = useState(initialData?.wilaya || '');
  const [phone, setPhone] = useState(initialData?.phone || '');
  const [email, setEmail] = useState(initialData?.email || '');
  const [bankName, setBankName] = useState(initialData?.bank_name || '');
  const [notes, setNotes] = useState(initialData?.notes || '');

  const [formError, setFormError] = useState<string | null>(null);
  const [duplicateId, setDuplicateId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setDuplicateId(null);

    startTransition(async () => {
      let res: ClientActionResult<unknown>;
      if (initialData) {
        res = await updateClientAction({
          id: initialData.id,
          updated_at: initialData.updated_at,
          name,
          legal_form: (legalForm as LegalForm) || undefined,
          trade_register_no: tradeRegisterNo || undefined,
          nif: nif || undefined,
          nis: nis || undefined,
          tax_article: taxArticle || undefined,
          address: address || undefined,
          city: city || undefined,
          wilaya: wilaya || undefined,
          phone: phone || undefined,
          email: email || undefined,
          bank_name: bankName || undefined,
          notes: notes || undefined,
        });
      } else {
        res = await createClientAction({
          name,
          legal_form: (legalForm as LegalForm) || undefined,
          trade_register_no: tradeRegisterNo || undefined,
          nif: nif || undefined,
          nis: nis || undefined,
          tax_article: taxArticle || undefined,
          address: address || undefined,
          city: city || undefined,
          wilaya: wilaya || undefined,
          phone: phone || undefined,
          email: email || undefined,
          bank_name: bankName || undefined,
          notes: notes || undefined,
        });
      }

      if (!res.ok) {
        setFormError(res.error);
        if ('duplicateClientId' in res && res.duplicateClientId) {
          setDuplicateId(res.duplicateClientId);
        }
      } else {
        if (initialData) {
          router.push(`/clients/${initialData.id}`);
        } else {
          const newId = (res.data as { id: string }).id;
          router.push(`/clients/${newId}`);
        }
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      {formError && (
        <Alert variant="destructive">
          <AlertDescription className="space-y-2">
            <div>{tErr(formError)}</div>
            {duplicateId && (
              <div>
                <Link
                  href={`/clients/${duplicateId}`}
                  className="font-medium underline hover:text-foreground inline-flex items-center gap-1"
                >
                  {t('duplicateNifLink')} →
                </Link>
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* 1. Identity */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('identitySection')}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="client-name">
              {t('name')} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="client-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('namePlaceholder')}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="client-legal-form">{t('legalForm')}</Label>
            <Select value={legalForm} onValueChange={setLegalForm}>
              <SelectTrigger id="client-legal-form">
                <SelectValue placeholder={t('selectLegalForm')} />
              </SelectTrigger>
              <SelectContent>
                {LEGAL_FORMS.map((form) => (
                  <SelectItem key={form} value={form}>
                    {tLegal(form as Parameters<typeof tLegal>[0])}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="client-rc">{t('tradeRegisterNo')}</Label>
            <Input
              id="client-rc"
              value={tradeRegisterNo}
              onChange={(e) => setTradeRegisterNo(e.target.value)}
              placeholder={t('rcPlaceholder')}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="client-nif">{t('nif')}</Label>
            <Input
              id="client-nif"
              value={nif}
              onChange={(e) => setNif(e.target.value.replace(/\D/g, ''))}
              placeholder={t('nifPlaceholder')}
              inputMode="numeric"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="client-nis">{t('nis')}</Label>
            <Input
              id="client-nis"
              value={nis}
              onChange={(e) => setNis(e.target.value.replace(/\D/g, ''))}
              placeholder={t('nisPlaceholder')}
              inputMode="numeric"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="client-tax-article">{t('taxArticle')}</Label>
            <Input
              id="client-tax-article"
              value={taxArticle}
              onChange={(e) => setTaxArticle(e.target.value)}
              placeholder={t('artPlaceholder')}
            />
          </div>
        </CardContent>
      </Card>

      {/* 2. Address */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('addressSection')}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="client-address">{t('address')}</Label>
            <Input
              id="client-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t('addressPlaceholder')}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="client-city">{t('city')}</Label>
            <Input
              id="client-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder={t('cityPlaceholder')}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="client-wilaya">{t('wilaya')}</Label>
            <Input
              id="client-wilaya"
              value={wilaya}
              onChange={(e) => setWilaya(e.target.value)}
              placeholder={t('wilayaPlaceholder')}
            />
          </div>
        </CardContent>
      </Card>

      {/* 3. Contact & Bank */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('contactSection')}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="client-phone">{t('phone')}</Label>
            <PhoneField
              id="client-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="client-email">{t('email')}</Label>
            <Input
              id="client-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('emailPlaceholder')}
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="client-bank">{t('bankName')}</Label>
            <Input
              id="client-bank"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder={t('bankPlaceholder')}
            />
          </div>
        </CardContent>
      </Card>

      {/* 4. Notes */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('notesSection')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="client-notes">{t('notes')}</Label>
            <textarea
              id="client-notes"
              rows={3}
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('notesPlaceholder')}
            />
          </div>
        </CardContent>
      </Card>

      {/* Form Actions */}
      <div className="flex items-center justify-end gap-3 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            if (initialData) {
              router.push(`/clients/${initialData.id}`);
            } else {
              router.push('/clients');
            }
          }}
          disabled={isPending}
        >
          {t('cancel')}
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? t('saving') : t('save')}
        </Button>
      </div>
    </form>
  );
}
