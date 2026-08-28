/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

let supabaseInstance: SupabaseClient | null = null;

/**
 * Lazily gets the Supabase client instance.
 * Returns null if environment variables are not configured yet,
 * preventing application crash on startup.
 */
export function getSupabase(): SupabaseClient | null {
  if (supabaseInstance) return supabaseInstance;

  const url = (import.meta as any).env.VITE_SUPABASE_URL || '';
  const anonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY || '';

  if (!url || !anonKey) {
    console.warn(
      'Supabase credentials (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are missing in environment.'
    );
    return null;
  }

  try {
    supabaseInstance = createClient(url, anonKey);
    return supabaseInstance;
  } catch (error) {
    console.error('Error initializing Supabase client:', error);
    return null;
  }
}

/**
 * Ensures that the public bucket 'wendy-nail-assets' exists in Supabase.
 * If it doesn't, we attempt to create it.
 */
async function ensureBucketExists(supabase: SupabaseClient): Promise<void> {
  try {
    const { data: buckets, error: listError } = await supabase.storage.listBuckets();
    if (listError) {
      console.warn('Failed to list buckets:', listError);
      return;
    }
    
    const exists = buckets?.some((b) => b.name === 'wendy-nail-assets');
    if (exists) return;

    const { error: createError } = await supabase.storage.createBucket('wendy-nail-assets', {
      public: true,
      fileSizeLimit: 10485760, // 10MB limit
    });
    
    if (createError) {
      console.warn('Could not create bucket "wendy-nail-assets":', createError);
    }
  } catch (e) {
    console.warn('Exception while ensuring bucket exists:', e);
  }
}

/**
 * Helper to convert a dataURI base64 string to a Blob.
 */
export function base64ToBlob(base64Str: string): Blob {
  const parts = base64Str.split(',');
  const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/png';
  const bstr = atob(parts[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

/**
 * Compresses an image and converts it to WebP format using a canvas.
 * Falls back to JPEG if WebP generation isn't supported.
 */
export function compressImageToBlob(
  base64Str: string,
  maxDimension: number,
  quality: number = 0.8
): Promise<{ blob: Blob; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = base64Str;
    img.onload = () => {
      let width = img.width;
      let height = img.height;

      // Calculate new dimensions keeping the aspect ratio
      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        // Try WebP first
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve({ blob, mimeType: 'image/webp' });
            } else {
              // Fallback to JPEG if WebP blob generation fails
              canvas.toBlob(
                (jpegBlob) => {
                  if (jpegBlob) {
                    resolve({ blob: jpegBlob, mimeType: 'image/jpeg' });
                  } else {
                    reject(new Error('Canvas conversion to Blob failed.'));
                  }
                },
                'image/jpeg',
                quality
              );
            }
          },
          'image/webp',
          quality
        );
      } else {
        reject(new Error('Could not get 2D context from canvas.'));
      }
    };
    img.onerror = () => {
      reject(new Error('Failed to load image for compression.'));
    };
  });
}

/**
 * Uploads an image or video asset to Supabase Storage and returns the public URL.
 */
