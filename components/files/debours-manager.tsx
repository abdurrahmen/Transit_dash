'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import {
  Receipt,
  Plus,
  Edit2,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  Wallet,
  Coins,
  FileCheck2,
  ArrowUpRight,
  ArrowDownLeft,
  DollarSign,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { formatMoney } from '@/lib/format/money';
import { formatDate } from '@/lib/format/dates';
import {
  DEBOURS_CATEGORIES,
  calculateBillingSummary,
  formatBillingStatementText,
  type DeboursItem,
  type DeboursCategoryKey,
} from '@/lib/domain/debours';
import { buildWhatsAppLink } from '@/lib/domain/whatsapp';

export interface DeboursManagerProps {
  fileId: string;
  fileNumber: string;
  clientName: string;
  goodsDescription?: string | null;
  firmName?: string | null;
  debours: DeboursItem[];
  canWrite: boolean;
  isOpen: boolean;
  initialProvisions?: number;
  initialAgencyFees?: number;
  onAdd: (data: {
    category: string;
    description: string;
    amountDzd: number;
    receiptNo?: string;
    paidBy: 'agency' | 'client';
    paidOn?: string;
    status: 'pending' | 'paid' | 'reimbursed';
    notes?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  onUpdate: (
    id: string,
    data: {
      category: string;
      description: string;
      amountDzd: number;
      receiptNo?: string;
      paidBy: 'agency' | 'client';
      paidOn?: string;
      status: 'pending' | 'paid' | 'reimbursed';
      notes?: string;
    }
  ) => Promise<{ success: boolean; error?: string }>;
  onDelete: (id: string) => Promise<{ success: boolean; error?: string }>;
}

export function DeboursManager({
  fileId,
  fileNumber,
  clientName,
  goodsDescription,
  firmName,
  debours,
  canWrite,
  isOpen,
  initialProvisions = 0,
  initialAgencyFees = 45000,
  onAdd,
  onUpdate,
  onDelete,
}: DeboursManagerProps) {
  const t = useTranslations('debours');
  const appLocale = useLocale() as 'fr' | 'ar';
  const isRtl = appLocale === 'ar';

  // State for billing parameters
  const [clientProvisions, setClientProvisions] = React.useState<number>(initialProvisions);
  const [agencyFees, setAgencyFees] = React.useState<number>(initialAgencyFees);
  const [quoteLocale, setQuoteLocale] = React.useState<'fr' | 'ar'>(appLocale);
  const [copied, setCopied] = React.useState<boolean>(false);

  // Modal State
  const [dialogOpen, setDialogOpen] = React.useState<boolean>(false);
  const [editingItem, setEditingItem] = React.useState<DeboursItem | null>(null);
  const [deleteId, setDeleteId] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState<boolean>(false);

  // Form Fields
  const [category, setCategory] = React.useState<string>('customs_duties');
  const [description, setDescription] = React.useState<string>('');
  const [amountDzd, setAmountDzd] = React.useState<string>('');
  const [receiptNo, setReceiptNo] = React.useState<string>('');
  const [paidBy, setPaidBy] = React.useState<'agency' | 'client'>('agency');
  const [paidOn, setPaidOn] = React.useState<string>('');
  const [status, setStatus] = React.useState<'pending' | 'paid' | 'reimbursed'>('paid');
  const [notes, setNotes] = React.useState<string>('');

  // Category change sets default description if empty
  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat);
    const def = DEBOURS_CATEGORIES.find((c) => c.key === newCat);
    if (def && (!description || description.trim() === '')) {
      setDescription(isRtl ? def.defaultDescriptionAr : def.defaultDescriptionFr);
    }
  };

  const handleOpenAdd = () => {
    const def = DEBOURS_CATEGORIES[0];
    setEditingItem(null);
    setCategory(def.key);
    setDescription(isRtl ? def.defaultDescriptionAr : def.defaultDescriptionFr);
    setAmountDzd('');
    setReceiptNo('');
    setPaidBy('agency');
    setPaidOn(new Date().toISOString().split('T')[0]);
    setStatus('paid');
    setNotes('');
    setDialogOpen(true);
  };

