'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { PhoneField } from '@/components/ui/phone-field';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { updateFirmAction } from '../actions';
import { useErrorMessage } from '@/lib/use-error-message';

interface FirmFormProps {
  initialFirm: {
    id: string;
    name: string;
    address: string | null;
    city: string | null;
    phone: string | null;
    email: string | null;
    licence_reference: string | null;
    updated_at: string;
  };
}

export function FirmForm({ initialFirm }: FirmFormProps) {
  const t = useTranslations('settings');
  const getErrorMessage = useErrorMessage();
  const router = useRouter();

  const [name, setName] = useState(initialFirm.name);
  const [address, setAddress] = useState(initialFirm.address || '');
  const [city, setCity] = useState(initialFirm.city || '');
  const [phone, setPhone] = useState(initialFirm.phone || '');
  const [email, setEmail] = useState(initialFirm.email || '');
  const [licenceReference, setLicenceReference] = useState(initialFirm.licence_reference || '');

  const [isSaving, setIsSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!name.trim()) {
      setError(t('firm.name'));
      return;
    }

    setIsSaving(true);
    const formData = new FormData();
    formData.append('name', name);
    formData.append('address', address);
    formData.append('city', city);
    formData.append('phone', phone);
    formData.append('email', email);
    formData.append('licence_reference', licenceReference);
    formData.append('expected_updated_at', initialFirm.updated_at);

    const result = await updateFirmAction(formData);
    setIsSaving(false);

    if (!result.ok) {
      if (result.error === 'settings.firm.conflict') {
        setError(t('firm.conflict'));
      } else {
        setError(getErrorMessage(result.error));
      }
    } else {
      setSuccess(true);
      router.refresh();
    }
  };

  return (
    <div className="max-w-2xl rounded-lg border bg-card p-6 shadow-sm">
      <div className="mb-6">
        <h2 className="text-lg font-semibold tracking-tight">{t('firm.title')}</h2>
        <p className="text-sm text-muted-foreground">{t('firm.description')}</p>
      </div>

      {success && (
        <Alert className="mb-4 border-success/30 bg-success-subtle text-success-subtle-foreground">
          <AlertDescription>{t('firm.save')}</AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">{t('firm.name')}</Label>
          <Input
            id="name"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="licence_reference">{t('firm.licenceRef')}</Label>
          <Input
            id="licence_reference"
            name="licence_reference"
            value={licenceReference}
            onChange={(e) => setLicenceReference(e.target.value)}
            placeholder={t('firm.licencePlaceholder')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="city">{t('firm.city')}</Label>
            <Input
              id="city"
              name="city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">{t('firm.phone')}</Label>
            <PhoneField
              id="phone"
              name="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="address">{t('firm.address')}</Label>
          <Input
            id="address"
            name="address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">{t('firm.email')}</Label>
          <Input
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="pt-2">
          <Button type="submit" disabled={isSaving}>
            {isSaving ? '...' : t('firm.save')}
          </Button>
        </div>
      </form>
    </div>
  );
}