export async function uploadAssetToSupabase(
  base64OrFile: string | File | Blob,
  folder: 'logos' | 'categories' | 'services' | 'videos',
  customFileName?: string
): Promise<string> {
  const supabase = getSupabase();
  if (!supabase) {
    throw new Error('Supabase no está configurado o no se pudo inicializar.');
  }

  // Ensure bucket exists
  await ensureBucketExists(supabase);

  let blob: Blob;
  let mimeType = 'image/webp';
  let fileExtension = 'webp';

  if (base64OrFile instanceof File) {
    blob = base64OrFile;
    mimeType = base64OrFile.type;
    fileExtension = base64OrFile.name.split('.').pop() || 'png';
  } else if (base64OrFile instanceof Blob) {
    blob = base64OrFile;
    mimeType = base64OrFile.type;
    if (mimeType.includes('mp4')) fileExtension = 'mp4';
    else if (mimeType.includes('webm')) fileExtension = 'webm';
    else if (mimeType.includes('webp')) fileExtension = 'webp';
    else if (mimeType.includes('jpeg') || mimeType.includes('jpg')) fileExtension = 'jpg';
    else if (mimeType.includes('png')) fileExtension = 'png';
    else fileExtension = mimeType.split('/')[1] || 'bin';
  } else if (typeof base64OrFile === 'string' && base64OrFile.startsWith('data:')) {
    if (folder === 'videos') {
      blob = base64ToBlob(base64OrFile);
      mimeType = blob.type;
      if (mimeType.includes('webm')) fileExtension = 'webm';
      else fileExtension = 'mp4';
    } else {
      // Determine target dimension based on type
      let maxDimension = 800;
      if (folder === 'logos') maxDimension = 1200;
      if (folder === 'categories') maxDimension = 600;
      if (folder === 'services') maxDimension = 800;

      try {
        const compressed = await compressImageToBlob(base64OrFile, maxDimension, 0.85);
        blob = compressed.blob;
        mimeType = compressed.mimeType;
        fileExtension = mimeType.split('/')[1] || 'webp';
      } catch (err) {
        console.warn('Image compression failed, uploading raw base64 instead:', err);
        blob = base64ToBlob(base64OrFile);
        mimeType = blob.type;
        fileExtension = mimeType.split('/')[1] || 'png';
      }
    }
  } else {
    throw new Error('Formato de recurso no soportado.');
  }

  // Generate unique file path
  const timestamp = Date.now();
  const sanitizedName = customFileName
    ? customFileName.toLowerCase().replace(/[^a-z0-9_-]/g, '_')
    : `${folder}_asset`;
  const fileName = `${sanitizedName}_${timestamp}.${fileExtension}`;
  const filePath = `${folder}/${fileName}`;

  const { error } = await supabase.storage
    .from('wendy-nail-assets')
    .upload(filePath, blob, {
      contentType: mimeType,
      cacheControl: '3600',
      upsert: true,
    });

  if (error) {
    console.error('Error uploading file to Supabase:', error);
    throw error;
  }

  const { data: publicUrlData } = supabase.storage
    .from('wendy-nail-assets')
    .getPublicUrl(filePath);

  if (!publicUrlData?.publicUrl) {
    throw new Error('No se pudo recuperar la URL pública del archivo subido.');
  }

  // Append a cache-buster query parameter
  return `${publicUrlData.publicUrl}?t=${timestamp}`;
}

/**
 * Helper to recover uploaded assets directly by inspecting files in the storage bucket.
 * This ensures that any uploaded images in logos, categories, services, or videos are never lost.
 */
export async function recoverAssetsFromBucket(supabase: SupabaseClient): Promise<any> {
  const recovered: {
    logo?: string;
    categoryIcons?: Record<string, any>;
    serviceIcons?: Record<string, any>;
    introVideo?: string;
  } = {};

  try {
    // 1. Logo
    const { data: logoFiles } = await supabase.storage
      .from('wendy-nail-assets')
      .list('logos', { sortBy: { column: 'created_at', order: 'desc' } });
    if (logoFiles && logoFiles.length > 0) {
      const validLogo = logoFiles.find(f => !f.name.startsWith('.'));
      if (validLogo) {
        const { data: urlData } = supabase.storage
          .from('wendy-nail-assets')
          .getPublicUrl(`logos/${validLogo.name}`);
        if (urlData?.publicUrl) {
          recovered.logo = urlData.publicUrl;
        }
      }
    }

    // 2. Categories
    const { data: catFiles } = await supabase.storage
      .from('wendy-nail-assets')
      .list('categories', { sortBy: { column: 'created_at', order: 'desc' } });
    if (catFiles && catFiles.length > 0) {
      recovered.categoryIcons = {};
      for (const catKey of ['nuevo_set', 'relleno', 'retiro'] as const) {
        const matched = catFiles.find(f => f.name.toLowerCase().includes(catKey));
        if (matched) {
          const { data: urlData } = supabase.storage
            .from('wendy-nail-assets')
            .getPublicUrl(`categories/${matched.name}`);
          if (urlData?.publicUrl) {
            recovered.categoryIcons[catKey] = {
              type: 'image',
              value: urlData.publicUrl,
              scale: 1,
              positionX: 0,
              positionY: 0,
              fitMode: 'cover'
            };
          }
        }
      }
    }

    // 3. Services
    const { data: srvFiles } = await supabase.storage
      .from('wendy-nail-assets')
      .list('services', { sortBy: { column: 'created_at', order: 'desc' } });
    if (srvFiles && srvFiles.length > 0) {
      recovered.serviceIcons = {};
      for (const file of srvFiles) {
        if (file.name.startsWith('.')) continue;
        const { data: urlData } = supabase.storage
          .from('wendy-nail-assets')
          .getPublicUrl(`services/${file.name}`);
        if (urlData?.publicUrl) {
          // Extract serviceId from fileName (e.g. service-set_naturales_12345.webp -> set_naturales)
          let extractedId = file.name.replace(/^service-/, '').replace(/_\d+\.[a-zA-Z0-9]+$/, '');
          if (!extractedId) {
            extractedId = file.name.split('_')[0].replace(/^service-/, '');
          }
          if (extractedId) {
            recovered.serviceIcons[extractedId] = {
              type: 'image',
              value: urlData.publicUrl,
              scale: 1,
              positionX: 0,
              positionY: 0,
              fitMode: 'cover'
            };
          }
        }
      }
    }

    // 4. Video
    const { data: vidFiles } = await supabase.storage
      .from('wendy-nail-assets')
      .list('videos', { sortBy: { column: 'created_at', order: 'desc' } });
    if (vidFiles && vidFiles.length > 0) {
      const validVid = vidFiles.find(f => !f.name.startsWith('.'));
      if (validVid) {
        const { data: urlData } = supabase.storage
          .from('wendy-nail-assets')
          .getPublicUrl(`videos/${validVid.name}`);
        if (urlData?.publicUrl) {
          recovered.introVideo = urlData.publicUrl;
        }
      }
    }
  } catch (e) {
    console.warn('Exception during bucket assets recovery:', e);
  }

  return recovered;
}

