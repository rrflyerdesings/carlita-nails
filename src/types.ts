/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Service } from './config/config';

// 'nuevo_set' | 'relleno' | 'retiro' are the built-in categories; 'galeria' is reserved for the
// gallery-selection shortcut; any other string is a custom category id created in the Admin Panel.
export type FlowType = string;

export interface RellenoState {
  tipoId: string | null;       // ID of chosen refill type
  reparacionesId: string | null; // ID of chosen repair count
  cambioDisenoId: string | null; // ID of design change option
}

export interface AppState {
  flujoSeleccionado: FlowType | null;
  servicio: Service | null; // For nuevo_set and retiro
  retiroPrevio: boolean | null; // For nuevo_set: true = needs a removal first, null = not asked yet
  rellenoDetalles: RellenoState;
  fecha: string | null; // Format "YYYY-MM-DD"
  hora: string | null;  // Format "8:00 AM" etc.
  nombre: string;
  telefono: string;
  imagenes: string[]; // List of base64 or blob URLs for preview
  precioEstimado: number;
}

export interface StepProps {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  nextStep: () => void;
  prevStep: () => void;
}
