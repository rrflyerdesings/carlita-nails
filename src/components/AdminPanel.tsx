/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useAssets, AssetInfo, DEFAULT_ASSETS } from '../context/AssetContext';
import { CONFIG, Service } from '../config/config';
import AssetRenderer from './AssetRenderer';
import { formatCurrency } from '../utils/currency';
import { enablePushNotifications, sendTestPush } from '../utils/cloudflare';
import {
  Upload,
  RotateCcw, 
  Save, 
  X, 
  LogOut, 
  Image as ImageIcon, 
  Grid,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Eye,
  EyeOff,
  Check,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Instagram,
  Music,
  AlertTriangle,
  UploadCloud,
  Video,
  Bell
} from 'lucide-react';

const AVAILABLE_LUCIDE_ICONS = [
  'Sparkles', 'Heart', 'Layers', 'Smile', 'Palette', 'Gem', 'Star', 'Trash2', 'RefreshCw', 'ShieldCheck',
  'Wand2', 'Scissors', 'Brush', 'Crown', 'Flower', 'Flame', 'Sun', 'Moon', 'Gift', 'Bookmark', 'Info',
  'HelpCircle', 'Circle', 'CheckCircle', 'Eye', 'Check', 'Fingerprint', 'Sparkle', 'Zap', 'Coffee', 'Music'
];

interface AdminPanelProps {
  renderPreview: () => React.ReactNode;
}

// Helper to compress/resize uploaded base64 images to prevent localStorage quota errors
const compressImage = (base64Str: string, maxDimension: number = 400): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = base64Str;
    img.onload = () => {
      let width = img.width;
      let height = img.height;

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
        // Compress as JPEG with 0.75 quality for minimum storage footprint
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      } else {
        resolve(base64Str);
      }
    };
    img.onerror = () => {
      resolve(base64Str);
    };
  });
};

