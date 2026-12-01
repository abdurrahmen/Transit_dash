'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { PhoneField } from '@/components/ui/phone-field';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { updateProfileAction, changePasswordAction } from '../actions';
import { useErrorMessage } from '@/lib/use-error-message';

interface ProfileFormProps {
  initialProfile: {
    full_name: string;
    phone: string | null;
    locale: string;
    email: string;
  };
}

export function ProfileForm({ initialProfile }: ProfileFormProps) {
  const t = useTranslations('settings');
  const getErrorMessage = useErrorMessage();
  const router = useRouter();

  // Profile state
  const [fullName, setFullName] = useState(initialProfile.full_name);
  const [phone, setPhone] = useState(initialProfile.phone || '');
  const [locale, setLocale] = useState(initialProfile.locale || 'fr');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Password state
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(false);

    if (!fullName.trim()) {
      setProfileError(t('profile.name'));
      return;
    }

    setIsSavingProfile(true);
    const formData = new FormData();
    formData.append('full_name', fullName);
    formData.append('phone', phone);
    formData.append('locale', locale);

    const result = await updateProfileAction(formData);
    setIsSavingProfile(false);

    if (!result.ok) {
      setProfileError(getErrorMessage(result.error));
    } else {
      setProfileSuccess(true);
      router.refresh();
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (!password) {
      return;
    }

    if (password !== confirmPassword) {
      setPasswordError(t('profile.passwordMismatch'));
      return;
    }

    setIsSavingPassword(true);
    const formData = new FormData();
    formData.append('password', password);
    formData.append('confirm_password', confirmPassword);

    const result = await changePasswordAction(formData);
    setIsSavingPassword(false);

    if (!result.ok) {
      setPasswordError(getErrorMessage(result.error));
    } else {
      setPasswordSuccess(true);
      setPassword('');
      setConfirmPassword('');
    }
  };

  return (
    <div className="max-w-2xl space-y-8">
      {/* Personal Info Form */}
      <div className="rounded-lg border bg-card p-6 shadow-sm">
        <div className="mb-6">
          <h2 className="text-lg font-semibold tracking-tight">{t('profile.title')}</h2>
          <p className="text-sm text-muted-foreground">{t('profile.description')}</p>
        </div>

        {profileSuccess && (
          <Alert className="mb-4 border-success/30 bg-success-subtle text-success-subtle-foreground">
            <AlertDescription>{t('firm.save')}</AlertDescription>
          </Alert>
        )}

        {profileError && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{profileError}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">{t('firm.email')}</Label>
            <Input
              id="email"
              type="email"
              value={initialProfile.email}
              disabled
              className="bg-muted text-muted-foreground"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="full_name">{t('profile.name')}</Label>
            <Input
              id="full_name"
              name="full_name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">{t('profile.phone')}</Label>
            <PhoneField
              id="phone"
              name="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="locale">{t('profile.locale')}</Label>
            <select
              id="locale"
              name="locale"
              value={locale}
              onChange={(e) => setLocale(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="fr">Français (FR)</option>
              <option value="ar">العربية (AR)</option>
            </select>
          </div>

          <div className="pt-2">
            <Button type="submit" disabled={isSavingProfile}>
              {isSavingProfile ? '...' : t('profile.save')}
            </Button>
          </div>
        </form>
      </div>

      {/* Password Change Form */}
      <div className="rounded-lg border bg-card p-6 shadow-sm">
        <div className="mb-6">
          <h2 className="text-lg font-semibold tracking-tight">{t('profile.passwordTitle')}</h2>
          <p className="text-sm text-muted-foreground">{t('profile.passwordDesc')}</p>
        </div>

        {passwordSuccess && (
          <Alert className="mb-4 border-success/30 bg-success-subtle text-success-subtle-foreground">
            <AlertDescription>{t('profile.savePassword')}</AlertDescription>
          </Alert>
        )}

        {passwordError && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{passwordError}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="newPassword">{t('profile.newPassword')}</Label>
            <Input
              id="newPassword"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={10}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">{t('profile.newPassword')}</Label>
            <Input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={10}
              required
            />
          </div>

          <div className="pt-2">
            <Button type="submit" disabled={isSavingPassword || !password}>
              {isSavingPassword ? '...' : t('profile.savePassword')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