/**
 * Helper to download config from storage as a fallback.
 */
async function loadConfigFromStorageFallback(): Promise<any | null> {
  const supabase = getSupabase();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase.storage
      .from('wendy-nail-assets')
      .download('config/config.json');

    if (error) {
      if (error.message?.includes('Object not found') || (error as any).status === 404) {
        return null;
      }
      console.warn('Failed to download config.json from Supabase storage fallback:', error);
      return null;
    }

    if (data) {
      const text = await data.text();
      return JSON.parse(text);
    }
  } catch (err) {
    console.warn('Exception downloading config.json from Supabase storage fallback:', err);
  }
  return null;
}

/**
 * Uploads the config JSON representation to Supabase Storage and updates the app_settings table.
 */
export async function saveConfigToSupabase(configObj: any): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;

  // Make sure to include bucket check
  await ensureBucketExists(supabase);

  // Deep copy/map services to ensure they have the .icon structure requested by the user
  const assets = configObj?.assets || {};
  let services = configObj?.services || [];
  if (services && Array.isArray(services)) {
    services = services.map((s: any) => {
      const mappedService = { ...s };
      // Align with both active and visible
      mappedService.visible = s.activo;
      
      if (assets?.serviceIcons) {
        const customIcon = assets.serviceIcons[s.id];
        if (customIcon) {
          if (customIcon.type === 'image') {
            mappedService.icon = {
              type: 'custom-image',
              url: customIcon.value,
              scale: customIcon.scale ?? 1,
              positionX: customIcon.positionX ?? 0,
              positionY: customIcon.positionY ?? 0,
              fitMode: 'cover'
            };
          } else {
            // Standard lucide icon, do not save custom-image
            delete mappedService.icon;
          }
        } else if (s.icon && s.icon.type === 'custom-image') {
          mappedService.icon = s.icon;
        }
      } else if (s.icon && s.icon.type === 'custom-image') {
        mappedService.icon = s.icon;
      }
      return mappedService;
    });
  }

  // Update configObj with the mapped services
  configObj.services = services;

  // 1. Try to upsert into app_settings table using the unified 'data' column
  const { error: dbError } = await supabase
    .from('app_settings')
    .upsert({
      id: 'wendy-nail-studio',
      data: {
        assets: configObj.assets,
        services: configObj.services,
        social_links: configObj.socialLinks,
        intro_video_url: configObj.assets?.introVideo || '',
        updated_at: new Date().toISOString()
      }
    });

  if (dbError) {
    console.warn('Error saving config to Supabase DB table app_settings:', dbError);
    throw dbError;
  }

  // 2. Also keep the config/config.json file backup in Storage as secondary backup or fallback
  try {
    const jsonStr = JSON.stringify(configObj);
    const blob = new Blob([jsonStr], { type: 'application/json' });

    const { error: storageError } = await supabase.storage
      .from('wendy-nail-assets')
      .upload('config/config.json', blob, {
        contentType: 'application/json',
        cacheControl: '0',
        upsert: true,
      });

    if (storageError) {
      console.warn('Could not save config.json to storage backup:', storageError);
    }
  } catch (err) {
    console.warn('Exception saving config.json to storage backup:', err);
  }
}

