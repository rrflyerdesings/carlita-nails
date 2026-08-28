/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import defaultLogo from '../screens/logocarlita.png';
import defaultIntroVideo from '../screens/video.mp4';
import { CONFIG, Service } from '../config/config';
import { 
  getSupabase, 
  uploadAssetToSupabase, 
  saveConfigToSupabase, 
  loadConfigFromSupabase 
} from '../utils/supabase';

export interface AssetInfo {
  type: 'icon' | 'image';
  value: string; // Icon name from Lucide (e.g., 'Sparkles') or a base64 image data string OR a URL!
  scale?: number;
  positionX?: number;
  positionY?: number;
  fitMode?: 'cover';
}

export interface AssetConfig {
  logo: string;
  categoryIcons: {
    nuevo_set: AssetInfo;
    relleno: AssetInfo;
    retiro: AssetInfo;
  };
  serviceIcons: Record<string, AssetInfo>;
  introVideo: string;
}

export const DEFAULT_ASSETS: AssetConfig = {
  logo: defaultLogo,
  categoryIcons: {
    nuevo_set: { type: 'icon', value: 'Sparkles' },
    relleno: { type: 'icon', value: 'RefreshCw' },
    retiro: { type: 'icon', value: 'Trash2' },
  },
  serviceIcons: {
    set_naturales: { type: 'icon', value: 'Sparkles' },
    set_baby_boomer: { type: 'icon', value: 'Heart' },
    set_full_cover: { type: 'icon', value: 'Sparkles' },
    set_milky: { type: 'icon', value: 'Layers' },
    set_french_perfecto: { type: 'icon', value: 'Smile' },
    set_esmaltado: { type: 'icon', value: 'Palette' },
    set_encapsuladas: { type: 'icon', value: 'Gem' },
    set_french_esmalte: { type: 'icon', value: 'Star' },
    ret_acrilico: { type: 'icon', value: 'Trash2' },
    ret_gel: { type: 'icon', value: 'Sparkles' },
    ret_calcio_rubber: { type: 'icon', value: 'ShieldCheck' },
  },
  introVideo: defaultIntroVideo,
};

const LOCAL_STORAGE_KEY_ASSETS = 'wendyNailAssets';
const LOCAL_STORAGE_KEY_SERVICES = 'wendyNailServices';
const LOCAL_STORAGE_KEY_SOCIAL = 'wendyNailSocialLinks';

interface AssetContextType {
  savedAssets: AssetConfig;
  draftAssets: AssetConfig;
  savedServices: Service[];
  draftServices: Service[];
  savedSocialLinks: { tiktok: string; instagram: string };
  draftSocialLinks: { tiktok: string; instagram: string };
  isPreviewMode: boolean;
  isSaving: boolean;
  setIsPreviewMode: (val: boolean) => void;
  updateDraftLogo: (base64: string) => void;
  updateDraftCategoryIcon: (category: 'nuevo_set' | 'relleno' | 'retiro', info: AssetInfo) => void;
  updateDraftServiceIcon: (serviceId: string, info: AssetInfo) => void;
  updateDraftIntroVideo: (video: string) => void;
  restoreOriginal: (type: 'logo' | 'category' | 'service' | 'video', id?: string) => void;
  saveChanges: () => Promise<{ success: boolean; error?: string }>;
  cancelChanges: () => void;
  getLogo: () => string;
  getCategoryIcon: (category: 'nuevo_set' | 'relleno' | 'retiro') => AssetInfo;
  getServiceIcon: (serviceId: string, fallbackEmoji: string) => AssetInfo;
  getIntroVideo: () => string;
  
  // New service and social actions
  getServices: () => Service[];
  getSocialLinks: () => { tiktok: string; instagram: string };
  updateDraftServices: (services: Service[]) => void;
  updateDraftSocialLinks: (links: { tiktok: string; instagram: string }) => void;
  restoreOriginalServices: () => void;
  restoreOriginalSocialLinks: () => void;

  // Migration action & helper
  hasLocalResources: () => boolean;
  migrateLocalAssets: () => Promise<{ success: boolean; error?: string }>;
}

const AssetContext = createContext<AssetContextType | undefined>(undefined);

