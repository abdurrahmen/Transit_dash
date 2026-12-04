import { NextRequest, NextResponse } from 'next/server';
import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{
    versionId: string;
  }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { versionId } = await context.params;

  if (!versionId) {
    return new NextResponse('Version ID required', { status: 400 });
  }

  const supabase = await createClient();

  // 1. Verify user session
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  // 2. Fetch the document version (protected by RLS)
  const { data: version, error } = await supabase
    .from('document_versions')
    .select(`
      id,
      storage_path,
      original_name,
      mime_type,
      document_id
    `)
    .eq('id', versionId)
    .single();

  if (error || !version) {
    return new NextResponse('Document version not found or access denied', { status: 404 });
  }

  // 3. PDFs and images show in the browser inline; other types download under original name
  const isInline = ['application/pdf', 'image/jpeg', 'image/png'].includes(version.mime_type);

  // 4. Create 60-second signed URL
  const { data: signedData, error: signError } = await supabase.storage
    .from('documents')
    .createSignedUrl(version.storage_path, 60, {
      download: isInline ? undefined : version.original_name,
    });

  if (signError || !signedData?.signedUrl) {
    return new NextResponse('Failed to generate download URL', { status: 500 });
  }

  // 5. Call log_access to record audit trail — fail closed if audit logging fails
  const { error: logError } = await supabase.rpc('log_access', {
    p_entity_type: 'document_versions',
    p_entity_id: versionId,
  });

  if (logError) {
    console.error('Failed to record document download access log', {
      versionId,
      error: logError,
    });
    const tErrors = await getTranslations('errors');
    return new NextResponse(tErrors('accessLogUnavailable'), {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  // 6. Redirect to signed storage URL
  return NextResponse.redirect(signedData.signedUrl, 307);
}