export default function AdminPanel({ renderPreview }: AdminPanelProps) {
  const {
    draftAssets,
    updateDraftLogo,
    updateDraftCategoryIcon,
    updateDraftServiceIcon,
    updateDraftIntroVideo,
    restoreOriginal,
    saveChanges,
    cancelChanges,
    setIsPreviewMode,
    isSaving,
    getServiceIcon,
    
    // New states and actions
    draftServices,
    draftSocialLinks,
    updateDraftServices,
    updateDraftSocialLinks,
    restoreOriginalServices,
    restoreOriginalSocialLinks,
    hasLocalResources,
    migrateLocalAssets,

    // Categories (add/hide/delete)
    draftCategories,
    updateDraftCategories,
    restoreOriginalCategories,

    // Retiro Previo (pre-set removal question)
    draftRetiroPrevio,
    updateDraftRetiroPrevio,
    restoreOriginalRetiroPrevio,
    updateDraftRetiroPrevioIcon,

    // Gallery
    draftGalleryImages,
    addDraftGalleryImage,
    removeDraftGalleryImage,
  } = useAssets();

  // Navigation and notification states
  const [activeSection, setActiveSection] = useState<'logo' | 'video' | 'categories' | 'services' | 'social' | 'retiroPrevio' | 'gallery'>('logo');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [successNotification, setSuccessNotification] = useState<string | null>(null);
  const [showRlsModal, setShowRlsModal] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{ message: string; onConfirm: () => void } | null>(null);
  const askConfirm = (message: string, onConfirm: () => void) => setConfirmDialog({ message, onConfirm });

  // Adding new service states
  const [isAddingNew, setIsAddingNew] = useState(false);

  // Push notification (appointment reminder) state
  const [pushStatus, setPushStatus] = useState<'idle' | 'working' | 'enabled' | 'error'>('idle');
  const [pushError, setPushError] = useState<string | null>(null);

  const handleEnableNotifications = async () => {
    setPushStatus('working');
    setPushError(null);
    const result = await enablePushNotifications();
    if (result.success) {
      setPushStatus('enabled');
      triggerNotification('¡Notificaciones activadas! Recibirás un aviso 2 horas antes de cada cita confirmada.');
    } else {
      setPushStatus('error');
      setPushError(result.error || 'No se pudo activar.');
    }
  };

  const handleTestNotification = async () => {
    const ok = await sendTestPush();
    triggerNotification(ok ? 'Notificación de prueba enviada.' : 'No se pudo enviar la prueba. ¿Ya activaste las notificaciones?');
  };

  // Adding new category states
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategory, setNewCategory] = useState({
    nombre: '',
    descripcion: '',
    preguntaRetiroPrevio: false,
  });
  const [newService, setNewService] = useState({
    nombre: '',
    precio: 0,
    categoria: 'nuevo_set' as string,
    descripcion: '',
    icono: '💅',
  });
  const [newServiceIconInfo, setNewServiceIconInfo] = useState<AssetInfo>({ type: 'icon', value: 'Sparkles' });

  // Temp states for inline editing existing services
  const [editFormState, setEditFormState] = useState<{
    nombre: string;
    precio: number;
    categoria: string;
    descripcion: string;
    activo: boolean;
  } | null>(null);

  // State for active image adjustment modal
  const [adjustingImage, setAdjustingImage] = useState<{
    base64: string;
    key: string;
    type: 'category' | 'service' | 'retiroPrevio';
    initialInfo: AssetInfo;
    label: string;
  } | null>(null);

  // Set preview mode true when admin is active
  useEffect(() => {
    setIsPreviewMode(true);
    return () => {
      setIsPreviewMode(false);
    };
  }, [setIsPreviewMode]);

  // Utility to read file as base64 and compress it
  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>, 
    onDone: (base64: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      const isImg = file.type.startsWith('image/') || /\.(png|jpe?g|webp|svg|gif|avif|heic)$/i.test(file.name);
      if (!isImg) {
        alert('Formato de imagen no soportado. Por favor sube una imagen válida (PNG, JPG, JPEG, WebP, SVG, AVIF).');
        return;
      }
      
      // Image size check (max 10MB)
      const maxImgSize = 10 * 1024 * 1024;
      if (file.size > maxImgSize) {
        alert('La imagen seleccionada es demasiado grande. El tamaño máximo permitido es de 10 MB.');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          const rawBase64 = event.target.result as string;
          // Apply image compression asynchronously
          compressImage(rawBase64, 400).then((compressedBase64) => {
            onDone(compressedBase64);
          }).catch((err) => {
            console.error('Failed to compress image, using original', err);
            onDone(rawBase64);
          });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file: File) => {
      const isImg = file.type.startsWith('image/') || /\.(png|jpe?g|webp|svg|gif|avif|heic)$/i.test(file.name);
      if (!isImg) return;

      const maxImgSize = 10 * 1024 * 1024;
      if (file.size > maxImgSize) {
        alert(`"${file.name}" es demasiado grande (máximo 10 MB). Se omitió.`);
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          const rawBase64 = event.target.result as string;
          compressImage(rawBase64, 1400).then((compressedBase64) => {
            addDraftGalleryImage(compressedBase64);
          }).catch((err) => {
            console.error('Failed to compress gallery image, using original', err);
            addDraftGalleryImage(rawBase64);
          });
        }
      };
      reader.readAsDataURL(file);
    });

    e.target.value = '';
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate video type
    const validTypes = ['video/mp4', 'video/webm'];
    if (!validTypes.includes(file.type)) {
      alert('Por favor selecciona únicamente archivos de video en formato .mp4 o .webm');
      return;
    }

    // Validate size: max 25MB (26214400 bytes)
    const maxSize = 25 * 1024 * 1024;
    if (file.size > maxSize) {
      alert('El archivo de video es demasiado grande. El tamaño máximo permitido es de 25 MB.');
      return;
    }

    // Convert to Base64 for draft preview
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateDraftIntroVideo(reader.result);
        triggerNotification('Video seleccionado. Presiona "Guardar cambios" para subirlo.');
      }
    };
    reader.onerror = () => {
      alert('Ocurrió un error al leer el archivo de video.');
    };
    reader.readAsDataURL(file);
  };

  const triggerNotification = (msg: string) => {
    setSuccessNotification(msg);
    setTimeout(() => {
      setSuccessNotification(null);
    }, 3000);
  };

  const handleSave = async () => {
    if (isSaving) return;
    const res = await saveChanges();
    if (res.success) {
      if (res.error) {
        const errorMsg = String(res.error).toLowerCase();
        if (errorMsg.includes('no está configurado') || errorMsg.includes('unauthorized')) {
          setShowRlsModal(true);
        } else {
          alert(res.error);
        }
      } else {
        triggerNotification('¡Cambios guardados con éxito!');
      }
    } else {
      const errorMsg = res.error ? String(res.error).toLowerCase() : '';
      if (errorMsg.includes('no está configurado') || errorMsg.includes('unauthorized')) {
        setShowRlsModal(true);
      } else {
        alert(`Ocurrió un error al guardar los cambios: ${res.error}`);
      }
    }
  };

  const handleCancel = () => {
    if (isSaving) return;
    cancelChanges();
    setEditingItemId(null);
    triggerNotification('Cambios revertidos al estado guardado.');
  };

  const moveService = (id: string, direction: 'up' | 'down') => {
    const list = [...draftServices];
    const idx = list.findIndex(s => s.id === id);
    if (idx === -1) return;
    
    const category = list[idx].categoria;
    
    if (direction === 'up') {
      let swapIdx = -1;
      for (let i = idx - 1; i >= 0; i--) {
        if (list[i].categoria === category) {
          swapIdx = i;
          break;
        }
      }
      if (swapIdx !== -1) {
        const temp = list[idx];
        list[idx] = list[swapIdx];
        list[swapIdx] = temp;
        updateDraftServices(list);
        triggerNotification('Servicio reordenado hacia arriba.');
      }
    } else {
      let swapIdx = -1;
      for (let i = idx + 1; i < list.length; i++) {
        if (list[i].categoria === category) {
          swapIdx = i;
          break;
        }
      }
      if (swapIdx !== -1) {
        const temp = list[idx];
        list[idx] = list[swapIdx];
        list[swapIdx] = temp;
        updateDraftServices(list);
        triggerNotification('Servicio reordenado hacia abajo.');
      }
    }
  };

  const canMoveUp = (id: string) => {
    const idx = draftServices.findIndex(s => s.id === id);
    if (idx === -1) return false;
    const category = draftServices[idx].categoria;
    return draftServices.slice(0, idx).some(s => s.categoria === category);
  };

  const canMoveDown = (id: string) => {
    const idx = draftServices.findIndex(s => s.id === id);
    if (idx === -1) return false;
    const category = draftServices[idx].categoria;
    return draftServices.slice(idx + 1).some(s => s.categoria === category);
  };

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newService.nombre.trim()) {
      alert('El nombre del servicio es requerido.');
      return;
    }
    if (newService.precio <= 0) {
      alert('El precio debe ser un número positivo mayor que cero.');
      return;
    }
    
    const serviceId = 'srv_' + Date.now();
    const created: Service = {
      id: serviceId,
      nombre: newService.nombre.trim(),
      precio: Number(newService.precio),
      categoria: newService.categoria,
      descripcion: newService.descripcion.trim(),
      icono: newService.icono,
      activo: true,
    };

    updateDraftServices([...draftServices, created]);
    updateDraftServiceIcon(serviceId, newServiceIconInfo);

    setIsAddingNew(false);
    setNewService({
      nombre: '',
      precio: 0,
      categoria: 'nuevo_set',
      descripcion: '',
      icono: '💅',
    });
    setNewServiceIconInfo({ type: 'icon', value: 'Sparkles' });
    triggerNotification('Servicio agregado con éxito.');
  };

  const startEditingService = (service: Service) => {
    setEditingItemId(service.id);
    setEditFormState({
      nombre: service.nombre,
      precio: service.precio,
      categoria: service.categoria,
      descripcion: service.descripcion || '',
      activo: service.activo,
    });
  };

  const handleSaveEditService = (id: string) => {
    if (!editFormState) return;
    if (!editFormState.nombre.trim()) {
      alert('El nombre del servicio es requerido.');
      return;
    }
    if (editFormState.precio <= 0) {
      alert('El precio debe ser un número positivo mayor que cero.');
      return;
    }

    const list = draftServices.map(s => {
      if (s.id === id) {
        return {
          ...s,
          nombre: editFormState.nombre.trim(),
          precio: Number(editFormState.precio),
          categoria: editFormState.categoria,
          descripcion: editFormState.descripcion.trim(),
          activo: editFormState.activo,
        };
      }
      return s;
    });

    updateDraftServices(list);
    setEditingItemId(null);
    setEditFormState(null);
    triggerNotification('Servicio modificado con éxito.');
  };

  const handleDeleteService = (id: string, name: string) => {
    askConfirm(`¿Estás seguro de que deseas eliminar el servicio "${name}"?`, () => {
      const list = draftServices.filter(s => s.id !== id);
      updateDraftServices(list);
      triggerNotification('Servicio eliminado con éxito.');
    });
  };

  const handleExit = () => {
    askConfirm('¿Estás seguro de que deseas salir del panel administrativo? Cualesquiera cambios no guardados se perderán.', () => {
      cancelChanges();
      window.location.hash = '';
    });
  };

  return (
    <div className="admin-panel min-h-screen bg-neutral-900 text-neutral-100 font-sans flex flex-col relative overflow-x-hidden">
      
      {/* Toast Notification */}
      {successNotification && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-brand-gold text-neutral-950 font-semibold px-6 py-3.5 rounded-2xl shadow-xl flex items-center gap-2 animate-fade-in text-sm border border-white/20">
          <Check className="w-4 h-4 stroke-[3]" />
          {successNotification}
        </div>
      )}

      {/* Custom Confirmation Dialog (replaces native window.confirm, which is blocked in some preview/embedded environments) */}
      {confirmDialog && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-2xl animate-scale-in">
            <p className="text-sm text-neutral-100 leading-relaxed">{confirmDialog.message}</p>
            <div className="flex items-center gap-3 mt-5">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="flex-1 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-bold transition-all cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const action = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  action();
                }}
                className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-400 text-white text-xs font-bold transition-all cursor-pointer"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Header */}
      <header className="border-b border-neutral-800 bg-neutral-950/80 backdrop-blur-md sticky top-0 z-40 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-pink to-brand-gold flex items-center justify-center shadow-lg">
            <Sparkles className="w-5 h-5 text-neutral-950 animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white leading-none">Carlita Nails</h1>
            <p className="text-xs text-neutral-400 mt-1 font-medium">Panel de imágenes e íconos</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Mobile Preview Trigger */}
          <button
            type="button"
            onClick={() => setShowMobilePreview(true)}
            className="md:hidden flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold border border-neutral-700/50 transition-all cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            Ver vista previa
          </button>

          <button
            type="button"
            onClick={handleExit}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-950/40 hover:bg-red-900/40 text-red-400 text-xs font-bold border border-red-900/30 transition-all cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Salir del panel
          </button>
        </div>
      </header>

      {/* Work Area Grid */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Side: Customizer Controls */}
        <main className="w-full md:w-[480px] shrink-0 border-r border-neutral-800 bg-neutral-950/30 flex flex-col justify-between overflow-y-auto">
          <div className="p-6 space-y-6">
            
            {/* Appointment Reminder Notifications */}
            <div className="bg-gradient-to-r from-[#f37b9b]/15 to-[#f37b9b]/5 border border-[#f37b9b]/30 p-4 rounded-xl space-y-3">
              <div className="flex items-start gap-2.5">
                <Bell className="w-4 h-4 text-[#f37b9b] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-white">Recordatorio de citas</h4>
                  <p className="text-[11px] text-neutral-300 mt-0.5">
                    Activa las notificaciones en este dispositivo para recibir un aviso 2 horas antes de cada cita que confirmes.
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleEnableNotifications}
                  disabled={pushStatus === 'working'}
                  className="flex-1 py-2 px-3 bg-[#f37b9b] hover:bg-[#ef6b8e] disabled:opacity-60 text-white rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Bell className="w-3.5 h-3.5" />
                  {pushStatus === 'working' ? 'Activando...' : pushStatus === 'enabled' ? 'Notificaciones activadas' : 'Activar notificaciones'}
                </button>
                {pushStatus === 'enabled' && (
                  <button
                    type="button"
                    onClick={handleTestNotification}
                    className="px-3 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
                  >
                    Probar
                  </button>
                )}
              </div>
              {pushStatus === 'error' && pushError && (
                <p className="text-[10px] text-red-400">{pushError}</p>
              )}
            </div>

            {/* Automatic Migration Banner */}
            {hasLocalResources() && (
              <div className="bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/40 p-4 rounded-xl space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-white">Recursos locales detectados</h4>
                    <p className="text-[11px] text-neutral-300 mt-0.5">Detectamos que tienes imágenes o videos guardados de forma local. Te recomendamos migrarlos a Cloudflare para que sean accesibles para todos los usuarios.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    askConfirm('¿Deseas migrar todos tus recursos locales a Cloudflare de forma automática?', async () => {
                      triggerNotification('Migrando recursos locales...');
                      const res = await migrateLocalAssets();
                      if (res.success) {
                        triggerNotification('¡Migración exitosa!');
                      } else {
                        const errorMsg = res.error ? String(res.error).toLowerCase() : '';
                        if (errorMsg.includes('cloudflare') || errorMsg.includes('worker') || errorMsg.includes('unauthorized')) {
                          setShowRlsModal(true);
                        } else {
                          alert(`Error en la migración: ${res.error}`);
                        }
                      }
                    });
                  }}
                  className="w-full py-2 px-3 bg-amber-500 hover:bg-amber-400 text-neutral-950 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  Migrar recursos locales
                </button>
              </div>
            )}

            {/* Nav Tabs */}
            <div className="grid grid-cols-3 sm:grid-cols-7 gap-1 p-1 bg-neutral-900/80 rounded-xl border border-neutral-800/40">
              <button
                type="button"
                onClick={() => { setActiveSection('logo'); setEditingItemId(null); setIsAddingNew(false); }}
                className={`py-2 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                  activeSection === 'logo' 
                    ? 'bg-neutral-800 text-white shadow-sm' 
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Logo
              </button>
              <button
                type="button"
                onClick={() => { setActiveSection('video'); setEditingItemId(null); setIsAddingNew(false); }}
                className={`py-2 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                  activeSection === 'video' 
                    ? 'bg-neutral-800 text-white shadow-sm' 
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Video
              </button>
              <button
                type="button"
                onClick={() => { setActiveSection('categories'); setEditingItemId(null); setIsAddingNew(false); }}
                className={`py-2 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                  activeSection === 'categories' 
                    ? 'bg-neutral-800 text-white shadow-sm' 
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Categorías
              </button>
              <button
                type="button"
                onClick={() => { setActiveSection('services'); setEditingItemId(null); setIsAddingNew(false); }}
                className={`py-2 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                  activeSection === 'services' 
                    ? 'bg-neutral-800 text-white shadow-sm' 
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Servicios
              </button>
              <button
                type="button"
                onClick={() => { setActiveSection('social'); setEditingItemId(null); setIsAddingNew(false); }}
                className={`py-2 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                  activeSection === 'social' 
                    ? 'bg-neutral-800 text-white shadow-sm' 
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Redes
              </button>
              <button
                type="button"
                onClick={() => { setActiveSection('retiroPrevio'); setEditingItemId(null); setIsAddingNew(false); }}
                className={`py-2 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                  activeSection === 'retiroPrevio'
                    ? 'bg-neutral-800 text-white shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Retiro Previo
              </button>
              <button
                type="button"
                onClick={() => { setActiveSection('gallery'); setEditingItemId(null); setIsAddingNew(false); }}
                className={`py-2 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                  activeSection === 'gallery'
                    ? 'bg-neutral-800 text-white shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Galería
              </button>
            </div>

            {/* Logo Section */}
            {activeSection === 'logo' && (
              <div className="space-y-4 animate-fade-in">
                <div className="bg-neutral-900/60 p-5 rounded-2xl border border-neutral-800/60 space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-neutral-800/50">
                    <h3 className="text-sm font-bold text-neutral-200">Logo principal</h3>
                    <button
                      type="button"
                      onClick={() => {
                        restoreOriginal('logo');
                        triggerNotification('Logo original restaurado temporalmente.');
                      }}
                      className="flex items-center gap-1 text-[11px] text-brand-gold hover:underline font-bold bg-transparent border-none cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restaurar original
                    </button>
                  </div>

                  <div className="flex flex-col items-center gap-4 py-2">
                    <div className="w-32 h-32 rounded-full bg-neutral-950 border border-neutral-800 p-2 flex items-center justify-center overflow-hidden relative group">
                      <img
                        src={draftAssets.logo}
                        alt="Logo actual preview"
                        className="w-full h-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    
                    <div className="w-full pt-1">
                      <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-neutral-800 hover:border-neutral-700 rounded-xl cursor-pointer bg-neutral-950/40 hover:bg-neutral-950/80 transition-all">
                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                          <Upload className="w-5 h-5 text-neutral-500 mb-1.5" />
                          <p className="text-xs text-neutral-400 font-bold">Cambiar logo</p>
                          <p className="text-[10px] text-neutral-600 mt-0.5">PNG, JPG, JPEG, WebP</p>
                        </div>
                        <input
                          type="file"
                          className="hidden"
                          accept="image/png, image/jpeg, image/jpg, image/webp"
                          onChange={(e) => handleImageUpload(e, updateDraftLogo)}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Video Section */}
            {activeSection === 'video' && (
              <div className="space-y-4 animate-fade-in">
                <div className="bg-neutral-900/60 p-5 rounded-2xl border border-neutral-800/60 space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-neutral-800/50">
                    <h3 className="text-sm font-bold text-neutral-200">Video de introducción</h3>
                    <button
                      type="button"
                      onClick={() => {
                        restoreOriginal('video');
                        triggerNotification('Video original restaurado temporalmente.');
                      }}
                      className="flex items-center gap-1 text-[11px] text-brand-gold hover:underline font-bold bg-transparent border-none cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restaurar original
                    </button>
                  </div>

                  <div className="flex flex-col gap-4">
                    {draftAssets.introVideo ? (
                      <div className="relative rounded-xl border border-neutral-800 bg-neutral-950 overflow-hidden aspect-video flex items-center justify-center group">
                        <video
                          src={draftAssets.introVideo}
                          className="w-full h-full object-contain"
                          controls
                          muted
                          playsInline
                        />
                        <button
                          type="button"
                          onClick={() => {
                            updateDraftIntroVideo('');
                            triggerNotification('Video eliminado del borrador.');
                          }}
                          className="absolute top-2 right-2 bg-red-600 hover:bg-red-700 text-white p-2 rounded-lg transition-all shadow-md cursor-pointer"
                          title="Eliminar video"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-neutral-800 bg-neutral-950/40 py-8 px-4 text-center">
                        <Video className="w-8 h-8 text-neutral-600 mx-auto mb-2" />
                        <p className="text-xs text-neutral-400 font-bold">No hay video configurado</p>
                        <p className="text-[10px] text-neutral-500 mt-1">Se reproducirá una transición limpia sin video en la bienvenida.</p>
                      </div>
                    )}

                    <div className="w-full">
                      <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-neutral-800 hover:border-neutral-700 rounded-xl cursor-pointer bg-neutral-950/40 hover:bg-neutral-950/80 transition-all">
                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                          <Upload className="w-5 h-5 text-neutral-500 mb-1.5" />
                          <p className="text-xs text-neutral-400 font-bold">Cambiar video</p>
                          <p className="text-[10px] text-neutral-600 mt-0.5">Únicamente archivos .mp4 o .webm (Max 25MB)</p>
                        </div>
                        <input
                          type="file"
                          className="hidden"
                          accept="video/mp4, video/webm"
                          onChange={handleVideoUpload}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Categories Section */}
            {activeSection === 'categories' && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex flex-col gap-3 pb-2 border-b border-neutral-800">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-neutral-200">Categorías</h3>
                    <button
                      type="button"
                      onClick={() => {
                        askConfirm('¿Estás seguro de que deseas restaurar las categorías originales? Esto no elimina tus servicios, pero sí las categorías que hayas agregado o modificado.', () => {
                          restoreOriginalCategories();
                          triggerNotification('Categorías restauradas al original.');
                        });
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-bold text-neutral-350 hover:text-white transition-all cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restaurar originales
                    </button>
                  </div>
                  <p className="text-xs text-neutral-400">Oculta, elimina o agrega categorías. Presiona "Cambiar" para configurar el ícono o imagen de cada una.</p>

                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingCategory(!isAddingCategory);
                      setEditingItemId(null);
                    }}
                    className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-gold hover:bg-brand-gold/90 text-neutral-950 text-xs font-bold transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" />
                    {isAddingCategory ? 'Cancelar nueva categoría' : 'Agregar nueva categoría'}
                  </button>
                </div>

                {/* Create New Category Form */}
                {isAddingCategory && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newCategory.nombre.trim()) {
                        alert('El nombre de la categoría es requerido.');
                        return;
                      }
                      const id = 'cat_' + Date.now();
                      updateDraftCategories([
                        ...draftCategories,
                        {
                          id,
                          nombre: newCategory.nombre.trim(),
                          descripcion: newCategory.descripcion.trim(),
                          badge: '',
                          badgeIcon: 'Star',
                          tituloDetalle: `Selecciona una opción de ${newCategory.nombre.trim()}`,
                          tipo: 'lista',
                          preguntaRetiroPrevio: newCategory.preguntaRetiroPrevio,
                          activo: true,
                        },
                      ]);
                      setIsAddingCategory(false);
                      setNewCategory({ nombre: '', descripcion: '', preguntaRetiroPrevio: false });
                      triggerNotification('Categoría creada. No olvides agregarle servicios en la pestaña "Servicios".');
                    }}
                    className="bg-neutral-900/80 p-5 rounded-2xl border border-brand-gold/20 space-y-4 animate-scale-in"
                  >
                    <h4 className="text-xs font-bold text-brand-gold uppercase tracking-wider">Nueva Categoría</h4>

                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase font-bold tracking-wider text-neutral-400">Nombre</label>
                      <input
                        type="text"
                        required
                        value={newCategory.nombre}
                        onChange={(e) => setNewCategory({ ...newCategory, nombre: e.target.value })}
                        placeholder="Ej: Manicure Spa"
                        className="w-full bg-neutral-950 border border-neutral-850 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-brand-gold transition-colors"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase font-bold tracking-wider text-neutral-400">Descripción corta</label>
                      <textarea
                        value={newCategory.descripcion}
                        onChange={(e) => setNewCategory({ ...newCategory, descripcion: e.target.value })}
                        placeholder="Ej: Cuidado relajante de manos y cutículas."
                        rows={2}
                        className="w-full bg-neutral-950 border border-neutral-850 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-brand-gold transition-colors resize-none"
                      />
                    </div>

                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={newCategory.preguntaRetiroPrevio}
                        onChange={(e) => setNewCategory({ ...newCategory, preguntaRetiroPrevio: e.target.checked })}
                        className="accent-brand-gold w-3.5 h-3.5"
                      />
                      <span className="text-xs text-neutral-300">Preguntar si necesita retiro previo (como en "Nuevo Set")</span>
                    </label>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="submit"
                        className="flex-1 py-2 rounded-xl bg-brand-gold hover:bg-brand-gold/90 text-neutral-950 font-bold text-xs shadow-lg transition-all active:scale-[0.98] cursor-pointer"
                      >
                        Crear categoría
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsAddingCategory(false)}
                        className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs border border-neutral-700 cursor-pointer transition-all"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-3">
                  {draftCategories.map((cat) => {
                    const info = draftAssets.categoryIcons[cat.id] || { type: 'icon' as const, value: 'Sparkles' };
                    const editKey = `cat_edit_${cat.id}`;
                    const isEditing = editingItemId === editKey;

                    return (
                      <div key={cat.id} className={`p-4 rounded-xl border space-y-4 transition-all ${cat.activo ? 'bg-neutral-900/60 border-neutral-800/60' : 'bg-neutral-950/40 border-neutral-900 opacity-60'}`}>
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-10 h-10 rounded-xl bg-neutral-950 border border-neutral-800 flex items-center justify-center relative overflow-hidden shrink-0">
                              <AssetRenderer asset={info} className="w-5 h-5 text-brand-gold" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-white truncate flex items-center gap-1.5">
                                {cat.nombre}
                                {!cat.activo && (
                                  <span className="text-[8px] bg-neutral-800 text-neutral-400 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">Oculta</span>
                                )}
                              </p>
                              <p className="text-[10px] text-neutral-500 truncate">{cat.descripcion}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                updateDraftCategories(draftCategories.map((c) => c.id === cat.id ? { ...c, activo: !c.activo } : c));
                              }}
                              className="p-1.5 rounded-lg bg-neutral-950 border border-neutral-850 text-neutral-400 hover:text-white transition-all cursor-pointer"
                              title={cat.activo ? 'Ocultar categoría' : 'Mostrar categoría'}
                            >
                              {cat.activo ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingItemId(isEditing ? null : editKey)}
                              className="px-3 py-1.5 text-xs font-bold rounded-lg bg-neutral-800 text-neutral-200 hover:text-white hover:bg-neutral-700 transition-all cursor-pointer"
                            >
                              Cambiar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                askConfirm(`¿Eliminar la categoría "${cat.nombre}"? Los servicios que tenía quedarán en "Otros" dentro de Servicios.`, () => {
                                  updateDraftCategories(draftCategories.filter((c) => c.id !== cat.id));
                                  triggerNotification('Categoría eliminada del borrador.');
                                });
                              }}
                              className="p-1.5 rounded-lg bg-neutral-950 border border-neutral-850 text-red-400 hover:text-red-300 transition-all cursor-pointer"
                              title="Eliminar"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {isEditing && (
                          <div className="pt-3 border-t border-neutral-800/50 space-y-4 animate-scale-in">
                            <div className="space-y-1.5">
                              <label className="text-[10px] uppercase font-bold tracking-wider text-neutral-400">Nombre</label>
                              <input
                                type="text"
                                value={cat.nombre}
                                onChange={(e) => updateDraftCategories(draftCategories.map((c) => c.id === cat.id ? { ...c, nombre: e.target.value } : c))}
                                className="w-full bg-neutral-950 border border-neutral-850 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-brand-gold transition-colors"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-[10px] uppercase font-bold tracking-wider text-neutral-400">Descripción corta</label>
                              <textarea
                                value={cat.descripcion}
                                onChange={(e) => updateDraftCategories(draftCategories.map((c) => c.id === cat.id ? { ...c, descripcion: e.target.value } : c))}
                                rows={2}
                                className="w-full bg-neutral-950 border border-neutral-850 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-brand-gold transition-colors resize-none"
                              />
                            </div>
                            {cat.tipo !== 'relleno' && (
                              <label className="flex items-center gap-2 cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={cat.preguntaRetiroPrevio}
                                  onChange={(e) => updateDraftCategories(draftCategories.map((c) => c.id === cat.id ? { ...c, preguntaRetiroPrevio: e.target.checked } : c))}
                                  className="accent-brand-gold w-3.5 h-3.5"
                                />
                                <span className="text-xs text-neutral-300">Preguntar si necesita retiro previo</span>
                              </label>
                            )}

                            <IconPicker
                              currentInfo={info}
                              onSelectIcon={(iconName) => updateDraftCategoryIcon(cat.id, { type: 'icon', value: iconName })}
                              onUploadImage={(base64) => {
                                const initialInfo = { ...info };
                                updateDraftCategoryIcon(cat.id, {
                                  type: 'image',
                                  value: base64,
                                  scale: 1.0,
                                  positionX: 0,
                                  positionY: 0,
                                  fitMode: 'cover'
                                });
                                setAdjustingImage({
                                  base64,
                                  key: cat.id,
                                  type: 'category',
                                  initialInfo,
                                  label: cat.nombre
                                });
                              }}
                              handleImageUpload={handleImageUpload}
                              onStartAdjust={() => {
                                if (info.type === 'image') {
                                  setAdjustingImage({
                                    base64: info.value,
                                    key: cat.id,
                                    type: 'category',
                                    initialInfo: { ...info },
                                    label: cat.nombre
                                  });
                                }
                              }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Services Section */}
            {activeSection === 'services' && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex flex-col gap-3 pb-2 border-b border-neutral-800">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-neutral-200">Gestión de Servicios</h3>
                    <button
                      type="button"
                      onClick={() => {
                        askConfirm('¿Estás seguro de que deseas restaurar TODOS los servicios y sus íconos a la configuración original de fábrica? Esto sobrescribirá tus cambios actuales.', () => {
                          restoreOriginalServices();
                          triggerNotification('Servicios e íconos restaurados al original.');
                        });
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-bold text-neutral-350 hover:text-white transition-all cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restaurar originales
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingNew(!isAddingNew);
                      setEditingItemId(null);
                    }}
                    className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-gold hover:bg-brand-gold/90 text-neutral-950 text-xs font-bold transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" />
                    {isAddingNew ? 'Cancelar nuevo servicio' : 'Agregar nuevo servicio'}
                  </button>
                </div>

                {/* Create New Service Form */}
                {isAddingNew && (
                  <form onSubmit={handleAddService} className="bg-neutral-900/80 p-5 rounded-2xl border border-brand-gold/20 space-y-4 animate-scale-in">
                    <h4 className="text-xs font-bold text-brand-gold uppercase tracking-wider">Nuevo Servicio</h4>
                    
                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase font-bold tracking-wider text-neutral-400">Nombre</label>
                      <input
                        type="text"
                        required
                        value={newService.nombre}
                        onChange={(e) => setNewService({ ...newService, nombre: e.target.value })}
                        placeholder="Ej: Uñas Acrílicas Esculpidas"
                        className="w-full bg-neutral-950 border border-neutral-850 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-brand-gold transition-colors"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase font-bold tracking-wider text-neutral-400">Precio ($)</label>
                        <input
                          type="number"
                          required
                          min="1"
                          value={newService.precio || ''}
                          onChange={(e) => setNewService({ ...newService, precio: Math.max(0, Number(e.target.value)) })}
                          placeholder="Ej: 450"
                          className="w-full bg-neutral-950 border border-neutral-850 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-brand-gold transition-colors"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase font-bold tracking-wider text-neutral-400">Categoría</label>
                        <select
                          value={newService.categoria}
                          onChange={(e) => setNewService({ ...newService, categoria: e.target.value })}
                          className="w-full bg-neutral-950 border border-neutral-850 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-brand-gold transition-colors"
                        >
                          {draftCategories.map((cat) => (
                            <option key={cat.id} value={cat.id}>{cat.nombre}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase font-bold tracking-wider text-neutral-400">Descripción corta (Opcional)</label>
                      <textarea
                        value={newService.descripcion}
                        onChange={(e) => setNewService({ ...newService, descripcion: e.target.value })}
                        placeholder="Ej: Incluye esmaltado semipermanente de un tono."
                        rows={2}
                        className="w-full bg-neutral-950 border border-neutral-850 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-brand-gold transition-colors resize-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 block mb-1">Ícono o Imagen Personalizada</label>
                      <IconPicker
                        currentInfo={newServiceIconInfo}
                        onSelectIcon={(iconName) => setNewServiceIconInfo({ type: 'icon', value: iconName })}
                        onUploadImage={(base64) => {
                          setNewServiceIconInfo({
                            type: 'image',
                            value: base64,
                            scale: 1.0,
                            positionX: 0,
                            positionY: 0,
                            fitMode: 'cover'
                          });
                        }}
                        handleImageUpload={handleImageUpload}
                      />
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="submit"
                        className="flex-1 py-2 rounded-xl bg-brand-gold hover:bg-brand-gold/90 text-neutral-950 font-bold text-xs shadow-lg transition-all active:scale-[0.98] cursor-pointer"
                      >
                        Crear servicio
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsAddingNew(false)}
                        className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs border border-neutral-700 cursor-pointer transition-all"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}

                {/* Categorized Service List */}
                <div className="space-y-6">
                  {[
                    ...draftCategories.map((c) => ({ key: c.id, label: c.nombre })),
                    // Catch-all bucket for services whose category no longer exists (e.g. deleted category)
                    { key: '__otros__', label: 'Otros' },
                  ].map(({ key: catKey, label: catLabel }) => {
                    const servicesInCat = catKey === '__otros__'
                      ? draftServices.filter(s => !draftCategories.some(c => c.id === s.categoria))
                      : draftServices.filter(s => s.categoria === catKey);

                    if (catKey === '__otros__' && servicesInCat.length === 0) return null;

                    return (
                      <div key={catKey} className="space-y-3">
                        <div className="flex items-center justify-between px-1">
                          <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-brand-pink" />
                            {catLabel}
                          </h4>
                          <span className="text-[10px] text-neutral-500 font-bold bg-neutral-900 px-2 py-0.5 rounded-full">
                            {servicesInCat.length}
                          </span>
                        </div>

                        <div className="space-y-2">
                          {servicesInCat.length === 0 ? (
                            <p className="text-[10px] text-neutral-500 italic px-2 py-1">No hay servicios en esta categoría.</p>
                          ) : (
                            servicesInCat.map((service) => {
                              const iconInfo = getServiceIcon(service.id, service.icono);
                              const isEditing = editingItemId === service.id;

                              return (
                                <div 
                                  key={service.id} 
                                  className={`p-4 rounded-xl border transition-all ${
                                    service.activo 
                                      ? 'bg-neutral-900/60 border-neutral-800/60' 
                                      : 'bg-neutral-950/40 border-neutral-900 opacity-60'
                                  }`}
                                >
                                  {/* Service Card View Mode */}
                                  {!isEditing && (
                                    <div className="space-y-3">
                                      <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0 flex-1">
                                          <div className="w-10 h-10 rounded-xl bg-neutral-950 border border-neutral-800 flex items-center justify-center relative overflow-hidden shrink-0">
                                            <AssetRenderer asset={iconInfo} className="w-5 h-5 text-brand-gold" />
                                          </div>
                                          <div className="min-w-0">
                                            <p className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                                              {service.nombre}
                                              {!service.activo && (
                                                <span className="text-[8px] bg-neutral-800 text-neutral-400 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">Oculto</span>
                                              )}
                                            </p>
                                            <p translate="no" className="notranslate text-[11px] text-[#f37b9b] font-bold mt-0.5">
                                              {formatCurrency(service.precio)}
                                            </p>
                                          </div>
                                        </div>

                                        {/* Action Control Icons */}
                                        <div className="flex items-center gap-1 shrink-0">
                                          {/* Move Up */}
                                          <button
                                            type="button"
                                            disabled={!canMoveUp(service.id)}
                                            onClick={() => moveService(service.id, 'up')}
                                            className="p-1.5 rounded-lg bg-neutral-950 border border-neutral-850 text-neutral-400 hover:text-white disabled:opacity-20 disabled:pointer-events-none transition-all cursor-pointer"
                                            title="Subir posición"
                                          >
                                            <ArrowUp className="w-3.5 h-3.5" />
                                          </button>
                                          {/* Move Down */}
                                          <button
                                            type="button"
                                            disabled={!canMoveDown(service.id)}
                                            onClick={() => moveService(service.id, 'down')}
                                            className="p-1.5 rounded-lg bg-neutral-950 border border-neutral-850 text-neutral-400 hover:text-white disabled:opacity-20 disabled:pointer-events-none transition-all cursor-pointer"
                                            title="Bajar posición"
                                          >
                                            <ArrowDown className="w-3.5 h-3.5" />
                                          </button>
                                          {/* Delete */}
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteService(service.id, service.nombre)}
                                            className="p-1.5 rounded-lg bg-neutral-950 border border-neutral-850 text-red-400 hover:text-red-300 transition-all cursor-pointer"
                                            title="Eliminar"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </div>

                                      {service.descripcion && (
                                        <p className="text-[10px] text-neutral-400 line-clamp-2 italic">{service.descripcion}</p>
                                      )}

                                      <div className="flex items-center justify-between pt-2 border-t border-neutral-850/50">
                                        <div className="flex items-center gap-2">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const list = draftServices.map(s => s.id === service.id ? { ...s, activo: !s.activo } : s);
                                              updateDraftServices(list);
                                              triggerNotification(`Servicio ${service.activo ? 'ocultado' : 'visibilizado'} con éxito.`);
                                            }}
                                            className={`px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-wider rounded-md transition-all cursor-pointer ${
                                              service.activo 
                                                ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/30' 
                                                : 'bg-neutral-800 text-neutral-400 border border-neutral-750'
                                            }`}
                                          >
                                            {service.activo ? 'Visible' : 'Oculto'}
                                          </button>
                                        </div>

                                        <button
                                          type="button"
                                          onClick={() => startEditingService(service)}
                                          className="px-3 py-1.5 text-xs font-bold rounded-lg bg-neutral-800 text-neutral-200 hover:text-white hover:bg-neutral-750 transition-all cursor-pointer"
                                        >
                                          Editar detalles
                                        </button>
                                      </div>
                                    </div>
                                  )}

                                  {/* Service Card Edit Mode */}
                                  {isEditing && editFormState && (
                                    <div className="space-y-3.5 animate-scale-in">
                                      <h5 className="text-[10px] font-bold text-brand-gold uppercase tracking-wider">Editando Servicio</h5>
                                      
                                      <div className="space-y-1">
                                        <label className="text-[9px] uppercase font-bold tracking-wider text-neutral-400">Nombre del servicio</label>
                                        <input
                                          type="text"
                                          required
                                          value={editFormState.nombre}
                                          onChange={(e) => setEditFormState({ ...editFormState, nombre: e.target.value })}
                                          className="w-full bg-neutral-950 border border-neutral-850 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-gold transition-colors"
                                        />
                                      </div>

                                      <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-1">
                                          <label className="text-[9px] uppercase font-bold tracking-wider text-neutral-400">Precio ($)</label>
                                          <input
                                            type="number"
                                            required
                                            min="1"
                                            value={editFormState.precio || ''}
                                            onChange={(e) => setEditFormState({ ...editFormState, precio: Math.max(0, Number(e.target.value)) })}
                                            className="w-full bg-neutral-950 border border-neutral-850 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-gold transition-colors"
                                          />
                                        </div>

                                        <div className="space-y-1">
                                          <label className="text-[9px] uppercase font-bold tracking-wider text-neutral-400">Categoría</label>
                                          <select
                                            value={editFormState.categoria}
                                            onChange={(e) => setEditFormState({ ...editFormState, categoria: e.target.value })}
                                            className="w-full bg-neutral-950 border border-neutral-850 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-brand-gold transition-colors"
                                          >
                                            {draftCategories.map((cat) => (
                                              <option key={cat.id} value={cat.id}>{cat.nombre}</option>
                                            ))}
                                          </select>
                                        </div>
                                      </div>

                                      <div className="space-y-1">
                                        <label className="text-[9px] uppercase font-bold tracking-wider text-neutral-400">Descripción corta</label>
                                        <textarea
                                          value={editFormState.descripcion}
                                          onChange={(e) => setEditFormState({ ...editFormState, descripcion: e.target.value })}
                                          rows={2}
                                          className="w-full bg-neutral-950 border border-neutral-850 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-brand-gold transition-colors resize-none"
                                        />
                                      </div>

                                      <div className="flex items-center justify-between bg-neutral-950 p-2 rounded-lg border border-neutral-850">
                                        <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider pl-1">Estado de Visibilidad</span>
                                        <button
                                          type="button"
                                          onClick={() => setEditFormState({ ...editFormState, activo: !editFormState.activo })}
                                          className={`px-3 py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${
                                            editFormState.activo 
                                              ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/30' 
                                              : 'bg-neutral-800 text-neutral-400 border border-neutral-700'
                                          }`}
                                        >
                                          {editFormState.activo ? 'Visible' : 'Oculto'}
                                        </button>
                                      </div>

                                      <div className="space-y-1.5">
                                        <label className="text-[9px] uppercase font-bold tracking-wider text-neutral-400 block mb-1">Cambiar Ícono o Imagen</label>
                                        <IconPicker
                                          currentInfo={iconInfo}
                                          onSelectIcon={(iconName) => updateDraftServiceIcon(service.id, { type: 'icon', value: iconName })}
                                          onUploadImage={(base64) => {
                                            const initialInfo = { ...iconInfo };
                                            updateDraftServiceIcon(service.id, {
                                              type: 'image',
                                              value: base64,
                                              scale: 1.0,
                                              positionX: 0,
                                              positionY: 0,
                                              fitMode: 'cover'
                                            });
                                            setAdjustingImage({
                                              base64,
                                              key: service.id,
                                              type: 'service',
                                              initialInfo,
                                              label: service.nombre
                                            });
                                          }}
                                          handleImageUpload={handleImageUpload}
                                          onStartAdjust={() => {
                                            if (iconInfo.type === 'image') {
                                              setAdjustingImage({
                                                base64: iconInfo.value,
                                                key: service.id,
                                                type: 'service',
                                                initialInfo: { ...iconInfo },
                                                label: service.nombre
                                              });
                                            }
                                          }}
                                        />
                                      </div>

                                      <div className="flex gap-2 pt-1">
                                        <button
                                          type="button"
                                          onClick={() => handleSaveEditService(service.id)}
                                          className="flex-1 py-1.5 rounded-lg bg-brand-gold hover:bg-brand-gold/90 text-neutral-950 font-bold text-xs transition-all cursor-pointer"
                                        >
                                          Aplicar cambios
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingItemId(null);
                                            setEditFormState(null);
                                          }}
                                          className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-750 text-white font-bold text-xs border border-neutral-700 cursor-pointer transition-all"
                                        >
                                          Cancelar
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Redes Sociales Section */}
            {activeSection === 'social' && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
                  <div>
                    <h3 className="text-sm font-bold text-neutral-200">Redes Sociales</h3>
                    <p className="text-[11px] text-neutral-400 mt-0.5">Configura los accesos directos de redes sociales en la pantalla de bienvenida.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      askConfirm('¿Estás seguro de que deseas restaurar los enlaces de redes sociales originales?', () => {
                        restoreOriginalSocialLinks();
                        triggerNotification('Enlaces originales restaurados en borrador.');
                      });
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-bold text-neutral-350 hover:text-white transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restaurar enlaces originales
                  </button>
                </div>

                <div className="space-y-4 bg-neutral-900/60 p-5 rounded-2xl border border-neutral-800/60">
                  {/* TikTok */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Music className="w-4 h-4 text-brand-pink" />
                      Enlace de TikTok
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={draftSocialLinks?.tiktok || ''}
                        onChange={(e) => updateDraftSocialLinks({ ...draftSocialLinks, tiktok: e.target.value })}
                        placeholder="https://www.tiktok.com/@tu_usuario"
                        className="flex-1 bg-neutral-950 border border-neutral-850 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-brand-gold transition-colors"
                      />
                      <a
                        href={draftSocialLinks?.tiktok || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          if (!draftSocialLinks?.tiktok) {
                            e.preventDefault();
                            alert('Por favor, ingresa un enlace de TikTok primero.');
                          }
                        }}
                        className="px-4 py-2.5 rounded-xl bg-neutral-850 hover:bg-neutral-800 border border-neutral-800 hover:border-neutral-700 text-xs font-bold text-neutral-200 hover:text-white transition-all flex items-center justify-center cursor-pointer select-none"
                      >
                        Probar enlace
                      </a>
                    </div>
                  </div>

                  {/* Instagram */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Instagram className="w-4 h-4 text-[#dc978f]" />
                      Enlace de Instagram
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={draftSocialLinks?.instagram || ''}
                        onChange={(e) => updateDraftSocialLinks({ ...draftSocialLinks, instagram: e.target.value })}
                        placeholder="https://www.instagram.com/tu_usuario"
                        className="flex-1 bg-neutral-950 border border-neutral-850 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-brand-gold transition-colors"
                      />
                      <a
                        href={draftSocialLinks?.instagram || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          if (!draftSocialLinks?.instagram) {
                            e.preventDefault();
                            alert('Por favor, ingresa un enlace de Instagram primero.');
                          }
                        }}
                        className="px-4 py-2.5 rounded-xl bg-neutral-850 hover:bg-neutral-800 border border-neutral-800 hover:border-neutral-700 text-xs font-bold text-neutral-200 hover:text-white transition-all flex items-center justify-center cursor-pointer select-none"
                      >
                        Probar enlace
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Retiro Previo Section */}
            {activeSection === 'retiroPrevio' && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
                  <div>
                    <h3 className="text-sm font-bold text-neutral-200">Pregunta de Retiro Previo</h3>
                    <p className="text-[11px] text-neutral-400 mt-0.5">Se muestra al elegir "Nuevo Set", antes de escoger el diseño, para preguntar si hace falta un retiro primero.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      askConfirm('¿Estás seguro de que deseas restaurar la pregunta de retiro previo a su configuración original?', () => {
                        restoreOriginalRetiroPrevio();
                        triggerNotification('Configuración original restaurada en borrador.');
                      });
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-bold text-neutral-350 hover:text-white transition-all cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restaurar original
                  </button>
                </div>

                <div className="space-y-4 bg-neutral-900/60 p-5 rounded-2xl border border-neutral-800/60">
                  {/* Question text */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-white">Texto de la pregunta</label>
                    <textarea
                      value={draftRetiroPrevio.pregunta}
                      onChange={(e) => updateDraftRetiroPrevio({ ...draftRetiroPrevio, pregunta: e.target.value })}
                      rows={2}
                      className="w-full bg-neutral-950 border border-neutral-850 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-brand-gold transition-colors resize-none"
                    />
                  </div>

                  {/* Option: No */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-white">Opción "uñas naturales" (sin costo)</label>
                    <input
                      type="text"
                      value={draftRetiroPrevio.opcionNo}
                      onChange={(e) => updateDraftRetiroPrevio({ ...draftRetiroPrevio, opcionNo: e.target.value })}
                      className="w-full bg-neutral-950 border border-neutral-850 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-brand-gold transition-colors"
                    />
                  </div>

                  {/* Option: Sí + Price */}
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-white">Opción "necesito retiro"</label>
                      <input
                        type="text"
                        value={draftRetiroPrevio.opcionSi}
                        onChange={(e) => updateDraftRetiroPrevio({ ...draftRetiroPrevio, opcionSi: e.target.value })}
                        className="w-full bg-neutral-950 border border-neutral-850 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-brand-gold transition-colors"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-white">Costo extra ({CONFIG.moneda})</label>
                      <input
                        type="number"
                        min={0}
                        value={draftRetiroPrevio.precio}
                        onChange={(e) => updateDraftRetiroPrevio({ ...draftRetiroPrevio, precio: parseFloat(e.target.value) || 0 })}
                        className="w-full sm:w-28 bg-neutral-950 border border-neutral-850 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-brand-gold transition-colors"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  {[
                    { key: 'no' as const, label: 'Ícono "uñas naturales"' },
                    { key: 'si' as const, label: 'Ícono "necesito retiro"' },
                  ].map(({ key, label }) => {
                    const info = draftAssets.retiroPrevioIcons[key];
                    const editKey = `rp_${key}`;
                    const isEditing = editingItemId === editKey;

                    return (
                      <div key={key} className="bg-neutral-900/60 p-4 rounded-xl border border-neutral-800/60 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-neutral-950 border border-neutral-800 flex items-center justify-center relative overflow-hidden shrink-0">
                              <AssetRenderer asset={info} className="w-5 h-5 text-brand-gold" />
                            </div>
                            <span className="text-sm font-bold text-white">{label}</span>
                          </div>

                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setEditingItemId(isEditing ? null : editKey)}
                              className="px-3 py-1.5 text-xs font-bold rounded-lg bg-neutral-800 text-neutral-200 hover:text-white hover:bg-neutral-700 transition-all cursor-pointer"
                            >
                              Cambiar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                restoreOriginal('retiroPrevioIcon', key);
                                triggerNotification(`Ícono restaurado.`);
                              }}
                              className="p-1.5 text-neutral-500 hover:text-brand-gold transition-all cursor-pointer"
                              title="Restaurar original"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {isEditing && (
                          <div className="pt-3 border-t border-neutral-800/50 space-y-3 animate-scale-in">
                            <IconPicker
                              currentInfo={info}
                              onSelectIcon={(iconName) => updateDraftRetiroPrevioIcon(key, { type: 'icon', value: iconName })}
                              onUploadImage={(base64) => {
                                const initialInfo = { ...info };
                                updateDraftRetiroPrevioIcon(key, {
                                  type: 'image',
                                  value: base64,
                                  scale: 1.0,
                                  positionX: 0,
                                  positionY: 0,
                                  fitMode: 'cover'
                                });
                                setAdjustingImage({
                                  base64,
                                  key,
                                  type: 'retiroPrevio',
                                  initialInfo,
                                  label
                                });
                              }}
                              handleImageUpload={handleImageUpload}
                              onStartAdjust={() => {
                                if (info.type === 'image') {
                                  setAdjustingImage({
                                    base64: info.value,
                                    key,
                                    type: 'retiroPrevio',
                                    initialInfo: { ...info },
                                    label
                                  });
                                }
                              }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Gallery Section */}
            {activeSection === 'gallery' && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
                  <div>
                    <h3 className="text-sm font-bold text-neutral-200">Galería de trabajos</h3>
                    <p className="text-[11px] text-neutral-400 mt-0.5">Fotos de diseños ya realizados. Las clientas las ven en el botón "Galería" y pueden elegir "Quiero exactamente esta".</p>
                  </div>
                </div>

                <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed border-neutral-800 hover:border-brand-gold/50 bg-neutral-900/40 cursor-pointer transition-all">
                  <UploadCloud className="w-6 h-6 text-neutral-500" />
                  <span className="text-xs font-bold text-neutral-300">Subir fotos</span>
                  <span className="text-[10px] text-neutral-500">Puedes seleccionar varias a la vez</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleGalleryUpload}
                    className="hidden"
                  />
                </label>

                {draftGalleryImages.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {draftGalleryImages.map((img, index) => (
                      <div key={index} className="relative aspect-square rounded-xl overflow-hidden border border-neutral-800 bg-neutral-950 group">
                        <img src={img} alt={`Galería ${index + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => {
                            askConfirm('¿Eliminar esta foto de la galería?', () => {
                              removeDraftGalleryImage(index);
                              triggerNotification('Foto eliminada del borrador.');
                            });
                          }}
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 hover:bg-red-500 text-white flex items-center justify-center transition-all cursor-pointer opacity-0 group-hover:opacity-100"
                          title="Eliminar"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {draftGalleryImages.length === 0 && (
                  <p className="text-xs text-neutral-500 text-center py-4">Aún no has subido fotos a la galería.</p>
                )}
              </div>
            )}

          </div>

          {/* Action Bar (Stays pinned at bottom) */}
          <footer className="border-t border-neutral-800 bg-neutral-950 p-6 flex items-center gap-3">
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className={`flex-1 min-h-[48px] rounded-xl font-bold text-sm tracking-wide shadow-lg transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center gap-1.5 ${
                isSaving 
                  ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed border border-neutral-850' 
                  : 'bg-brand-gold hover:bg-brand-gold/90 text-neutral-950'
              }`}
            >
              <Save className={`w-4 h-4 ${isSaving ? 'animate-spin' : ''}`} />
              {isSaving ? 'Guardando imagen...' : 'Guardar cambios'}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              disabled={isSaving}
              className={`px-4 min-h-[48px] rounded-xl font-bold text-sm transition-all border cursor-pointer flex items-center justify-center gap-1.5 ${
                isSaving 
                  ? 'bg-neutral-900/40 text-neutral-650 border-neutral-850 cursor-not-allowed' 
                  : 'bg-neutral-800 hover:bg-neutral-700 text-white border-neutral-700 active:scale-[0.98]'
              }`}
            >
              <X className="w-4 h-4" />
              Cancelar
            </button>
          </footer>
        </main>

        {/* Right Side: Desktop Live Preview Frame */}
        <section className="hidden md:flex flex-1 bg-neutral-950 items-center justify-center p-8 relative overflow-y-auto">
          <div className="absolute top-4 left-6 text-xs font-bold text-neutral-400 flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-brand-gold animate-ping" />
            VISTA PREVIA EN VIVO (TEMPORAL)
          </div>
          
          {/* Phone Frame wrapper */}
          <div className="w-[375px] h-[760px] rounded-[50px] border-[12px] border-neutral-800 shadow-2xl relative bg-brand-bg flex flex-col overflow-hidden">
            {/* Phone Camera notch */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-36 h-[22px] bg-neutral-800 rounded-b-2xl z-50 flex items-center justify-center">
              <div className="w-3 h-3 rounded-full bg-black mr-2" />
              <div className="w-8 h-1 rounded-full bg-neutral-900" />
            </div>

            {/* Inner frame content */}
            <div className="flex-1 overflow-y-auto pt-4 relative">
              {renderPreview()}
            </div>
          </div>
        </section>

      </div>

      {/* Mobile Preview Modal */}
      {showMobilePreview && (
        <div className="fixed inset-0 z-50 bg-neutral-950 flex flex-col animate-fade-in md:hidden">
          <header className="p-4 border-b border-neutral-850 flex items-center justify-between bg-neutral-950">
            <span className="text-xs font-bold text-brand-gold flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-brand-gold animate-ping" />
              Vista previa móvil
            </span>
            <button
              type="button"
              onClick={() => setShowMobilePreview(false)}
              className="p-2 rounded-lg bg-neutral-800 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Cerrar
            </button>
          </header>
          <div className="flex-1 overflow-y-auto bg-brand-bg relative">
            {renderPreview()}
          </div>
        </div>
      )}

      {/* Image Adjuster Modal overlay */}
      {adjustingImage && (
        <ImageAdjusterModal
          imgBase64={adjustingImage.base64}
          scale={
            adjustingImage.type === 'category'
              ? (draftAssets.categoryIcons[adjustingImage.key]?.scale ?? 1.0)
              : adjustingImage.type === 'retiroPrevio'
              ? (draftAssets.retiroPrevioIcons[adjustingImage.key as 'no' | 'si']?.scale ?? 1.0)
              : (draftAssets.serviceIcons[adjustingImage.key]?.scale ?? 1.0)
          }
          positionX={
            adjustingImage.type === 'category'
              ? (draftAssets.categoryIcons[adjustingImage.key]?.positionX ?? 0)
              : adjustingImage.type === 'retiroPrevio'
              ? (draftAssets.retiroPrevioIcons[adjustingImage.key as 'no' | 'si']?.positionX ?? 0)
              : (draftAssets.serviceIcons[adjustingImage.key]?.positionX ?? 0)
          }
          positionY={
            adjustingImage.type === 'category'
              ? (draftAssets.categoryIcons[adjustingImage.key]?.positionY ?? 0)
              : adjustingImage.type === 'retiroPrevio'
              ? (draftAssets.retiroPrevioIcons[adjustingImage.key as 'no' | 'si']?.positionY ?? 0)
              : (draftAssets.serviceIcons[adjustingImage.key]?.positionY ?? 0)
          }
          onChange={(params) => {
            const updatedInfo: AssetInfo = {
              type: 'image',
              value: adjustingImage.base64,
              scale: params.scale,
              positionX: params.positionX,
              positionY: params.positionY,
              fitMode: 'cover'
            };
            if (adjustingImage.type === 'category') {
              updateDraftCategoryIcon(adjustingImage.key as any, updatedInfo);
            } else if (adjustingImage.type === 'retiroPrevio') {
              updateDraftRetiroPrevioIcon(adjustingImage.key as 'no' | 'si', updatedInfo);
            } else {
              updateDraftServiceIcon(adjustingImage.key, updatedInfo);
            }
          }}
          onConfirm={() => {
            setAdjustingImage(null);
            triggerNotification('Imagen encuadrada. Ahora pulsa "Guardar cambios" abajo para publicarla.');
          }}
          onCancel={() => {
            if (adjustingImage.type === 'category') {
              updateDraftCategoryIcon(adjustingImage.key as any, adjustingImage.initialInfo);
            } else if (adjustingImage.type === 'retiroPrevio') {
              updateDraftRetiroPrevioIcon(adjustingImage.key as 'no' | 'si', adjustingImage.initialInfo);
            } else {
              updateDraftServiceIcon(adjustingImage.key, adjustingImage.initialInfo);
            }
            setAdjustingImage(null);
          }}
          title={adjustingImage.label}
        />
      )}

      {showRlsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fade-in text-left">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">

            {/* Header */}
            <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-950">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                <h4 className="font-bold text-white text-sm">Configuración de Cloudflare requerida</h4>
              </div>
              <button
                type="button"
                onClick={() => setShowRlsModal(false)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content Area */}
            <div className="p-6 overflow-y-auto space-y-4">
              <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl">
                <p className="text-xs text-amber-300 font-medium leading-relaxed">
                  Para permitir la subida de logos, íconos personalizados, videos y guardar la configuración de forma remota, necesitas desplegar el Cloudflare Worker incluido en este proyecto (carpeta <span className="text-white font-bold">cloudflare-worker/</span>) y conectar la app a él.
                </p>
              </div>

              <div className="space-y-2">
                <h5 className="text-xs font-bold text-neutral-300 font-sans">Pasos para configurarlo:</h5>
                <ol className="list-decimal list-inside text-xs text-neutral-400 space-y-1.5 pl-1 leading-relaxed font-sans">
                  <li>En la carpeta <span className="text-white font-medium">cloudflare-worker/</span>, ejecuta <span className="text-white font-medium">npm install</span>.</li>
                  <li>Ejecuta <span className="text-white font-medium">npx wrangler login</span> para conectar tu cuenta de Cloudflare.</li>
                  <li>Crea el bucket con <span className="text-white font-medium">npx wrangler r2 bucket create carlita-nails-assets</span>.</li>
                  <li>Define una clave secreta con <span className="text-white font-medium">npx wrangler secret put UPLOAD_KEY</span> (elige cualquier contraseña larga).</li>
                  <li>Publica el Worker con <span className="text-white font-medium">npx wrangler deploy</span> y copia la URL que te entrega.</li>
                  <li>En el archivo <span className="text-white font-medium">.env</span> de la app, define <span className="text-white font-medium">VITE_CF_WORKER_URL</span> con esa URL y <span className="text-white font-medium">VITE_CF_UPLOAD_KEY</span> con la misma clave secreta del paso anterior.</li>
                  <li>Reinicia la app. ¡Listo! Intenta guardar los cambios de nuevo.</li>
                </ol>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-neutral-800 bg-neutral-950 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowRlsModal(false)}
                className="px-5 py-2.5 rounded-xl bg-brand-gold hover:bg-brand-gold/90 text-neutral-950 text-xs font-bold transition-all cursor-pointer font-sans"
              >
                Entendido
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

// Sub-component for Picking Icon or Uploading Image
interface IconPickerProps {
  currentInfo: AssetInfo;
  onSelectIcon: (iconName: string) => void;
  onUploadImage: (base64: string) => void;
  handleImageUpload: (e: React.ChangeEvent<HTMLInputElement>, onDone: (base64: string) => void) => void;
  onStartAdjust?: () => void;
}

function IconPicker({ currentInfo, onSelectIcon, onUploadImage, handleImageUpload, onStartAdjust }: IconPickerProps) {
  const [tab, setTab] = useState<'icon' | 'image'>(currentInfo.type);

  return (
    <div className="bg-neutral-950/60 p-3.5 rounded-lg border border-neutral-800/40 space-y-3">
      {/* Icon vs Image tabs */}
      <div className="flex gap-2 pb-1 border-b border-neutral-900">
        <button
          type="button"
          onClick={() => setTab('icon')}
          className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
            tab === 'icon' 
              ? 'bg-neutral-850 text-white border border-neutral-700/50' 
              : 'text-neutral-500 hover:text-neutral-300'
          }`}
        >
          <Grid className="w-3 h-3" />
          Librería de íconos
        </button>
        <button
          type="button"
          onClick={() => setTab('image')}
          className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
            tab === 'image' 
              ? 'bg-neutral-850 text-white border border-neutral-700/50' 
              : 'text-neutral-500 hover:text-neutral-300'
          }`}
        >
          <ImageIcon className="w-3 h-3" />
          Subir imagen propia
        </button>
      </div>

      {/* Rendering tab contents */}
      {tab === 'icon' && (
        <div className="space-y-2">
          <p className="text-[10px] text-neutral-500 font-medium">Selecciona un ícono de la librería:</p>
          <div className="grid grid-cols-6 gap-1.5 max-h-[140px] overflow-y-auto p-1 bg-neutral-950 rounded-md border border-neutral-900">
            {AVAILABLE_LUCIDE_ICONS.map((iconName) => {
              const isSelected = currentInfo.type === 'icon' && currentInfo.value === iconName;
              return (
                <button
                  type="button"
                  key={iconName}
                  onClick={() => onSelectIcon(iconName)}
                  className={`p-2 rounded-lg hover:bg-neutral-800 flex justify-center items-center transition-all cursor-pointer ${
                    isSelected ? 'bg-brand-gold/20 text-brand-gold border border-brand-gold/30' : 'text-neutral-400 hover:text-white'
                  }`}
                  title={iconName}
                >
                  <AssetRenderer asset={{ type: 'icon', value: iconName }} className="w-4 h-4" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'image' && (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            {currentInfo.type === 'image' && (
              <div className="w-12 h-12 rounded-lg bg-neutral-900 border border-neutral-800 flex items-center justify-center overflow-hidden shrink-0 relative">
                <AssetRenderer asset={currentInfo} className="w-full h-full" />
              </div>
            )}
            <div className="flex-1 flex flex-col gap-2">
              <label className="flex items-center justify-center px-4 py-2 bg-neutral-900 border border-neutral-800 rounded-lg cursor-pointer hover:bg-neutral-800 transition-all text-xs font-bold text-neutral-300 hover:text-white">
                <Upload className="w-3.5 h-3.5 mr-1.5 text-neutral-500" />
                Subir PNG/JPG/WebP
                <input
                  type="file"
                  className="hidden"
                  accept="image/png, image/jpeg, image/jpg, image/webp"
                  onChange={(e) => handleImageUpload(e, onUploadImage)}
                />
              </label>

              {currentInfo.type === 'image' && onStartAdjust && (
                <button
                  type="button"
                  onClick={onStartAdjust}
                  className="flex items-center justify-center px-4 py-2 bg-neutral-800 border border-neutral-700/50 rounded-lg hover:bg-neutral-700 text-xs font-bold text-neutral-350 hover:text-white cursor-pointer transition-all"
                >
                  <Eye className="w-3.5 h-3.5 mr-1.5 text-brand-gold" />
                  Ajustar encuadre
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Interactive image zooming and panning cropper modal
interface ImageAdjusterModalProps {
  imgBase64: string;
  scale: number;
  positionX: number;
  positionY: number;
  onChange: (params: { scale: number; positionX: number; positionY: number }) => void;
  onConfirm: () => void;
  onCancel: () => void;
  title: string;
}

function ImageAdjusterModal({
  imgBase64,
  scale,
  positionX,
  positionY,
  onChange,
  onConfirm,
  onCancel,
  title,
}: ImageAdjusterModalProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [startOffset, setStartOffset] = useState({ x: 0, y: 0 });

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    setStartPos({ x: e.clientX, y: e.clientY });
    setStartOffset({ x: positionX, y: positionY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - startPos.x;
    const dy = e.clientY - startPos.y;
    onChange({
      scale,
      positionX: startOffset.x + dx,
      positionY: startOffset.y + dy,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    const handleGlobalMouseUp = () => {
      setIsDragging(false);
    };
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, []);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      setStartPos({ x: e.touches[0].clientX, y: e.touches[0].clientY });
      setStartOffset({ x: positionX, y: positionY });
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    const dx = e.touches[0].clientX - startPos.x;
    const dy = e.touches[0].clientY - startPos.y;
    onChange({
      scale,
      positionX: startOffset.x + dx,
      positionY: startOffset.y + dy,
    });
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Zoom helpers (Range 0.5 to 3.0)
  const handleZoomIn = () => {
    const nextScale = Math.min(3.0, scale + 0.1);
    onChange({ scale: parseFloat(nextScale.toFixed(2)), positionX, positionY });
  };

  const handleZoomOut = () => {
    const nextScale = Math.max(0.5, scale - 0.1);
    onChange({ scale: parseFloat(nextScale.toFixed(2)), positionX, positionY });
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextScale = parseFloat(e.target.value);
    onChange({ scale: nextScale, positionX, positionY });
  };

  const handleCenter = () => {
    onChange({ scale, positionX: 0, positionY: 0 });
  };

  const handleReset = () => {
    onChange({ scale: 1.0, positionX: 0, positionY: 0 });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fade-in">
      <div className="bg-neutral-900 border border-neutral-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-950">
          <div>
            <h4 className="font-bold text-white text-sm">Ajustar encuadre</h4>
            <p className="text-[11px] text-neutral-400 mt-0.5">{title}</p>
          </div>
          <button 
            type="button" 
            onClick={onCancel}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6 flex flex-col items-center gap-6">
          <p className="text-xs text-neutral-400 text-center">
            Arrastra la imagen con el dedo o mouse para moverla. Usa el deslizador para acercar o alejar.
          </p>

          {/* Target aspect-ratio box (Square w-44 h-44 matching rounded corners) */}
          <div 
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="w-44 h-44 rounded-[14px] bg-neutral-950 border-2 border-brand-gold/40 relative overflow-hidden cursor-move shadow-inner select-none flex items-center justify-center"
          >
            <img
              src={imgBase64}
              alt="Adjustment interactive preview"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
              style={{
                transform: `translate(${positionX}px, ${positionY}px) scale(${scale})`,
                transformOrigin: 'center center',
              }}
              referrerPolicy="no-referrer"
            />
            {/* Guide overlay */}
            <div className="absolute inset-2 border border-dashed border-white/20 pointer-events-none rounded-[8px]" />
          </div>

          {/* Zoom Controls */}
          <div className="w-full space-y-2">
            <div className="flex justify-between text-[11px] text-neutral-400 font-bold px-1">
              <span>Zoom</span>
              <span className="text-brand-gold">{Math.round(scale * 100)}%</span>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleZoomOut}
                className="w-8 h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 active:scale-95 text-white flex items-center justify-center transition-all font-bold text-sm select-none cursor-pointer"
              >
                -
              </button>
              <input
                type="range"
                min="0.5"
                max="3.0"
                step="0.05"
                value={scale}
                onChange={handleSliderChange}
                className="flex-1 accent-brand-gold bg-neutral-800 h-1 rounded-lg appearance-none cursor-pointer"
              />
              <button
                type="button"
                onClick={handleZoomIn}
                className="w-8 h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 active:scale-95 text-white flex items-center justify-center transition-all font-bold text-sm select-none cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          {/* Quick Helper Actions */}
          <div className="flex items-center gap-2 w-full pt-1">
            <button
              type="button"
              onClick={handleCenter}
              className="flex-1 py-2 rounded-lg bg-neutral-850 hover:bg-neutral-800 text-neutral-300 hover:text-white text-xs font-bold transition-all border border-neutral-800 cursor-pointer"
            >
              Centrar
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="flex-1 py-2 rounded-lg bg-neutral-850 hover:bg-neutral-800 text-neutral-300 hover:text-white text-xs font-bold transition-all border border-neutral-800 cursor-pointer"
            >
              Restablecer
            </button>
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-neutral-800 bg-neutral-950 flex items-center gap-3">
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl bg-brand-gold hover:bg-brand-gold/90 text-neutral-950 text-xs font-bold tracking-wide shadow-md transition-all cursor-pointer"
          >
            Aplicar imagen
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold transition-all border border-neutral-700 cursor-pointer"
          >
            Cancelar
          </button>
        </div>

      </div>
    </div>
  );
}
