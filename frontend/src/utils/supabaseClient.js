import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Upload gambar ke bucket 'product-images' Supabase Storage.
 * @param {File} file - File gambar dari input <input type="file" />
 * @param {string} folder - Sub-folder tujuan ('products', 'qris', 'payments', atau 'profiles')
 * @returns {Promise<string>} Public URL gambar yang siap disimpan ke TiDB Cloud
 */
export async function uploadImageToSupabase(file, folder = 'products') {
  if (!file) return null;

  const fileExt = file.name.split('.').pop();
  const uniqueName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
  const filePath = `${folder}/${uniqueName}`;

  const { error: uploadError } = await supabase.storage
    .from('product-images')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Gagal upload gambar: ${uploadError.message}`);
  }

  const { data } = supabase.storage
    .from('product-images')
    .getPublicUrl(filePath);

  return data.publicUrl;
}