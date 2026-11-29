'use server';

import { revalidatePath } from 'next/cache';
import { getTranslations } from 'next-intl/server';
import { createClient } from '@/lib/supabase/server';
import { getErrorMessageKey } from '@/lib/errors';
import {
  rejectDocumentSchema,
  uploadDocumentSchema,
  UploadDocumentInput,
} from '@/lib/validation/documents';

export async function registerDocumentVersionAction(input: UploadDocumentInput) {
  const t = await getTranslations();
  const parsed = uploadDocumentSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      error: t('errors.validation'),
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const {
    clientId,
    fileId,
    documentTypeId,
    title,
    storagePath,
    originalName,
    mimeType,
    sizeBytes,
    documentId,
  } = parsed.data;

  const supabase = await createClient();

  const { data, error } = await supabase.rpc('register_document_version', {
    p_client_id: clientId,
    p_file_id: fileId || null,
    p_document_type_id: documentTypeId,
    p_title: title || null,
    p_storage_path: storagePath,
    p_original_name: originalName,
    p_mime_type: mimeType,
    p_size_bytes: sizeBytes,
    p_document_id: documentId || null,
  });

  if (error) {
    return {
      success: false,
      error: t(getErrorMessageKey(error)),
    };
  }

  if (fileId) {
    revalidatePath(`/files/${fileId}`);
    revalidatePath(`/files/${fileId}/edit`);
  }
  revalidatePath(`/clients/${clientId}`);
  revalidatePath('/files');
  revalidatePath('/documents');

  return {
    success: true,
    data: data as {
      document_id: string;
      version_id: string;
      version_no: number;
    },
  };
}

export async function verifyDocumentAction(versionId: string, contextPath?: string) {
  const t = await getTranslations();
  const supabase = await createClient();

  const { error } = await supabase.rpc('verify_document', {
    p_version_id: versionId,
  });

  if (error) {
    return {
      success: false,
      error: t(getErrorMessageKey(error)),
    };
  }

  if (contextPath) {
    revalidatePath(contextPath);
  }
  revalidatePath('/documents');
  revalidatePath('/files');

  return { success: true };
}

export async function rejectDocumentAction(
  versionId: string,
  reason: string,
  contextPath?: string
) {
  const t = await getTranslations();
  const parsed = rejectDocumentSchema.safeParse({ versionId, reason });

  if (!parsed.success) {
    return {
      success: false,
      error: t('errors.validation'),
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();

  const { error } = await supabase.rpc('reject_document', {
    p_version_id: versionId,
    p_reason: parsed.data.reason,
  });

  if (error) {
    return {
      success: false,
      error: t(getErrorMessageKey(error)),
    };
  }

  if (contextPath) {
    revalidatePath(contextPath);
  }
  revalidatePath('/documents');
  revalidatePath('/files');

  return { success: true };
}

export async function deleteDocumentAction(documentId: string, contextPath?: string) {
  const t = await getTranslations();
  const supabase = await createClient();

  const { error } = await supabase.rpc('delete_document', {
    p_document_id: documentId,
  });

  if (error) {
    return {
      success: false,
      error: t(getErrorMessageKey(error)),
    };
  }

  if (contextPath) {
    revalidatePath(contextPath);
  }
  revalidatePath('/documents');
  revalidatePath('/files');

  return { success: true };
}
