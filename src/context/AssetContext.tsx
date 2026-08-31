/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import defaultLogo from '../screens/logocarlita.png';
import defaultIntroVideo from '../screens/video.mp4';
import { CONFIG, Service, Category } from '../config/config';
import {
  isCloudflareConfigured,
  isCloudflareAssetUrl,
  uploadAssetToCloudflare,
  saveConfigToCloudflare,
  loadConfigFromCloudflare,
  slugify,
} from '../utils/cloudflare';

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
  categoryIcons: Record<string, AssetInfo>;
  retiroPrevioIcons: {
    no: AssetInfo;
    si: AssetInfo;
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
  retiroPrevioIcons: {
    no: { type: 'icon', value: 'Leaf' },
    si: { type: 'icon', value: 'Eraser' },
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

export interface SocialLinksConfig {
  tiktok: string;
  instagram: string;
  hideSocial?: boolean; // hides the TikTok/Instagram buttons on the Welcome screen
  hideGallery?: boolean; // hides the "Galería" button on the Welcome screen
}

export interface RetiroPrevioConfig {
  precio: number;
  pregunta: string;
  opcionSi: string;
  opcionNo: string;
}

const LOCAL_STORAGE_KEY_ASSETS = 'wendyNailAssets';
const LOCAL_STORAGE_KEY_SERVICES = 'wendyNailServices';
const LOCAL_STORAGE_KEY_SOCIAL = 'wendyNailSocialLinks';
const LOCAL_STORAGE_KEY_RETIRO_PREVIO = 'wendyNailRetiroPrevio';
const LOCAL_STORAGE_KEY_GALLERY = 'wendyNailGallery';
const LOCAL_STORAGE_KEY_CATEGORIES = 'wendyNailCategories';
const LOCAL_STORAGE_KEY_BLOCKED_DATES = 'wendyNailBlockedDates';
const LOCAL_STORAGE_KEY_PANEL_PIN = 'wendyNailPanelPin';

interface AssetContextType {
  savedAssets: AssetConfig;
  draftAssets: AssetConfig;
  savedServices: Service[];
  draftServices: Service[];
  savedCategories: Category[];
  draftCategories: Category[];
  savedBlockedDates: string[];
  draftBlockedDates: string[];
  savedPanelPin: string;
  draftPanelPin: string;
  savedSocialLinks: SocialLinksConfig;
  draftSocialLinks: SocialLinksConfig;
  savedRetiroPrevio: RetiroPrevioConfig;
  draftRetiroPrevio: RetiroPrevioConfig;
  isPreviewMode: boolean;
  isSaving: boolean;
  setIsPreviewMode: (val: boolean) => void;
  updateDraftLogo: (base64: string) => void;
  updateDraftCategoryIcon: (category: string, info: AssetInfo) => void;
  updateDraftServiceIcon: (serviceId: string, info: AssetInfo) => void;
  updateDraftRetiroPrevioIcon: (key: 'no' | 'si', info: AssetInfo) => void;
  updateDraftIntroVideo: (video: string) => void;
  restoreOriginal: (type: 'logo' | 'category' | 'service' | 'video' | 'retiroPrevioIcon', id?: string) => void;
  saveChanges: (overrides?: { blockedDates?: string[]; panelPin?: string }) => Promise<{ success: boolean; error?: string }>;
  cancelChanges: () => void;
  getLogo: () => string;
  getCategoryIcon: (category: string) => AssetInfo;
  getServiceIcon: (serviceId: string, fallbackEmoji: string) => AssetInfo;
  getRetiroPrevioIcon: (key: 'no' | 'si') => AssetInfo;
  getIntroVideo: () => string;
  
  // New service and social actions
  getServices: () => Service[];
  getSocialLinks: () => SocialLinksConfig;
  updateDraftServices: (services: Service[]) => void;
  updateDraftSocialLinks: (links: SocialLinksConfig) => void;
  restoreOriginalServices: () => void;
  restoreOriginalSocialLinks: () => void;

  // Category management (add/hide/delete categories)
  getCategories: () => Category[];
  updateDraftCategories: (categories: Category[]) => void;
  restoreOriginalCategories: () => void;

  // Blocked dates (days the owner marks as not available for booking)
  getBlockedDates: () => string[];
  updateDraftBlockedDates: (dates: string[]) => void;

  // PIN protecting /#admin and /#panel — the owner can change it from the panel itself
  getPanelPin: () => string;
  updateDraftPanelPin: (pin: string) => void;

  // Retiro Previo (pre-set removal question) actions
  getRetiroPrevio: () => RetiroPrevioConfig;
  updateDraftRetiroPrevio: (config: RetiroPrevioConfig) => void;
  restoreOriginalRetiroPrevio: () => void;

  // Gallery (portfolio images clients can pick "I want exactly this" from)
  savedGalleryImages: string[];
  draftGalleryImages: string[];
  getGalleryImages: () => string[];
  addDraftGalleryImage: (base64: string) => void;
  removeDraftGalleryImage: (index: number) => void;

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

  const [savedCategories, setSavedCategories] = useState<Category[]>(CONFIG.categorias);
  const [draftCategories, setDraftCategories] = useState<Category[]>(CONFIG.categorias);

  const [savedBlockedDates, setSavedBlockedDates] = useState<string[]>([]);
  const [draftBlockedDates, setDraftBlockedDates] = useState<string[]>([]);

  // Falls back to the .env placeholder until the owner sets/changes one from the panel,
  // so a brand-new deploy is still protected on day one.
  const envDefaultPin = (import.meta as any).env.VITE_PANEL_PIN || '';
  const [savedPanelPin, setSavedPanelPin] = useState<string>(envDefaultPin);
  const [draftPanelPin, setDraftPanelPin] = useState<string>(envDefaultPin);

  const [savedSocialLinks, setSavedSocialLinks] = useState<SocialLinksConfig>({
    tiktok: CONFIG.socialLinks?.tiktok || '',
    instagram: CONFIG.socialLinks?.instagram || ''
  });
  const [draftSocialLinks, setDraftSocialLinks] = useState<SocialLinksConfig>({
    tiktok: CONFIG.socialLinks?.tiktok || '',
    instagram: CONFIG.socialLinks?.instagram || ''
  });

  const [savedRetiroPrevio, setSavedRetiroPrevio] = useState<RetiroPrevioConfig>({ ...CONFIG.retiroPrevio });
  const [draftRetiroPrevio, setDraftRetiroPrevio] = useState<RetiroPrevioConfig>({ ...CONFIG.retiroPrevio });

  const [savedGalleryImages, setSavedGalleryImages] = useState<string[]>([]);
  const [draftGalleryImages, setDraftGalleryImages] = useState<string[]>([]);

  const [isPreviewMode, setIsPreviewMode] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Load from local storage immediately, then fetch remote storage on mount
  useEffect(() => {
    // 1. Initial Synchronous Local Load to prevent empty state or image loss
    let localAssets: AssetConfig | null = null;
    let localServices: Service[] | null = null;
    let localSocial: SocialLinksConfig | null = null;
    let localRetiroPrevio: RetiroPrevioConfig | null = null;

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
            ...DEFAULT_ASSETS.categoryIcons,
            ...(parsed.categoryIcons || {}),
          },
          retiroPrevioIcons: {
            no: parsed.retiroPrevioIcons?.no || DEFAULT_ASSETS.retiroPrevioIcons.no,
            si: parsed.retiroPrevioIcons?.si || DEFAULT_ASSETS.retiroPrevioIcons.si,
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

    let localCategories: Category[] | null = null;
    let localBlockedDates: string[] | null = null;
    try {
      const storedCategories = localStorage.getItem(LOCAL_STORAGE_KEY_CATEGORIES);
      if (storedCategories) {
        const parsedCategories = JSON.parse(storedCategories);
        if (Array.isArray(parsedCategories) && parsedCategories.length > 0) {
          localCategories = parsedCategories;
          setSavedCategories(parsedCategories);
          setDraftCategories(parsedCategories);
        }
      }
    } catch (e) {
      console.error('Failed to load initial wendyNailCategories from localStorage', e);
    }

    try {
      const storedBlockedDates = localStorage.getItem(LOCAL_STORAGE_KEY_BLOCKED_DATES);
      if (storedBlockedDates) {
        const parsedBlockedDates = JSON.parse(storedBlockedDates);
        if (Array.isArray(parsedBlockedDates)) {
          localBlockedDates = parsedBlockedDates;
          setSavedBlockedDates(parsedBlockedDates);
          setDraftBlockedDates(parsedBlockedDates);
        }
      }
    } catch (e) {
      console.error('Failed to load initial wendyNailBlockedDates from localStorage', e);
    }

    let localPanelPin: string | null = null;
    try {
      const storedPanelPin = localStorage.getItem(LOCAL_STORAGE_KEY_PANEL_PIN);
      if (storedPanelPin) {
        localPanelPin = storedPanelPin;
        setSavedPanelPin(storedPanelPin);
        setDraftPanelPin(storedPanelPin);
      }
    } catch (e) {
      console.error('Failed to load initial wendyNailPanelPin from localStorage', e);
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
            instagram: parsedSocial.instagram || '',
            hideSocial: !!parsedSocial.hideSocial,
            hideGallery: !!parsedSocial.hideGallery,
          };
          setSavedSocialLinks(localSocial);
          setDraftSocialLinks(localSocial);
        }
      }
    } catch (e) {
      console.error('Failed to load initial wendyNailSocialLinks from localStorage', e);
    }

    try {
      const storedRetiroPrevio = localStorage.getItem(LOCAL_STORAGE_KEY_RETIRO_PREVIO);
      if (storedRetiroPrevio) {
        const parsed = JSON.parse(storedRetiroPrevio);
        if (parsed && typeof parsed === 'object') {
          localRetiroPrevio = {
            precio: typeof parsed.precio === 'number' ? parsed.precio : CONFIG.retiroPrevio.precio,
            pregunta: parsed.pregunta || CONFIG.retiroPrevio.pregunta,
            opcionSi: parsed.opcionSi || CONFIG.retiroPrevio.opcionSi,
            opcionNo: parsed.opcionNo || CONFIG.retiroPrevio.opcionNo,
          };
          setSavedRetiroPrevio(localRetiroPrevio);
          setDraftRetiroPrevio(localRetiroPrevio);
        }
      }
    } catch (e) {
      console.error('Failed to load initial wendyNailRetiroPrevio from localStorage', e);
    }

    let localGallery: string[] | null = null;
    try {
      const storedGallery = localStorage.getItem(LOCAL_STORAGE_KEY_GALLERY);
      if (storedGallery) {
        const parsed = JSON.parse(storedGallery);
        if (Array.isArray(parsed)) {
          localGallery = parsed;
          setSavedGalleryImages(parsed);
          setDraftGalleryImages(parsed);
        }
      }
    } catch (e) {
      console.error('Failed to load initial wendyNailGallery from localStorage', e);
    }

    // 2. Fetch Remote Config from Cloudflare and Smart-Merge
    async function loadConfig() {
      try {
        const remote = await loadConfigFromCloudflare();
        if (remote) {
          console.log('Successfully loaded config from Cloudflare:', remote);
          const { assets: remoteAssets, services: remoteServices, socialLinks: remoteSocial, retiroPrevio: remoteRetiroPrevio, galleryImages: remoteGallery, categories: remoteCategories, blockedDates: remoteBlockedDates, panelPin: remotePanelPin } = remote;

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

          // Build merged categoryIcons (dynamic keys, since categories can be added/removed)
          const allCategoryKeys = new Set([
            ...Object.keys(DEFAULT_ASSETS.categoryIcons),
            ...Object.keys(localAssets?.categoryIcons || {}),
            ...Object.keys(remoteAssets?.categoryIcons || {}),
          ]);

          const mergedCategoryIcons: Record<string, AssetInfo> = {};

          for (const catKey of allCategoryKeys) {
            const def = DEFAULT_ASSETS.categoryIcons[catKey] || { type: 'icon', value: 'Sparkles' };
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

          // Build merged retiroPrevioIcons
          const mergedRetiroPrevioIcons: { no: AssetInfo; si: AssetInfo } = {
            no: DEFAULT_ASSETS.retiroPrevioIcons.no,
            si: DEFAULT_ASSETS.retiroPrevioIcons.si,
          };

          for (const rpKey of ['no', 'si'] as const) {
            const def = DEFAULT_ASSETS.retiroPrevioIcons[rpKey];
            const loc = localAssets?.retiroPrevioIcons?.[rpKey];
            const rem = remoteAssets?.retiroPrevioIcons?.[rpKey];

            if (isCustomImage(rem)) {
              mergedRetiroPrevioIcons[rpKey] = toAssetInfo(rem);
            } else if (isCustomImage(loc)) {
              mergedRetiroPrevioIcons[rpKey] = toAssetInfo(loc);
            } else if (rem && rem.type === 'icon' && rem.value) {
              mergedRetiroPrevioIcons[rpKey] = rem;
            } else if (loc && loc.type === 'icon' && loc.value) {
              mergedRetiroPrevioIcons[rpKey] = loc;
            } else {
              mergedRetiroPrevioIcons[rpKey] = def;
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
            retiroPrevioIcons: mergedRetiroPrevioIcons,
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

          // Merged Categories
          if (remoteCategories && Array.isArray(remoteCategories) && remoteCategories.length > 0) {
            setSavedCategories(remoteCategories);
            setDraftCategories(remoteCategories);
            try {
              localStorage.setItem(LOCAL_STORAGE_KEY_CATEGORIES, JSON.stringify(remoteCategories));
            } catch (e) {}
          } else if (localCategories) {
            setSavedCategories(localCategories);
            setDraftCategories(localCategories);
          }

          // Merged Blocked Dates
          if (Array.isArray(remoteBlockedDates)) {
            setSavedBlockedDates(remoteBlockedDates);
            setDraftBlockedDates(remoteBlockedDates);
            try {
              localStorage.setItem(LOCAL_STORAGE_KEY_BLOCKED_DATES, JSON.stringify(remoteBlockedDates));
            } catch (e) {}
          } else if (localBlockedDates) {
            setSavedBlockedDates(localBlockedDates);
            setDraftBlockedDates(localBlockedDates);
          }

          // Merged Panel PIN
          if (typeof remotePanelPin === 'string' && remotePanelPin) {
            setSavedPanelPin(remotePanelPin);
            setDraftPanelPin(remotePanelPin);
            try {
              localStorage.setItem(LOCAL_STORAGE_KEY_PANEL_PIN, remotePanelPin);
            } catch (e) {}
          } else if (localPanelPin) {
            setSavedPanelPin(localPanelPin);
            setDraftPanelPin(localPanelPin);
          }

          // Merged Social Links
          if (remoteSocial) {
            const links: SocialLinksConfig = {
              tiktok: remoteSocial.tiktok || localSocial?.tiktok || '',
              instagram: remoteSocial.instagram || localSocial?.instagram || '',
              hideSocial: typeof remoteSocial.hideSocial === 'boolean' ? remoteSocial.hideSocial : !!localSocial?.hideSocial,
              hideGallery: typeof remoteSocial.hideGallery === 'boolean' ? remoteSocial.hideGallery : !!localSocial?.hideGallery,
            };
            setSavedSocialLinks(links);
            setDraftSocialLinks(links);
            try {
              localStorage.setItem(LOCAL_STORAGE_KEY_SOCIAL, JSON.stringify(links));
            } catch (e) {}
          }

          // Merged Retiro Previo config
          if (remoteRetiroPrevio) {
            const retiroPrevioCfg: RetiroPrevioConfig = {
              precio: typeof remoteRetiroPrevio.precio === 'number' ? remoteRetiroPrevio.precio : (localRetiroPrevio?.precio ?? CONFIG.retiroPrevio.precio),
              pregunta: remoteRetiroPrevio.pregunta || localRetiroPrevio?.pregunta || CONFIG.retiroPrevio.pregunta,
              opcionSi: remoteRetiroPrevio.opcionSi || localRetiroPrevio?.opcionSi || CONFIG.retiroPrevio.opcionSi,
              opcionNo: remoteRetiroPrevio.opcionNo || localRetiroPrevio?.opcionNo || CONFIG.retiroPrevio.opcionNo,
            };
            setSavedRetiroPrevio(retiroPrevioCfg);
            setDraftRetiroPrevio(retiroPrevioCfg);
            try {
              localStorage.setItem(LOCAL_STORAGE_KEY_RETIRO_PREVIO, JSON.stringify(retiroPrevioCfg));
            } catch (e) {}
          }

          // Merged Gallery Images (remote wins if present, else keep local)
          if (Array.isArray(remoteGallery)) {
            setSavedGalleryImages(remoteGallery);
            setDraftGalleryImages(remoteGallery);
            try {
              localStorage.setItem(LOCAL_STORAGE_KEY_GALLERY, JSON.stringify(remoteGallery));
            } catch (e) {}
          } else if (localGallery) {
            setSavedGalleryImages(localGallery);
            setDraftGalleryImages(localGallery);
          }
        }
      } catch (err) {
        console.warn('Could not load config from Cloudflare:', err);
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
    setDraftCategories(savedCategories);
  }, [savedCategories]);

  useEffect(() => {
    setDraftBlockedDates(savedBlockedDates);
  }, [savedBlockedDates]);

  useEffect(() => {
    setDraftPanelPin(savedPanelPin);
  }, [savedPanelPin]);

  useEffect(() => {
    setDraftSocialLinks(savedSocialLinks);
  }, [savedSocialLinks]);

  useEffect(() => {
    setDraftRetiroPrevio(savedRetiroPrevio);
  }, [savedRetiroPrevio]);

  useEffect(() => {
    setDraftGalleryImages(savedGalleryImages);
  }, [savedGalleryImages]);

  const updateDraftLogo = (base64: string) => {
    setDraftAssets((prev) => ({
      ...prev,
      logo: base64,
    }));
  };

  const updateDraftCategoryIcon = (category: string, info: AssetInfo) => {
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

  const updateDraftRetiroPrevioIcon = (key: 'no' | 'si', info: AssetInfo) => {
    setDraftAssets((prev) => ({
      ...prev,
      retiroPrevioIcons: {
        ...prev.retiroPrevioIcons,
        [key]: info,
      },
    }));
  };

  const updateDraftIntroVideo = (video: string) => {
    setDraftAssets((prev) => ({
      ...prev,
      introVideo: video,
    }));
  };

  const restoreOriginal = (type: 'logo' | 'category' | 'service' | 'video' | 'retiroPrevioIcon', id?: string) => {
    setDraftAssets((prev) => {
      if (type === 'logo') {
        return { ...prev, logo: DEFAULT_ASSETS.logo };
      }
      if (type === 'video') {
        return { ...prev, introVideo: DEFAULT_ASSETS.introVideo };
      }
      if (type === 'category' && id) {
        return {
          ...prev,
          categoryIcons: {
            ...prev.categoryIcons,
            [id]: { ...(DEFAULT_ASSETS.categoryIcons[id] || { type: 'icon', value: 'Sparkles' }) },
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
      if (type === 'retiroPrevioIcon' && id) {
        const key = id as 'no' | 'si';
        return {
          ...prev,
          retiroPrevioIcons: {
            ...prev.retiroPrevioIcons,
            [key]: { ...DEFAULT_ASSETS.retiroPrevioIcons[key] },
          },
        };
      }
      return prev;
    });
  };

  const saveChanges = async (overrides?: { blockedDates?: string[]; panelPin?: string }): Promise<{ success: boolean; error?: string }> => {
    setIsSaving(true);
    // Allow callers to pass a just-updated value directly, since setDraftBlockedDates/
    // setDraftPanelPin are async and a save triggered right after would otherwise read
    // the stale pre-update value from this closure.
    const effectiveBlockedDates = overrides?.blockedDates ?? draftBlockedDates;
    const effectivePanelPin = overrides?.panelPin ?? draftPanelPin;
    try {
      // Deep clone draft assets so we can update base64 values with public URLs
      const updatedAssets: AssetConfig = {
        logo: draftAssets.logo,
        categoryIcons: Object.fromEntries(
          Object.entries(draftAssets.categoryIcons).map(([k, v]) => [k, { ...(v as AssetInfo) }])
        ),
        retiroPrevioIcons: {
          no: { ...draftAssets.retiroPrevioIcons.no },
          si: { ...draftAssets.retiroPrevioIcons.si },
        },
        serviceIcons: { ...draftAssets.serviceIcons },
        introVideo: draftAssets.introVideo,
      };
      const updatedGalleryImages: string[] = [...draftGalleryImages];

      const uploadFailures: string[] = [];

      if (isCloudflareConfigured()) {
        // Each upload is isolated: one failure must not block the others, and must
        // not prevent whatever DID succeed from being written to config.json below.

        // 1. Upload Logo if newly selected (base64)
        if (updatedAssets.logo && updatedAssets.logo.startsWith('data:')) {
          try {
            const publicUrl = await uploadAssetToCloudflare(updatedAssets.logo, 'logos', 'main-logo');
            if (publicUrl) updatedAssets.logo = publicUrl;
          } catch (err) {
            console.warn('Failed to upload logo to Cloudflare:', err);
            uploadFailures.push('logo');
          }
        }

        // 2. Upload Category Icons if newly selected (base64)
        for (const key of Object.keys(updatedAssets.categoryIcons)) {
          const catIcon = updatedAssets.categoryIcons[key];
          if (catIcon.type === 'image' && catIcon.value && catIcon.value.startsWith('data:')) {
            try {
              const publicUrl = await uploadAssetToCloudflare(catIcon.value, 'categories', key);
              if (publicUrl) catIcon.value = publicUrl;
            } catch (err) {
              console.warn(`Failed to upload category icon "${key}" to Cloudflare:`, err);
              uploadFailures.push(`categoría ${key}`);
            }
          }
        }

        // 2.5. Upload Retiro Previo Icons if newly selected (base64)
        for (const key of ['no', 'si'] as const) {
          const rpIcon = updatedAssets.retiroPrevioIcons[key];
          if (rpIcon.type === 'image' && rpIcon.value && rpIcon.value.startsWith('data:')) {
            try {
              const publicUrl = await uploadAssetToCloudflare(rpIcon.value, 'categories', `retiro-previo-${key}`);
              if (publicUrl) rpIcon.value = publicUrl;
            } catch (err) {
              console.warn(`Failed to upload retiro-previo icon "${key}" to Cloudflare:`, err);
              uploadFailures.push(`ícono retiro previo ${key}`);
            }
          }
        }

        // 3. Upload Service Icons if newly selected (base64)
        for (const serviceId of Object.keys(updatedAssets.serviceIcons)) {
          const sIcon = updatedAssets.serviceIcons[serviceId];
          if (sIcon.type === 'image' && sIcon.value && sIcon.value.startsWith('data:')) {
            try {
              const serviceName = draftServices.find((s) => s.id === serviceId)?.nombre || serviceId;
              const publicUrl = await uploadAssetToCloudflare(sIcon.value, 'services', slugify(serviceName));
              if (publicUrl) sIcon.value = publicUrl;
            } catch (err) {
              console.warn(`Failed to upload service icon "${serviceId}" to Cloudflare:`, err);
              uploadFailures.push(`servicio ${serviceId}`);
            }
          }
        }

        // 3.5. Upload Video if newly selected (base64)
        if (updatedAssets.introVideo && updatedAssets.introVideo.startsWith('data:')) {
          try {
            const publicUrl = await uploadAssetToCloudflare(updatedAssets.introVideo, 'videos', 'intro-video');
            if (publicUrl) updatedAssets.introVideo = publicUrl;
          } catch (err) {
            console.warn('Failed to upload intro video to Cloudflare:', err);
            uploadFailures.push('video');
          }
        }

        // 3.6. Upload new Gallery Images if any are newly selected (base64)
        for (let i = 0; i < updatedGalleryImages.length; i++) {
          const img = updatedGalleryImages[i];
          if (img && img.startsWith('data:')) {
            try {
              const publicUrl = await uploadAssetToCloudflare(img, 'gallery', `gallery-${i}`);
              if (publicUrl) updatedGalleryImages[i] = publicUrl;
            } catch (err) {
              console.warn(`Failed to upload gallery image #${i} to Cloudflare:`, err);
              uploadFailures.push(`imagen de galería ${i + 1}`);
            }
          }
        }

        // 4. Save combined config JSON to Cloudflare — always attempted, even if some
        // uploads above failed, so that whatever DID succeed isn't lost.
        try {
          await saveConfigToCloudflare({
            assets: updatedAssets,
            services: draftServices,
            categories: draftCategories,
            socialLinks: draftSocialLinks,
            retiroPrevio: draftRetiroPrevio,
            galleryImages: updatedGalleryImages,
            blockedDates: effectiveBlockedDates,
            panelPin: effectivePanelPin,
          });
        } catch (err) {
          console.warn('Could not save config to Cloudflare:', err);
          uploadFailures.push('configuración');
        }
      }

      // 5. Always save to local cache
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY_ASSETS, JSON.stringify(updatedAssets));
        localStorage.setItem(LOCAL_STORAGE_KEY_SERVICES, JSON.stringify(draftServices));
        localStorage.setItem(LOCAL_STORAGE_KEY_CATEGORIES, JSON.stringify(draftCategories));
        localStorage.setItem(LOCAL_STORAGE_KEY_BLOCKED_DATES, JSON.stringify(effectiveBlockedDates));
        localStorage.setItem(LOCAL_STORAGE_KEY_PANEL_PIN, effectivePanelPin);
        localStorage.setItem(LOCAL_STORAGE_KEY_SOCIAL, JSON.stringify(draftSocialLinks));
        localStorage.setItem(LOCAL_STORAGE_KEY_RETIRO_PREVIO, JSON.stringify(draftRetiroPrevio));
        localStorage.setItem(LOCAL_STORAGE_KEY_GALLERY, JSON.stringify(updatedGalleryImages));
      } catch (localErr) {
        console.warn('LocalStorage error:', localErr);
      }

      // 6. Set saved active states
      setSavedAssets(updatedAssets);
      setSavedServices(draftServices);
      setSavedCategories(draftCategories);
      setSavedBlockedDates(effectiveBlockedDates);
      setSavedPanelPin(effectivePanelPin);
      setSavedSocialLinks(draftSocialLinks);
      setSavedRetiroPrevio(draftRetiroPrevio);
      setSavedGalleryImages(updatedGalleryImages);
      setDraftGalleryImages(updatedGalleryImages);

      if (uploadFailures.length > 0) {
        return {
          success: true,
          error: `Cloudflare: no se pudo sincronizar ${uploadFailures.join(', ')}. Se guardó localmente; vuelve a intentar guardar cuando tengas mejor conexión.`,
        };
      }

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
    setDraftCategories(savedCategories);
    setDraftBlockedDates(savedBlockedDates);
    setDraftPanelPin(savedPanelPin);
    setDraftSocialLinks(savedSocialLinks);
    setDraftRetiroPrevio(savedRetiroPrevio);
    setDraftGalleryImages(savedGalleryImages);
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

  const getCategoryIcon = (category: string): AssetInfo => {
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
    return DEFAULT_ASSETS.categoryIcons[category] || { type: 'icon', value: 'Sparkles' };
  };

  const getRetiroPrevioIcon = (key: 'no' | 'si'): AssetInfo => {
    const current = isPreviewMode ? draftAssets : savedAssets;
    const icon = current?.retiroPrevioIcons?.[key];
    if (icon) {
      if (icon.type === 'image' && icon.value) return icon;
      if (typeof icon.value === 'string' && (icon.value.startsWith('http') || icon.value.startsWith('data:') || icon.value.startsWith('/') || icon.value.startsWith('blob:'))) {
        return {
          type: 'image',
          value: icon.value,
          scale: icon.scale ?? 1,
          positionX: icon.positionX ?? 0,
          positionY: icon.positionY ?? 0,
          fitMode: icon.fitMode || 'cover',
        };
      }
      return icon;
    }
    return DEFAULT_ASSETS.retiroPrevioIcons[key];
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

  const getCategories = (): Category[] => {
    return isPreviewMode ? draftCategories : savedCategories;
  };

  const updateDraftCategories = (categories: Category[]) => {
    setDraftCategories(categories);
  };

  const restoreOriginalCategories = () => {
    setDraftCategories(CONFIG.categorias);
  };

  const getBlockedDates = (): string[] => {
    return isPreviewMode ? draftBlockedDates : savedBlockedDates;
  };

  const updateDraftBlockedDates = (dates: string[]) => {
    setDraftBlockedDates(dates);
  };

  const getPanelPin = (): string => {
    return isPreviewMode ? draftPanelPin : savedPanelPin;
  };

  const updateDraftPanelPin = (pin: string) => {
    setDraftPanelPin(pin);
  };

  const getSocialLinks = () => {
    return isPreviewMode ? draftSocialLinks : savedSocialLinks;
  };

  const updateDraftServices = (services: Service[]) => {
    setDraftServices(services);
  };

  const updateDraftSocialLinks = (links: SocialLinksConfig) => {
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

  const getRetiroPrevio = (): RetiroPrevioConfig => {
    return isPreviewMode ? draftRetiroPrevio : savedRetiroPrevio;
  };

  const updateDraftRetiroPrevio = (config: RetiroPrevioConfig) => {
    setDraftRetiroPrevio(config);
  };

  const restoreOriginalRetiroPrevio = () => {
    setDraftRetiroPrevio({ ...CONFIG.retiroPrevio });
  };

  const getGalleryImages = (): string[] => {
    return isPreviewMode ? draftGalleryImages : savedGalleryImages;
  };

  const addDraftGalleryImage = (base64: string) => {
    setDraftGalleryImages((prev) => [...prev, base64]);
  };

  const removeDraftGalleryImage = (index: number) => {
    setDraftGalleryImages((prev) => prev.filter((_, i) => i !== index));
  };

  // Automated migration helpers
  const hasLocalResources = (): boolean => {
    const isLocal = (val: string) => {
      if (!val) return false;
      if (val.startsWith('http') && isCloudflareAssetUrl(val)) return false;
      return true;
    };

    if (isLocal(savedAssets.logo)) return true;
    for (const key of Object.keys(savedAssets.categoryIcons)) {
      const catIcon = savedAssets.categoryIcons[key];
      if (catIcon.type === 'image' && isLocal(catIcon.value)) return true;
    }
    if (savedAssets.retiroPrevioIcons.no.type === 'image' && isLocal(savedAssets.retiroPrevioIcons.no.value)) return true;
    if (savedAssets.retiroPrevioIcons.si.type === 'image' && isLocal(savedAssets.retiroPrevioIcons.si.value)) return true;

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
      if (!isCloudflareConfigured()) {
        throw new Error('Cloudflare no está configurado.');
      }

      const updatedAssets: AssetConfig = {
        logo: savedAssets.logo,
        categoryIcons: Object.fromEntries(
          Object.entries(savedAssets.categoryIcons).map(([k, v]) => [k, { ...(v as AssetInfo) }])
        ),
        retiroPrevioIcons: {
          no: { ...savedAssets.retiroPrevioIcons.no },
          si: { ...savedAssets.retiroPrevioIcons.si },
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
        // If already on Cloudflare, don't re-upload
        if (val.startsWith('http') && isCloudflareAssetUrl(val)) {
          return val;
        }

        if (val.startsWith('data:')) {
          return await uploadAssetToCloudflare(val, folder, customFileName);
        } else {
          // Local path or asset import
          try {
            const res = await fetch(val);
            const blob = await res.blob();
            return await uploadAssetToCloudflare(blob, folder, customFileName);
          } catch (err) {
            console.error(`Failed to fetch and migrate local asset: ${val}`, err);
            return val;
          }
        }
      };

      // 1. Logo
      updatedAssets.logo = await uploadLocalOrBase64Asset(updatedAssets.logo, 'logos', 'main-logo');

      // 2. Categories
      for (const key of Object.keys(updatedAssets.categoryIcons)) {
        const catIcon = updatedAssets.categoryIcons[key];
        if (catIcon.type === 'image') {
          catIcon.value = await uploadLocalOrBase64Asset(catIcon.value, 'categories', key);
        }
      }

      // 2.5. Retiro Previo Icons
      for (const key of ['no', 'si'] as const) {
        const rpIcon = updatedAssets.retiroPrevioIcons[key];
        if (rpIcon.type === 'image') {
          rpIcon.value = await uploadLocalOrBase64Asset(rpIcon.value, 'categories', `retiro-previo-${key}`);
        }
      }

      // 3. Services
      for (const serviceId of Object.keys(updatedAssets.serviceIcons)) {
        const sIcon = updatedAssets.serviceIcons[serviceId];
        if (sIcon.type === 'image') {
          const serviceName = savedServices.find((s) => s.id === serviceId)?.nombre || serviceId;
          sIcon.value = await uploadLocalOrBase64Asset(sIcon.value, 'services', slugify(serviceName));
        }
      }

      // 4. Video
      updatedAssets.introVideo = await uploadLocalOrBase64Asset(updatedAssets.introVideo, 'videos', 'intro-video');

      // 5. Save combined config JSON to Cloudflare
      await saveConfigToCloudflare({
        assets: updatedAssets,
        services: savedServices,
        socialLinks: savedSocialLinks,
        retiroPrevio: savedRetiroPrevio,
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
        savedCategories,
        draftCategories,
        savedBlockedDates,
        draftBlockedDates,
        savedPanelPin,
        draftPanelPin,
        savedSocialLinks,
        draftSocialLinks,
        savedRetiroPrevio,
        draftRetiroPrevio,
        isPreviewMode,
        isSaving,
        setIsPreviewMode,
        updateDraftLogo,
        updateDraftCategoryIcon,
        updateDraftServiceIcon,
        updateDraftRetiroPrevioIcon,
        updateDraftIntroVideo,
        restoreOriginal,
        saveChanges,
        cancelChanges,
        getLogo,
        getCategoryIcon,
        getServiceIcon,
        getRetiroPrevioIcon,
        getIntroVideo,
        getServices,
        getSocialLinks,
        updateDraftServices,
        updateDraftSocialLinks,
        restoreOriginalServices,
        restoreOriginalSocialLinks,
        getCategories,
        updateDraftCategories,
        restoreOriginalCategories,
        getBlockedDates,
        updateDraftBlockedDates,
        getPanelPin,
        updateDraftPanelPin,
        getRetiroPrevio,
        updateDraftRetiroPrevio,
        restoreOriginalRetiroPrevio,
        savedGalleryImages,
        draftGalleryImages,
        getGalleryImages,
        addDraftGalleryImage,
        removeDraftGalleryImage,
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
