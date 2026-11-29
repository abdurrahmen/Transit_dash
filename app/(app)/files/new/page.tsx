import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getContext, can } from '@/lib/auth/context';
import { PageHeader } from '@/components/ui/page-header';
import { NoPermission } from '@/components/ui/no-permission';
import { FileCreateForm } from '@/components/files/file-create-form';
import type { AssigneeOption } from '@/components/files/file-header-actions';
import type { ClientOption } from '@/components/ui/client-combobox';

interface NewFilePageProps {
  searchParams: Promise<{
    client?: string;
  }>;
}

export default async function NewFilePage({ searchParams }: NewFilePageProps) {
  const t = await getTranslations('files.new');
  const params = await searchParams;
  const context = await getContext();

  if (!can(context, 'files.create')) {
    return <NoPermission />;
  }

  const supabase = await createClient();

  // 1. Fetch active clients
  const { data: clients } = await supabase
    .from('clients')
    .select('id, name, nif, city, archived_at')
    .is('archived_at', null)
    .order('name');

  // 2. Fetch active product families
  const { data: families } = await supabase
    .from('product_families')
    .select('id, name')
    .is('archived_at', null)
    .order('name');

  // 3. Fetch active team members if user has files.assign
  const canAssign = can(context, 'files.assign');
  let assignees: AssigneeOption[] = [];
  if (canAssign) {
    const { data: members } = await supabase
      .from('team_members')
      .select('user_id, full_name, status')
      .eq('status', 'active');
    assignees = (members || []).map((m) => ({
      userId: m.user_id,
      name: m.full_name,
    }));
  }

  const canCreateClient = can(context, 'clients.write');

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <PageHeader
        title={t('pageTitle')}
        description={t('pageDescription')}
      />

      <div className="bg-card border rounded-lg p-6 shadow-2xs">
        <FileCreateForm
          clients={(clients as ClientOption[]) || []}
          productFamilies={families || []}
          assignees={assignees}
          currentUserId={context?.user?.id || ''}
          canAssign={canAssign}
          canCreateClient={canCreateClient}
          preselectedClientId={params.client}
        />
      </div>
    </div>
  );
}
