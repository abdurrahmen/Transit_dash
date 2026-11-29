import React from 'react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { getContext, can } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import { NoPermission } from '@/components/ui/no-permission';
import { PageHeader } from '@/components/ui/page-header';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FamiliesEditor, type ProductFamilyItem, type DocTypeItem, type MatrixMap } from './families-editor';
import { DocumentTypesTable } from './document-types-table';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('checklists');
  return { title: `${t('title')} · Transit DZ` };
}

export default async function ChecklistsSettingsPage() {
  const context = await getContext();
  if (!can(context, 'checklists.manage') || !context?.firm?.id) {
    return <NoPermission />;
  }

  const firmId = context.firm.id;
  const supabase = await createClient();

  // 1. Fetch families
  const { data: familiesData } = await supabase
    .from('product_families')
    .select('id, name, description, archived_at')
    .eq('firm_id', firmId)
    .order('created_at', { ascending: true });

  // 2. Fetch document types
  const { data: docTypesData } = await supabase
    .from('document_types')
    .select('id, name, scope, sort, archived_at')
    .eq('firm_id', firmId)
    .order('sort', { ascending: true })
    .order('created_at', { ascending: true });

  // 3. Fetch matrix (family documents)
  const { data: matrixData } = await supabase
    .from('product_family_documents')
    .select('product_family_id, document_type_id, required');

  const matrix: MatrixMap = {};
  const requiredCounts: Record<string, number> = {};

  if (matrixData) {
    for (const row of matrixData) {
      if (!matrix[row.product_family_id]) {
        matrix[row.product_family_id] = {};
      }
      matrix[row.product_family_id][row.document_type_id] = row.required;
      if (row.required) {
        requiredCounts[row.product_family_id] =
          (requiredCounts[row.product_family_id] || 0) + 1;
      }
    }
  }

  const families: ProductFamilyItem[] = (familiesData || []).map((f) => ({
    id: f.id,
    name: f.name,
    description: f.description,
    archived_at: f.archived_at,
    required_count: requiredCounts[f.id] || 0,
  }));

  const documentTypes: DocTypeItem[] = (docTypesData || []).map((d) => ({
    id: d.id,
    name: d.name,
    scope: d.scope as 'file' | 'client',
    sort: d.sort,
    archived_at: d.archived_at,
  }));

  const t = await getTranslations('checklists');

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('description')}
      />

      <Tabs defaultValue="families" className="space-y-6">
        <TabsList>
          <TabsTrigger value="families">{t('familiesTab')}</TabsTrigger>
          <TabsTrigger value="documentTypes">{t('documentTypesTab')}</TabsTrigger>
        </TabsList>

        <TabsContent value="families">
          <FamiliesEditor
            families={families}
            documentTypes={documentTypes}
            matrix={matrix}
          />
        </TabsContent>

        <TabsContent value="documentTypes">
          <DocumentTypesTable documentTypes={documentTypes} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