/**
 * Loads the config JSON representation from the app_settings table or falls back to Supabase Storage,
 * and recovers any uploaded images directly from storage bucket if necessary.
 */
export async function loadConfigFromSupabase(): Promise<any | null> {
  const supabase = getSupabase();
  if (!supabase) return null;

  let loadedConfig: any = null;

  try {
    console.log('Consultando Supabase Database para cargar configuración remota...');
    const { data: rows, error } = await supabase
      .from('app_settings')
      .select('*');

    if (error) {
      console.warn('Error de SELECT al cargar configuración desde Supabase DB table app_settings:', error);
    } else if (rows && rows.length > 0) {
      const selectedRow = rows.find((r: any) => r.id === 'wendy-nail-studio') || rows[0];
      console.log('Configuración remota seleccionada de DB:', selectedRow);
      
      let settingsData = selectedRow.data || {};
      if (typeof settingsData === 'string') {
        try {
          settingsData = JSON.parse(settingsData);
        } catch (e) {
          console.warn('Error parsing settingsData JSON:', e);
        }
      }
      
      let assetsVal = settingsData.assets !== undefined ? settingsData.assets : selectedRow.assets;
      if (typeof assetsVal === 'string') {
        try { assetsVal = JSON.parse(assetsVal); } catch (e) {}
      }
      
      let servicesVal = settingsData.services !== undefined ? settingsData.services : selectedRow.services;
      if (typeof servicesVal === 'string') {
        try { servicesVal = JSON.parse(servicesVal); } catch (e) {}
      }
      
      let socialLinksVal = settingsData.social_links !== undefined ? settingsData.social_links : selectedRow.social_links;
      if (typeof socialLinksVal === 'string') {
        try { socialLinksVal = JSON.parse(socialLinksVal); } catch (e) {}
      }

      loadedConfig = {
        assets: assetsVal || {},
        services: servicesVal,
        socialLinks: socialLinksVal,
      };
    }
  } catch (err) {
    console.warn('Exception loading config from Supabase DB:', err);
  }

  // Fallback or supplement from Storage config/config.json
  if (!loadedConfig || !loadedConfig.assets || Object.keys(loadedConfig.assets).length === 0) {
    console.log('Intentando cargar desde Supabase Storage fallback config.json...');
    const storageConfig = await loadConfigFromStorageFallback();
    if (storageConfig) {
      loadedConfig = {
        assets: storageConfig.assets || loadedConfig?.assets || {},
        services: storageConfig.services || loadedConfig?.services,
        socialLinks: storageConfig.socialLinks || loadedConfig?.socialLinks,
      };
    }
  }

  // Recover any uploaded assets directly from storage bucket if they exist
  try {
    const bucketAssets = await recoverAssetsFromBucket(supabase);
    if (bucketAssets) {
      if (!loadedConfig) loadedConfig = { assets: {} };
      if (!loadedConfig.assets) loadedConfig.assets = {};

      if (bucketAssets.logo) {
        loadedConfig.assets.logo = bucketAssets.logo;
      }
      if (bucketAssets.introVideo) {
        loadedConfig.assets.introVideo = bucketAssets.introVideo;
      }
      if (bucketAssets.categoryIcons) {
        loadedConfig.assets.categoryIcons = {
          ...(loadedConfig.assets.categoryIcons || {}),
          ...bucketAssets.categoryIcons,
        };
      }
      if (bucketAssets.serviceIcons) {
        loadedConfig.assets.serviceIcons = {
          ...(loadedConfig.assets.serviceIcons || {}),
          ...bucketAssets.serviceIcons,
        };
      }
    }
  } catch (e) {
    console.warn('Bucket recovery pass error:', e);
  }

  return loadedConfig;
}
