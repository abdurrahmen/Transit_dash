'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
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
import { ClientCombobox, ClientOption } from '@/components/ui/client-combobox';
import { ALL_STAGES, StageKey } from './stage-rail';
import type { AssigneeOption } from './file-header-actions';
import { createFileAction, createClientInlineAction } from '@/app/(app)/files/actions';

interface ProductFamilyOption {
  id: string;
  name: string;
}

interface FileCreateFormProps {
  clients: ClientOption[];
  productFamilies: ProductFamilyOption[];
  assignees: AssigneeOption[];
  currentUserId: string;
  canAssign: boolean;
  canCreateClient: boolean;
  preselectedClientId?: string;
}

export function FileCreateForm({
  clients,
  productFamilies,
  assignees,
  currentUserId,
  canAssign,
  canCreateClient,
  preselectedClientId,
}: FileCreateFormProps) {
  const router = useRouter();
  const t = useTranslations('files.form');
  const tStages = useTranslations('files.stages');
  const tCommon = useTranslations('common');

  const [clientId, setClientId] = React.useState(preselectedClientId || '');
  const [productFamilyId, setProductFamilyId] = React.useState(
    productFamilies[0]?.id || ''
  );
  const [goodsDescription, setGoodsDescription] = React.useState('');
  const [assignedTo, setAssignedTo] = React.useState(currentUserId);
  const [stage, setStage] = React.useState<StageKey>('pre_domiciliation');
  const [clientReference, setClientReference] = React.useState('');

  const [clientList, setClientList] = React.useState<ClientOption[]>(clients);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleCreateClient = async (name: string, nif?: string) => {
    const created = await createClientInlineAction(name, nif);
    if (created) {
      setClientList((prev) => [created, ...prev]);
      setClientId(created.id);
      return created;
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) {
      setError(t('clientRequired'));
      return;
    }
    if (!productFamilyId) {
      setError(t('productFamilyRequired'));
      return;
    }
    if (!goodsDescription.trim()) {
      setError(t('goodsDescriptionRequired'));
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await createFileAction({
        clientId,
        productFamilyId,
        goodsDescription: goodsDescription.trim(),
        assignedTo: canAssign ? (assignedTo || null) : currentUserId,
        stage,
        clientReference: clientReference.trim() || null,
      });

      if (res.success && res.file) {
        router.push(`/files/${res.file.id}`);
      } else if (res.error) {
        setError(res.error);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la création');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-3 text-xs rounded bg-destructive-subtle text-destructive-subtle-foreground">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Field 1: Client */}
        <div className="space-y-2">
          <Label htmlFor="client-combobox" className="font-semibold text-foreground">
            {t('clientLabel')} <span className="text-destructive">*</span>
          </Label>
          <ClientCombobox
            clients={clientList}
            value={clientId}
            onSelect={setClientId}
            canCreateClient={canCreateClient}
            onCreateClient={handleCreateClient}
          />
        </div>

        {/* Field 2: Product Family */}
        <div className="space-y-2">
          <Label htmlFor="product-family" className="font-semibold text-foreground">
            {t('productFamilyLabel')} <span className="text-destructive">*</span>
          </Label>
          <Select value={productFamilyId} onValueChange={setProductFamilyId}>
            <SelectTrigger id="product-family" className="w-full">
              <SelectValue placeholder={t('selectProductFamily')} />
            </SelectTrigger>
            <SelectContent>
              {productFamilies.map((pf) => (
                <SelectItem key={pf.id} value={pf.id}>
                  {pf.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Field 3: Goods description */}
      <div className="space-y-2">
        <Label htmlFor="goods-description" className="font-semibold text-foreground">
          {t('goodsDescriptionLabel')} <span className="text-destructive">*</span>
        </Label>
        <Textarea
          id="goods-description"
          value={goodsDescription}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setGoodsDescription(e.target.value)}
          required
          placeholder={t('goodsDescriptionPlaceholder')}
          className="text-sm min-h-[90px]"
        />
        <p className="text-[11px] text-muted-foreground">{t('goodsDescriptionHint')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Field 4: Assigned To (shown only if canAssign) */}
        {canAssign ? (
          <div className="space-y-2">
            <Label htmlFor="assigned-to" className="font-semibold text-foreground">
              {t('assignedToLabel')} <span className="text-destructive">*</span>
            </Label>
            <Select value={assignedTo} onValueChange={setAssignedTo}>
              <SelectTrigger id="assigned-to" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {assignees.map((a) => (
                  <SelectItem key={a.userId} value={a.userId}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <input type="hidden" name="assignedTo" value={currentUserId} />
        )}

        {/* Field 5: Initial Stage */}
        <div className="space-y-2">
          <Label htmlFor="initial-stage" className="font-semibold text-foreground">
            {t('initialStageLabel')} <span className="text-destructive">*</span>
          </Label>
          <Select value={stage} onValueChange={(val) => setStage(val as StageKey)}>
            <SelectTrigger id="initial-stage" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ALL_STAGES.map((s) => (
                <SelectItem key={s} value={s}>
                  {tStages(s as Parameters<typeof tStages>[0])}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Optional Field: Client Reference */}
        <div className="space-y-2">
          <Label htmlFor="client-ref" className="font-semibold text-foreground">
            {t('clientReferenceLabel')}{' '}
            <span className="text-muted-foreground text-xs font-normal">({tCommon('optional')})</span>
          </Label>
          <Input
            id="client-ref"
            value={clientReference}
            onChange={(e) => setClientReference(e.target.value)}
            placeholder={t('clientReferencePlaceholder')}
            className="text-sm font-mono"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={loading}
        >
          {tCommon('cancel')}
        </Button>
        <Button type="submit" disabled={loading || !clientId || !goodsDescription.trim()}>
          {loading ? tCommon('loading') : t('createFileSubmit')}
        </Button>
      </div>
    </form>
  );
}