export function AssetProvider({ children }: { children: React.ReactNode }) {
  const [savedAssets, setSavedAssets] = useState<AssetConfig>(DEFAULT_ASSETS);
  const [draftAssets, setDraftAssets] = useState<AssetConfig>(DEFAULT_ASSETS);
  
  const [savedServices, setSavedServices] = useState<Service[]>(CONFIG.servicios);
  const [draftServices, setDraftServices] = useState<Service[]>(CONFIG.servicios);

  const [savedSocialLinks, setSavedSocialLinks] = useState<{ tiktok: string; instagram: string }>({
    tiktok: CONFIG.socialLinks?.tiktok || '',
    instagram: CONFIG.socialLinks?.instagram || ''
  });
  const [draftSocialLinks, setDraftSocialLinks] = useState<{ tiktok: string; instagram: string }>({
    tiktok: CONFIG.socialLinks?.tiktok || '',
    instagram: CONFIG.socialLinks?.instagram || ''
  });

  const [isPreviewMode, setIsPreviewMode] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Load from local storage immediately, then fetch remote storage on mount
  useEffect(() => {
    // 1. Initial Synchronous Local Load to prevent empty state or image loss
    let localAssets: AssetConfig | null = null;
    let localServices: Service[] | null = null;
    let localSocial: { tiktok: string; instagram: string } | null = null;

    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY_ASSETS) ||
                     localStorage.getItem('wendy_assets') ||
                     localStorage.getItem('wendy_nail_assets') ||
                     localStorage.getItem('wendy_config') ||
                     localStorage.getItem('wendyAssets');
      if (stored) {
        const parsed = JSON.parse(stored);
        localAssets = {
          logo: parsed.logo || DEFAULT_ASSETS.logo,
          categoryIcons: {
            nuevo_set: parsed.categoryIcons?.nuevo_set || DEFAULT_ASSETS.categoryIcons.nuevo_set,
            relleno: parsed.categoryIcons?.relleno || DEFAULT_ASSETS.categoryIcons.relleno,
            retiro: parsed.categoryIcons?.retiro || DEFAULT_ASSETS.categoryIcons.retiro,
          },
          serviceIcons: {
            ...DEFAULT_ASSETS.serviceIcons,
            ...(parsed.serviceIcons || {}),
          },
          introVideo: parsed.introVideo || DEFAULT_ASSETS.introVideo,
        };
        setSavedAssets(localAssets);
        setDraftAssets(localAssets);
      }
    } catch (e) {
      console.error('Failed to load initial wendyNailAssets from localStorage', e);
    }

    try {
      const storedServices = localStorage.getItem(LOCAL_STORAGE_KEY_SERVICES) ||
                             localStorage.getItem('wendy_services') ||
                             localStorage.getItem('wendyServices');
      if (storedServices) {
        const parsedServices = JSON.parse(storedServices);
        if (Array.isArray(parsedServices) && parsedServices.length > 0) {
          localServices = parsedServices;
          setSavedServices(parsedServices);
          setDraftServices(parsedServices);
        }
      }
    } catch (e) {
      console.error('Failed to load initial wendyNailServices from localStorage', e);
    }

    try {
      const storedSocial = localStorage.getItem(LOCAL_STORAGE_KEY_SOCIAL) ||
                           localStorage.getItem('wendy_social') ||
                           localStorage.getItem('wendySocialLinks');
      if (storedSocial) {
        const parsedSocial = JSON.parse(storedSocial);
        if (parsedSocial && typeof parsedSocial === 'object') {
          localSocial = {
            tiktok: parsedSocial.tiktok || '',
            instagram: parsedSocial.instagram || ''
          };
          setSavedSocialLinks(localSocial);
          setDraftSocialLinks(localSocial);
        }
      }
    } catch (e) {
      console.error('Failed to load initial wendyNailSocialLinks from localStorage', e);
    }

    // 2. Fetch Remote Config from Supabase and Smart-Merge
    async function loadConfig() {
      try {
        const remote = await loadConfigFromSupabase();
        if (remote) {
          console.log('Successfully loaded config from Supabase:', remote);
          const { assets: remoteAssets, services: remoteServices, socialLinks: remoteSocial } = remote;

          // Helper to check if a value is a custom image (url, base64, custom-image)
          const isCustomImage = (val: any): boolean => {
            if (!val) return false;
            if (typeof val === 'string') {
              const str = val.trim();
              return (
                str.startsWith('http://') ||
                str.startsWith('https://') ||
                str.startsWith('data:') ||
                str.startsWith('/') ||
                str.startsWith('blob:') ||
                /\.(png|jpe?g|webp|svg|gif|avif)($|\?)/i.test(str)
              );
            }
            if (typeof val === 'object') {
              if (val.type === 'image' && val.value) return true;
              if (val.type === 'custom-image' && (val.url || val.value)) return true;
              if (typeof val.value === 'string' && isCustomImage(val.value)) return true;
              if (typeof val.url === 'string' && isCustomImage(val.url)) return true;
              if (typeof val.src === 'string' && isCustomImage(val.src)) return true;
            }
            return false;
          };

          const toAssetInfo = (val: any, fallbackScale = 1, fallbackX = 0, fallbackY = 0): AssetInfo => {
            if (!val) return { type: 'icon', value: 'Sparkles' };
            if (typeof val === 'string') {
              if (isCustomImage(val)) {
                return {
                  type: 'image',
                  value: val,
                  scale: fallbackScale,
                  positionX: fallbackX,
                  positionY: fallbackY,
                  fitMode: 'cover',
                };
              }
              return { type: 'icon', value: val };
            }
            if (typeof val === 'object') {
              const imageSrc = val.value || val.url || (val.type === 'custom-image' ? val.url : '') || val.src;
              if (val.type === 'custom-image' || val.type === 'image' || isCustomImage(imageSrc)) {
                return {
                  type: 'image',
                  value: typeof imageSrc === 'string' ? imageSrc : '',
                  scale: val.scale ?? fallbackScale,
                  positionX: val.positionX ?? fallbackX,
                  positionY: val.positionY ?? fallbackY,
                  fitMode: val.fitMode || 'cover',
                };
              }
              if (val.type === 'icon' || typeof val.value === 'string') {
                return {
                  type: 'icon',
                  value: typeof val.value === 'string' ? val.value : 'Sparkles',
                };
              }
              return val;
            }
            return { type: 'icon', value: 'Sparkles' };
          };

          // Build merged serviceIcons from all possible sources
          const allServiceKeys = new Set([
            ...Object.keys(DEFAULT_ASSETS.serviceIcons),
            ...Object.keys(localAssets?.serviceIcons || {}),
            ...Object.keys(remoteAssets?.serviceIcons || {}),
          ]);

          const mergedServiceIcons: Record<string, AssetInfo> = {};

          for (const key of allServiceKeys) {
            const def = DEFAULT_ASSETS.serviceIcons[key] || { type: 'icon', value: 'Sparkles' };
            const loc = localAssets?.serviceIcons?.[key];
            const rem = remoteAssets?.serviceIcons?.[key];

            // 1. Priority to Remote Image
            if (isCustomImage(rem)) {
              mergedServiceIcons[key] = toAssetInfo(rem);
            }
            // 2. Priority to Local Image (Never overwrite a local custom image with a generic default icon!)
            else if (isCustomImage(loc)) {
              mergedServiceIcons[key] = toAssetInfo(loc);
            }
            // 3. Remote custom Lucide icon
            else if (rem && rem.type === 'icon' && rem.value) {
              mergedServiceIcons[key] = rem;
            }
            // 4. Local custom Lucide icon
            else if (loc && loc.type === 'icon' && loc.value) {
              mergedServiceIcons[key] = loc;
            }
            // 5. Default Icon
            else {
              mergedServiceIcons[key] = def;
            }
          }

          // Also check if remote services array has custom images embedded
          if (remoteServices && Array.isArray(remoteServices)) {
            for (const srv of remoteServices) {
              if (srv && srv.id) {
                if (isCustomImage(srv.icon)) {
                  mergedServiceIcons[srv.id] = toAssetInfo(srv.icon);
                } else if (isCustomImage(srv.icono)) {
                  mergedServiceIcons[srv.id] = toAssetInfo(srv.icono);
                } else if (isCustomImage((srv as any).imagen)) {
                  mergedServiceIcons[srv.id] = toAssetInfo((srv as any).imagen);
                } else if (isCustomImage((srv as any).image)) {
                  mergedServiceIcons[srv.id] = toAssetInfo((srv as any).image);
                }
              }
            }
          }

          // Build merged categoryIcons
          const mergedCategoryIcons: {
            nuevo_set: AssetInfo;
            relleno: AssetInfo;
            retiro: AssetInfo;
          } = {
            nuevo_set: DEFAULT_ASSETS.categoryIcons.nuevo_set,
            relleno: DEFAULT_ASSETS.categoryIcons.relleno,
            retiro: DEFAULT_ASSETS.categoryIcons.retiro,
          };

          for (const catKey of ['nuevo_set', 'relleno', 'retiro'] as const) {
            const def = DEFAULT_ASSETS.categoryIcons[catKey];
            const loc = localAssets?.categoryIcons?.[catKey];
            const rem = remoteAssets?.categoryIcons?.[catKey];

            if (isCustomImage(rem)) {
              mergedCategoryIcons[catKey] = toAssetInfo(rem);
            } else if (isCustomImage(loc)) {
              mergedCategoryIcons[catKey] = toAssetInfo(loc);
            } else if (rem && rem.type === 'icon' && rem.value) {
              mergedCategoryIcons[catKey] = rem;
            } else if (loc && loc.type === 'icon' && loc.value) {
              mergedCategoryIcons[catKey] = loc;
            } else {
              mergedCategoryIcons[catKey] = def;
            }
          }

          // Build merged Logo
          let mergedLogo = DEFAULT_ASSETS.logo;
          if (isCustomImage(remoteAssets?.logo)) {
            mergedLogo = remoteAssets.logo;
          } else if (isCustomImage(localAssets?.logo)) {
            mergedLogo = localAssets.logo;
          } else if (remoteAssets?.logo && typeof remoteAssets.logo === 'string' && remoteAssets.logo.trim() !== '') {
            mergedLogo = remoteAssets.logo;
          } else if (localAssets?.logo && typeof localAssets.logo === 'string' && localAssets.logo.trim() !== '') {
            mergedLogo = localAssets.logo;
          }

          // Build merged Video
          let mergedVideo = DEFAULT_ASSETS.introVideo;
          if (isCustomImage(remoteAssets?.introVideo)) {
            mergedVideo = remoteAssets.introVideo;
          } else if (isCustomImage(localAssets?.introVideo)) {
            mergedVideo = localAssets.introVideo;
          } else if (remoteAssets?.introVideo) {
            mergedVideo = remoteAssets.introVideo;
          } else if (localAssets?.introVideo) {
            mergedVideo = localAssets.introVideo;
          }

          const mergedAssets: AssetConfig = {
            logo: mergedLogo,
            categoryIcons: mergedCategoryIcons,
            serviceIcons: mergedServiceIcons,
            introVideo: mergedVideo,
          };

          setSavedAssets(mergedAssets);
          setDraftAssets(mergedAssets);
          try {
            localStorage.setItem(LOCAL_STORAGE_KEY_ASSETS, JSON.stringify(mergedAssets));
          } catch (e) {
            console.warn('LocalStorage save error:', e);
          }

          // Merged Services
          if (remoteServices && Array.isArray(remoteServices) && remoteServices.length > 0) {
            setSavedServices(remoteServices);
            setDraftServices(remoteServices);
            try {
              localStorage.setItem(LOCAL_STORAGE_KEY_SERVICES, JSON.stringify(remoteServices));
            } catch (e) {}
          }

          // Merged Social Links
          if (remoteSocial) {
            const links = {
              tiktok: remoteSocial.tiktok || localSocial?.tiktok || '',
              instagram: remoteSocial.instagram || localSocial?.instagram || ''
            };
            setSavedSocialLinks(links);
            setDraftSocialLinks(links);
            try {
              localStorage.setItem(LOCAL_STORAGE_KEY_SOCIAL, JSON.stringify(links));
            } catch (e) {}
          }
        }
      } catch (err) {
        console.warn('Could not load config from Supabase:', err);
      }
    }

    loadConfig();
  }, []);

  // Set draft to match saved whenever saved changes are loaded/updated
  useEffect(() => {
    setDraftAssets(savedAssets);
  }, [savedAssets]);

  useEffect(() => {
    setDraftServices(savedServices);
  }, [savedServices]);

  useEffect(() => {
    setDraftSocialLinks(savedSocialLinks);
  }, [savedSocialLinks]);

  const updateDraftLogo = (base64: string) => {
    setDraftAssets((prev) => ({
      ...prev,
      logo: base64,
    }));
  };

  const updateDraftCategoryIcon = (category: 'nuevo_set' | 'relleno' | 'retiro', info: AssetInfo) => {
    setDraftAssets((prev) => ({
      ...prev,
      categoryIcons: {
        ...prev.categoryIcons,
        [category]: info,
      },
    }));
  };

  const updateDraftServiceIcon = (serviceId: string, info: AssetInfo) => {
    setDraftAssets((prev) => ({
      ...prev,
      serviceIcons: {
        ...prev.serviceIcons,
        [serviceId]: info,
      },
    }));
  };

  const updateDraftIntroVideo = (video: string) => {
    setDraftAssets((prev) => ({
      ...prev,
      introVideo: video,
    }));
  };

  const restoreOriginal = (type: 'logo' | 'category' | 'service' | 'video', id?: string) => {
    setDraftAssets((prev) => {
      if (type === 'logo') {
        return { ...prev, logo: DEFAULT_ASSETS.logo };
      }
      if (type === 'video') {
        return { ...prev, introVideo: DEFAULT_ASSETS.introVideo };
      }
      if (type === 'category' && id) {
        const catKey = id as 'nuevo_set' | 'relleno' | 'retiro';
        return {
          ...prev,
          categoryIcons: {
            ...prev.categoryIcons,
            [catKey]: { ...DEFAULT_ASSETS.categoryIcons[catKey] },
          },
        };
      }
      if (type === 'service' && id) {
        return {
          ...prev,
          serviceIcons: {
            ...prev.serviceIcons,
            [id]: { ...DEFAULT_ASSETS.serviceIcons[id] || { type: 'icon', value: 'Sparkles' } },
          },
        };
      }
      return prev;
    });
  };

  const saveChanges = async (): Promise<{ success: boolean; error?: string }> => {
    setIsSaving(true);
    try {
      const supabase = getSupabase();

      // Deep clone draft assets so we can update base64 values with public URLs
      const updatedAssets: AssetConfig = {
        logo: draftAssets.logo,
        categoryIcons: {
          nuevo_set: { ...draftAssets.categoryIcons.nuevo_set },
          relleno: { ...draftAssets.categoryIcons.relleno },
          retiro: { ...draftAssets.categoryIcons.retiro },
        },
        serviceIcons: { ...draftAssets.serviceIcons },
        introVideo: draftAssets.introVideo,
      };

      if (supabase) {
        try {
          // 1. Upload Logo if newly selected (base64)
          if (updatedAssets.logo && updatedAssets.logo.startsWith('data:')) {
            const publicUrl = await uploadAssetToSupabase(updatedAssets.logo, 'logos', 'main-logo');
            if (publicUrl) updatedAssets.logo = publicUrl;
          }

          // 2. Upload Category Icons if newly selected (base64)
          for (const key of ['nuevo_set', 'relleno', 'retiro'] as const) {
            const catIcon = updatedAssets.categoryIcons[key];
            if (catIcon.type === 'image' && catIcon.value && catIcon.value.startsWith('data:')) {
              const publicUrl = await uploadAssetToSupabase(catIcon.value, 'categories', key);
              if (publicUrl) catIcon.value = publicUrl;
            }
          }

          // 3. Upload Service Icons if newly selected (base64)
          for (const serviceId of Object.keys(updatedAssets.serviceIcons)) {
            const sIcon = updatedAssets.serviceIcons[serviceId];
            if (sIcon.type === 'image' && sIcon.value && sIcon.value.startsWith('data:')) {
              const publicUrl = await uploadAssetToSupabase(sIcon.value, 'services', `service-${serviceId}`);
              if (publicUrl) sIcon.value = publicUrl;
            }
          }

          // 3.5. Upload Video if newly selected (base64)
          if (updatedAssets.introVideo && updatedAssets.introVideo.startsWith('data:')) {
            const publicUrl = await uploadAssetToSupabase(updatedAssets.introVideo, 'videos', 'intro-video');
            if (publicUrl) updatedAssets.introVideo = publicUrl;
          }

          // 4. Save combined config JSON to Supabase
          await saveConfigToSupabase({
            assets: updatedAssets,
            services: draftServices,
            socialLinks: draftSocialLinks,
          });
        } catch (cloudErr) {
          console.warn('Could not sync assets to Supabase storage, saving locally:', cloudErr);
        }
      }

      // 5. Always save to local cache
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY_ASSETS, JSON.stringify(updatedAssets));
        localStorage.setItem(LOCAL_STORAGE_KEY_SERVICES, JSON.stringify(draftServices));
        localStorage.setItem(LOCAL_STORAGE_KEY_SOCIAL, JSON.stringify(draftSocialLinks));
      } catch (localErr) {
        console.warn('LocalStorage error:', localErr);
      }

      // 6. Set saved active states
      setSavedAssets(updatedAssets);
      setSavedServices(draftServices);
      setSavedSocialLinks(draftSocialLinks);

      return { success: true };
    } catch (err: any) {
      console.error('Error in saveChanges:', err);
      return { 
        success: false, 
        error: err.message || String(err) 
      };
    } finally {
      setIsSaving(false);
    }
  };

  const cancelChanges = () => {
    setDraftAssets(savedAssets);
    setDraftServices(savedServices);
    setDraftSocialLinks(savedSocialLinks);
  };

  const getLogo = (): string => {
    const current = isPreviewMode ? draftAssets : savedAssets;
    const l = current?.logo;
    if (!l) return DEFAULT_ASSETS.logo;
    if (typeof l === 'string' && l.trim()) return l.trim();
    if (typeof l === 'object' && l !== null) {
      const val = (l as any).value || (l as any).url || (l as any).src;
      if (typeof val === 'string' && val.trim()) return val.trim();
    }
    return DEFAULT_ASSETS.logo;
  };

  const getCategoryIcon = (category: 'nuevo_set' | 'relleno' | 'retiro'): AssetInfo => {
    const current = isPreviewMode ? draftAssets : savedAssets;
    const cat = current?.categoryIcons?.[category];
    if (cat) {
      if (cat.type === 'image' && cat.value) return cat;
      if (typeof cat.value === 'string' && (cat.value.startsWith('http') || cat.value.startsWith('data:') || cat.value.startsWith('/') || cat.value.startsWith('blob:'))) {
        return {
          type: 'image',
          value: cat.value,
          scale: cat.scale ?? 1,
          positionX: cat.positionX ?? 0,
          positionY: cat.positionY ?? 0,
          fitMode: cat.fitMode || 'cover',
        };
      }
      if (typeof (cat as any).url === 'string' && (cat as any).url) {
        return {
          type: 'image',
          value: (cat as any).url,
          scale: cat.scale ?? 1,
          positionX: cat.positionX ?? 0,
          positionY: cat.positionY ?? 0,
          fitMode: cat.fitMode || 'cover',
        };
      }
      return cat;
    }
    return DEFAULT_ASSETS.categoryIcons[category];
  };

  const getServiceIcon = (serviceId: string, fallbackEmoji: string): AssetInfo => {
    const current = isPreviewMode ? draftAssets : savedAssets;
    
    // 1. Check if direct current.serviceIcons has a custom image or defined icon
    const iconFromAssets = current?.serviceIcons?.[serviceId];
    if (iconFromAssets) {
      if (iconFromAssets.type === 'image' && iconFromAssets.value) {
        return iconFromAssets;
      }
      if (typeof iconFromAssets.value === 'string' && (
        iconFromAssets.value.startsWith('http') ||
        iconFromAssets.value.startsWith('data:') ||
        iconFromAssets.value.startsWith('/') ||
        iconFromAssets.value.startsWith('blob:')
      )) {
        return {
          type: 'image',
          value: iconFromAssets.value,
          scale: iconFromAssets.scale ?? 1,
          positionX: iconFromAssets.positionX ?? 0,
          positionY: iconFromAssets.positionY ?? 0,
          fitMode: 'cover',
        };
      }
    }

    // 2. Check if the service has a custom image stored in the service object
    const activeServices = isPreviewMode ? draftServices : savedServices;
    const srv = activeServices.find(s => s.id === serviceId);
    if (srv) {
      const srvAny = srv as any;
      const customImgSrc = 
        (srv.icon && srv.icon.type === 'custom-image' && srv.icon.url) ? srv.icon.url :
        (srv.icon && srv.icon.type === 'image' && (srv.icon.value || srv.icon.url)) ? (srv.icon.value || srv.icon.url) :
        (typeof srv.icon === 'string' && (srv.icon.startsWith('http') || srv.icon.startsWith('data:') || srv.icon.startsWith('/') || srv.icon.startsWith('blob:'))) ? srv.icon :
        (typeof srv.icono === 'string' && (srv.icono.startsWith('http') || srv.icono.startsWith('data:') || srv.icono.startsWith('/') || srv.icono.startsWith('blob:'))) ? srv.icono :
        (typeof srvAny.imagen === 'string' && (srvAny.imagen.startsWith('http') || srvAny.imagen.startsWith('data:') || srvAny.imagen.startsWith('/') || srvAny.imagen.startsWith('blob:'))) ? srvAny.imagen :
        (typeof srvAny.image === 'string' && (srvAny.image.startsWith('http') || srvAny.image.startsWith('data:') || srvAny.image.startsWith('/') || srvAny.image.startsWith('blob:'))) ? srvAny.image : null;

      if (customImgSrc) {
        return {
          type: 'image',
          value: customImgSrc,
          scale: (srv.icon as any)?.scale ?? 1,
          positionX: (srv.icon as any)?.positionX ?? 0,
          positionY: (srv.icon as any)?.positionY ?? 0,
          fitMode: 'cover',
        };
      }

      if (srv.icon && srv.icon.type === 'icon' && srv.icon.value) {
        return srv.icon;
      }
    }

    if (iconFromAssets) {
      return iconFromAssets;
    }
    
    // Fallback mapping based on config emoji if not found
    const defaultMapping: Record<string, string> = {
      "💅": "Sparkles",
      "🌸": "Heart",
      "✨": "Sparkles",
      "🤍": "Layers",
      "🎀": "Smile",
      "🎨": "Palette",
      "💎": "Gem",
      "🌟": "Star",
      "🧹": "Trash2",
      "🛡️": "ShieldCheck",
    };
    
    const lucideName = defaultMapping[fallbackEmoji] || "Sparkles";
    return { type: 'icon', value: lucideName };
  };

  const getIntroVideo = (): string => {
    const current = isPreviewMode ? draftAssets : savedAssets;
    const v = current?.introVideo;
    if (!v) return DEFAULT_ASSETS.introVideo;
    if (typeof v === 'string' && v.trim()) return v.trim();
    if (typeof v === 'object' && v !== null) {
      const val = (v as any).value || (v as any).url || (v as any).src;
      if (typeof val === 'string' && val.trim()) return val.trim();
    }
    return DEFAULT_ASSETS.introVideo;
  };

  const getServices = (): Service[] => {
    return isPreviewMode ? draftServices : savedServices;
  };

  const getSocialLinks = () => {
    return isPreviewMode ? draftSocialLinks : savedSocialLinks;
  };

  const updateDraftServices = (services: Service[]) => {
    setDraftServices(services);
  };

  const updateDraftSocialLinks = (links: { tiktok: string; instagram: string }) => {
    setDraftSocialLinks(links);
  };

  const restoreOriginalServices = () => {
    setDraftServices(CONFIG.servicios);
    // Also reset service icon custom assets to default
    setDraftAssets((prev) => ({
      ...prev,
      serviceIcons: DEFAULT_ASSETS.serviceIcons,
    }));
  };

  const restoreOriginalSocialLinks = () => {
    setDraftSocialLinks(CONFIG.socialLinks || { tiktok: '', instagram: '' });
  };

  // Automated migration helpers
  const hasLocalResources = (): boolean => {
    const isLocal = (val: string) => {
      if (!val) return false;
      if (val.startsWith('http') && val.includes('wendy-nail-assets')) return false;
      return true;
    };

    if (isLocal(savedAssets.logo)) return true;
    if (savedAssets.categoryIcons.nuevo_set.type === 'image' && isLocal(savedAssets.categoryIcons.nuevo_set.value)) return true;
    if (savedAssets.categoryIcons.relleno.type === 'image' && isLocal(savedAssets.categoryIcons.relleno.value)) return true;
    if (savedAssets.categoryIcons.retiro.type === 'image' && isLocal(savedAssets.categoryIcons.retiro.value)) return true;

    for (const key of Object.keys(savedAssets.serviceIcons)) {
      const sIcon = savedAssets.serviceIcons[key];
      if (sIcon.type === 'image' && isLocal(sIcon.value)) return true;
    }

    if (isLocal(savedAssets.introVideo)) return true;

    return false;
  };

  const migrateLocalAssets = async (): Promise<{ success: boolean; error?: string }> => {
    setIsSaving(true);
    try {
      const supabase = getSupabase();
      if (!supabase) {
        throw new Error('Supabase no está configurado.');
      }

      const updatedAssets: AssetConfig = {
        logo: savedAssets.logo,
        categoryIcons: {
          nuevo_set: { ...savedAssets.categoryIcons.nuevo_set },
          relleno: { ...savedAssets.categoryIcons.relleno },
          retiro: { ...savedAssets.categoryIcons.retiro },
        },
        serviceIcons: { ...savedAssets.serviceIcons },
        introVideo: savedAssets.introVideo,
      };

      const uploadLocalOrBase64Asset = async (
        val: string,
        folder: 'logos' | 'categories' | 'services' | 'videos',
        customFileName: string
      ): Promise<string> => {
        if (!val) return val;
        // If already on Supabase, don't re-upload
        if (val.startsWith('http') && val.includes('wendy-nail-assets')) {
          return val;
        }

        if (val.startsWith('data:')) {
          return await uploadAssetToSupabase(val, folder, customFileName);
        } else {
          // Local path or asset import
          try {
            const res = await fetch(val);
            const blob = await res.blob();
            return await uploadAssetToSupabase(blob, folder, customFileName);
          } catch (err) {
            console.error(`Failed to fetch and migrate local asset: ${val}`, err);
            return val;
          }
        }
      };

      // 1. Logo
      updatedAssets.logo = await uploadLocalOrBase64Asset(updatedAssets.logo, 'logos', 'main-logo');

      // 2. Categories
      for (const key of ['nuevo_set', 'relleno', 'retiro'] as const) {
        const catIcon = updatedAssets.categoryIcons[key];
        if (catIcon.type === 'image') {
          catIcon.value = await uploadLocalOrBase64Asset(catIcon.value, 'categories', key);
        }
      }

      // 3. Services
      for (const serviceId of Object.keys(updatedAssets.serviceIcons)) {
        const sIcon = updatedAssets.serviceIcons[serviceId];
        if (sIcon.type === 'image') {
          sIcon.value = await uploadLocalOrBase64Asset(sIcon.value, 'services', `service-${serviceId}`);
        }
      }

      // 4. Video
      updatedAssets.introVideo = await uploadLocalOrBase64Asset(updatedAssets.introVideo, 'videos', 'intro-video');

      // 5. Save combined config JSON to Supabase
      await saveConfigToSupabase({
        assets: updatedAssets,
        services: savedServices,
        socialLinks: savedSocialLinks,
      });

      // 6. Save to local cache as fallback (extremely clean and small now!)
      localStorage.setItem(LOCAL_STORAGE_KEY_ASSETS, JSON.stringify(updatedAssets));

      // 7. Update states
      setSavedAssets(updatedAssets);
      setDraftAssets(updatedAssets);

      return { success: true };
    } catch (err: any) {
      console.error('Error in migrateLocalAssets:', err);
      return { success: false, error: err.message || String(err) };
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AssetContext.Provider
      value={{
        savedAssets,
        draftAssets,
        savedServices,
        draftServices,
        savedSocialLinks,
        draftSocialLinks,
        isPreviewMode,
        isSaving,
        setIsPreviewMode,
        updateDraftLogo,
        updateDraftCategoryIcon,
        updateDraftServiceIcon,
        updateDraftIntroVideo,
        restoreOriginal,
        saveChanges,
        cancelChanges,
        getLogo,
        getCategoryIcon,
        getServiceIcon,
        getIntroVideo,
        getServices,
        getSocialLinks,
        updateDraftServices,
        updateDraftSocialLinks,
        restoreOriginalServices,
        restoreOriginalSocialLinks,
        hasLocalResources,
        migrateLocalAssets,
      }}
    >
      {children}
    </AssetContext.Provider>
  );
}

export function useAssets() {
  const context = useContext(AssetContext);
  if (!context) {
    throw new Error('useAssets must be used within an AssetProvider');
  }
  return context;
}