  const handleOpenEdit = (item: DeboursItem) => {
    setEditingItem(item);
    setCategory(item.category);
    setDescription(item.description);
    setAmountDzd(String(item.amount_dzd));
    setReceiptNo(item.receipt_no || '');
    setPaidBy(item.paid_by);
    setPaidOn(item.paid_on || '');
    setStatus(item.status);
    setNotes(item.notes || '');
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amountDzd);
    if (isNaN(numAmount) || numAmount < 0) {
      toast.error(t('invalidAmount'));
      return;
    }
    if (!description.trim()) {
      toast.error(t('descriptionRequired'));
      return;
    }

    setLoading(true);
    try {
      const payload = {
        category,
        description: description.trim(),
        amountDzd: numAmount,
        receiptNo: receiptNo.trim() || undefined,
        paidBy,
        paidOn: paidOn.trim() || undefined,
        status,
        notes: notes.trim() || undefined,
      };

      if (editingItem) {
        const res = await onUpdate(editingItem.id, payload);
        if (res.success) {
          toast.success(t('updateSuccess'));
          setDialogOpen(false);
        } else {
          toast.error(res.error || t('errorOccurred'));
        }
      } else {
        const res = await onAdd(payload);
        if (res.success) {
          toast.success(t('addSuccess'));
          setDialogOpen(false);
        } else {
          toast.error(res.error || t('errorOccurred'));
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteId) return;
    setLoading(true);
    try {
      const res = await onDelete(deleteId);
      if (res.success) {
        toast.success(t('deleteSuccess'));
      } else {
        toast.error(res.error || t('errorOccurred'));
      }
    } finally {
      setLoading(false);
      setDeleteId(null);
    }
  };

  // Compute live billing summary
  const summary = React.useMemo(
    () => calculateBillingSummary(debours, clientProvisions, agencyFees, 19),
    [debours, clientProvisions, agencyFees]
  );

  // Formatted statement text
  const statementText = React.useMemo(
    () =>
      formatBillingStatementText(summary, debours, {
        fileNumber,
        clientName,
        goodsDescription,
        firmName,
        locale: quoteLocale,
      }),
    [summary, debours, fileNumber, clientName, goodsDescription, firmName, quoteLocale]
  );

  // Copy statement to clipboard
  const handleCopyStatement = async () => {
    try {
      await navigator.clipboard.writeText(statementText);
      setCopied(true);
      toast.success(t('statementCopied'));
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error('Erreur lors de la copie');
    }
  };

  // Share via WhatsApp
  const handleShareWhatsApp = () => {
    const link = buildWhatsAppLink('', statementText);
    window.open(link, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Débours Réels */}
        <Card className="bg-card">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs">
              <span>{t('totalDebours')}</span>
              <Receipt className="size-4 text-primary" />
            </div>
            <div className="text-xl font-bold font-mono text-foreground">
              {formatMoney(summary.totalDeboursPaid, appLocale)}
            </div>
            <div className="text-xs text-muted-foreground flex items-center justify-between">
              <span>{debours.length} {t('records')}</span>
              {summary.totalDeboursPending > 0 && (
                <span className="text-warning">
                  +{formatMoney(summary.totalDeboursPending, appLocale)} {t('pendingShort')}
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Provisions Reçues du Client */}
        <Card className="bg-card">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs">
              <span>{t('clientProvisions')}</span>
              <Wallet className="size-4 text-primary" />
            </div>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min="0"
                step="1000"
                value={clientProvisions}
                onChange={(e) => setClientProvisions(parseFloat(e.target.value) || 0)}
                className="font-mono text-sm h-8 font-bold text-foreground"
              />
            </div>
            <div className="text-xs text-muted-foreground">
              {t('provisionsHelp')}
            </div>
          </CardContent>
        </Card>

        {/* Honoraires de Transit */}
        <Card className="bg-card">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs">
              <span>{t('agencyFees')}</span>
              <FileCheck2 className="size-4 text-primary" />
            </div>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min="0"
                step="500"
                value={agencyFees}
                onChange={(e) => setAgencyFees(parseFloat(e.target.value) || 0)}
                className="font-mono text-sm h-8 font-bold text-foreground"
              />
            </div>
            <div className="text-xs text-muted-foreground flex items-center justify-between">
              <span>TVA 19% :</span>
              <span className="font-mono">{formatMoney(summary.vatOnFees, appLocale)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Solde Net à Récupérer / Restituer */}
        <Card className={`border ${summary.balanceDue > 0 ? 'border-primary/30 bg-primary/5' : summary.balanceDue < 0 ? 'border-success-subtle bg-success-subtle/20' : 'bg-card'}`}>
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
              <span>{t('balanceDue')}</span>
              {summary.balanceDue > 0 ? (
                <ArrowUpRight className="size-4 text-primary" />
              ) : summary.balanceDue < 0 ? (
                <ArrowDownLeft className="size-4 text-success" />
              ) : (
                <Check className="size-4 text-muted-foreground" />
              )}
            </div>
            <div className={`text-xl font-bold font-mono ${summary.balanceDue > 0 ? 'text-primary' : summary.balanceDue < 0 ? 'text-success' : 'text-foreground'}`}>
              {formatMoney(Math.abs(summary.balanceDue), appLocale)}
            </div>
            <div className="text-xs font-medium">
              {summary.balanceDue > 0 ? (
                <span className="text-primary">{t('clientOwes')}</span>
              ) : summary.balanceDue < 0 ? (
                <span className="text-success">{t('refundToClient')}</span>
              ) : (
                <span className="text-muted-foreground">{t('fullySettled')}</span>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card>
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Receipt className="size-4 text-primary" />
              {t('expensesList')}
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t('expensesListDesc')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Bilingual Statement Buttons */}
            <div className="flex items-center gap-1 border border-border rounded-md p-0.5">
              <Button
                type="button"
                variant={quoteLocale === 'fr' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setQuoteLocale('fr')}
                className="h-6 px-2 text-xs"
              >
                FR
              </Button>
              <Button
                type="button"
                variant={quoteLocale === 'ar' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setQuoteLocale('ar')}
                className="h-6 px-2 text-xs"
              >
                عربي
              </Button>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyStatement}
              className="h-8 text-xs flex items-center gap-1.5"
            >
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              <span className="hidden md:inline">{t('copyStatement')}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleShareWhatsApp}
              className="h-8 text-xs flex items-center gap-1.5 text-success hover:text-success hover:bg-success-subtle"
            >
              <ExternalLink className="size-3.5" />
              <span className="hidden md:inline">{t('shareWhatsApp')}</span>
            </Button>

            {isOpen && canWrite && (
              <Button
                type="button"
                size="sm"
                onClick={handleOpenAdd}
                className="h-8 text-xs flex items-center gap-1.5"
              >
                <Plus className="size-3.5" />
                <span>{t('addExpense')}</span>
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">{t('thCategory')}</TableHead>
                  <TableHead className="text-xs">{t('thDescription')}</TableHead>
                  <TableHead className="text-xs">{t('thReceiptNo')}</TableHead>
                  <TableHead className="text-xs">{t('thPaidOn')}</TableHead>
                  <TableHead className="text-xs">{t('thPaidBy')}</TableHead>
                  <TableHead className="text-xs">{t('thStatus')}</TableHead>
                  <TableHead className="text-end text-xs">{t('thAmount')}</TableHead>
                  {isOpen && canWrite && (
                    <TableHead className="text-end text-xs w-20">{t('thActions')}</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {debours.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={isOpen && canWrite ? 8 : 7}
                      className="text-center py-8 text-xs text-muted-foreground"
                    >
                      {t('noExpensesYet')}
                    </TableCell>
                  </TableRow>
                ) : (
                  debours.map((item) => {
                    const catDef = DEBOURS_CATEGORIES.find((c) => c.key === item.category);
                    const catLabel = catDef ? (isRtl ? catDef.labelAr : catDef.labelFr) : item.category;

                    return (
                      <TableRow key={item.id}>
                        <TableCell className="text-xs font-medium">
                          <Badge variant="outline" className="text-xs font-normal">
                            {catLabel}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs max-w-xs truncate">
                          <span className="font-medium text-foreground">{item.description}</span>
                          {item.notes && (
                            <span className="block text-muted-foreground text-xs italic truncate">
                              {item.notes}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs font-mono">
                          {item.receipt_no || '—'}
                        </TableCell>
                        <TableCell className="text-xs">
                          {item.paid_on ? formatDate(item.paid_on, 'short', appLocale) : '—'}
                        </TableCell>
                        <TableCell className="text-xs">
                          {item.paid_by === 'agency' ? (
                            <Badge variant="secondary" className="text-xs">
                              {t('paidByAgency')}
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs">
                              {t('paidByClient')}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-xs">
                          {item.status === 'paid' && (
                            <span className="inline-flex items-center gap-1 text-xs text-primary font-medium">
                              <span className="size-1.5 rounded-full bg-primary" />
                              {t('statusPaid')}
                            </span>
                          )}
                          {item.status === 'pending' && (
                            <span className="inline-flex items-center gap-1 text-xs text-warning font-medium">
                              <span className="size-1.5 rounded-full bg-warning" />
                              {t('statusPending')}
                            </span>
                          )}
                          {item.status === 'reimbursed' && (
                            <span className="inline-flex items-center gap-1 text-xs text-success font-medium">
                              <span className="size-1.5 rounded-full bg-success" />
                              {t('statusReimbursed')}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-end font-mono font-semibold text-xs text-foreground">
                          {formatMoney(item.amount_dzd, appLocale)}
                        </TableCell>
                        {isOpen && canWrite && (
                          <TableCell className="text-end">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => handleOpenEdit(item)}
                                className="size-7"
                              >
                                <Edit2 className="size-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => setDeleteId(item.id)}
                                className="size-7 text-destructive hover:text-destructive hover:bg-destructive-subtle"
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">
              {editingItem ? t('editExpenseTitle') : t('addExpenseTitle')}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Category */}
            <div className="space-y-1.5">
              <Label htmlFor="category" className="text-xs">
                {t('thCategory')}
              </Label>
              <Select value={category} onValueChange={handleCategoryChange}>
                <SelectTrigger id="category" className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEBOURS_CATEGORIES.map((c) => (
                    <SelectItem key={c.key} value={c.key} className="text-xs">
                      {isRtl ? c.labelAr : c.labelFr}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-xs">
                {t('thDescription')}
              </Label>
              <Input
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                className="text-xs"
                placeholder={t('descriptionPlaceholder')}
              />
            </div>

            {/* Amount DZD & Receipt No */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="amountDzd" className="text-xs">
                  {t('thAmount')} (DZD)
                </Label>
                <Input
                  id="amountDzd"
                  type="number"
                  min="0"
                  step="any"
                  value={amountDzd}
                  onChange={(e) => setAmountDzd(e.target.value)}
                  required
                  className="font-mono text-xs"
                  placeholder="0.00"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="receiptNo" className="text-xs">
                  {t('thReceiptNo')}
                </Label>
                <Input
                  id="receiptNo"
                  value={receiptNo}
                  onChange={(e) => setReceiptNo(e.target.value)}
                  className="font-mono text-xs"
                  placeholder="QUIT-..."
                />
              </div>
            </div>

            {/* Paid On Date & Paid By */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="paidOn" className="text-xs">
                  {t('thPaidOn')}
                </Label>
                <Input
                  id="paidOn"
                  type="date"
                  value={paidOn}
                  onChange={(e) => setPaidOn(e.target.value)}
                  className="text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="paidBy" className="text-xs">
                  {t('thPaidBy')}
                </Label>
                <Select value={paidBy} onValueChange={(v) => setPaidBy(v as 'agency' | 'client')}>
                  <SelectTrigger id="paidBy" className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="agency" className="text-xs">{t('paidByAgency')}</SelectItem>
                    <SelectItem value="client" className="text-xs">{t('paidByClient')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Status & Notes */}
            <div className="space-y-1.5">
              <Label htmlFor="status" className="text-xs">
                {t('thStatus')}
              </Label>
              <Select value={status} onValueChange={(v) => setStatus(v as 'pending' | 'paid' | 'reimbursed')}>
                <SelectTrigger id="status" className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="paid" className="text-xs">{t('statusPaid')}</SelectItem>
                  <SelectItem value="pending" className="text-xs">{t('statusPending')}</SelectItem>
                  <SelectItem value="reimbursed" className="text-xs">{t('statusReimbursed')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes" className="text-xs">
                {t('thNotes')}
              </Label>
              <Input
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="text-xs"
                placeholder={t('notesPlaceholder')}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDialogOpen(false)}
                disabled={loading}
                className="text-xs"
              >
                {t('cancel')}
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={loading}
                className="text-xs"
              >
                {editingItem ? t('saveChanges') : t('createExpense')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title={t('deleteTitle')}
        description={t('deleteDesc')}
        confirmLabel={t('deleteConfirm')}
        variant="destructive"
        onConfirm={handleDeleteConfirm}
        isLoading={loading}
      />
    </div>
  );
}
