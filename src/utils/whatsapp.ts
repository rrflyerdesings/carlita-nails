/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CONFIG } from '../config/config';
import { AppState } from '../types';

/**
 * Calculates the total estimated price based on the current application state.
 */
export function calculatePrice(state: AppState): number {
  if (state.flujoSeleccionado === 'nuevo_set' || state.flujoSeleccionado === 'retiro') {
    return state.servicio ? state.servicio.precio : 0;
  }

  if (state.flujoSeleccionado === 'relleno') {
    let price = 0;
    const detalles = state.rellenoDetalles;

    // 1. Refill type
    const tipo = CONFIG.rellenoOpciones.tipos.find(t => t.id === detalles.tipoId);
    if (tipo) price += tipo.precio;

    // 2. Repairs
    const rep = CONFIG.rellenoOpciones.reparacion.find(r => r.id === detalles.reparacionesId);
    if (rep) price += rep.precio;

    // 3. Design change
    const cambio = CONFIG.rellenoOpciones.cambioDiseno.find(c => c.id === detalles.cambioDisenoId);
    if (cambio) price += cambio.precio;

    return price;
  }

  return 0;
}

/**
 * Returns a user-friendly description of the selected service details.
 */
export function getServiceDescription(state: AppState): string {
  if (state.flujoSeleccionado === 'nuevo_set') {
    return state.servicio ? `Nuevo Set: ${state.servicio.nombre}` : 'Nuevo Set';
  }

  if (state.flujoSeleccionado === 'retiro') {
    return state.servicio ? `Retiro: ${state.servicio.nombre}` : 'Retiro de Uñas';
  }

  if (state.flujoSeleccionado === 'relleno') {
    const tipo = CONFIG.rellenoOpciones.tipos.find(t => t.id === state.rellenoDetalles.tipoId);
    const rep = CONFIG.rellenoOpciones.reparacion.find(r => r.id === state.rellenoDetalles.reparacionesId);
    const cambio = CONFIG.rellenoOpciones.cambioDiseno.find(c => c.id === state.rellenoDetalles.cambioDisenoId);

    const parts: string[] = [];
    if (tipo) parts.push(tipo.nombre);
    if (rep && rep.precio > 0) parts.push(`reparación de ${rep.nombre.toLowerCase()}`);
    if (cambio && cambio.precio > 0) parts.push('con cambio de diseño');

    return `Relleno (${parts.join(', ') || 'Sin detalles'})`;
  }

  return 'No seleccionado';
}

/**
 * Formats a date string (YYYY-MM-DD) into a elegant Spanish readable format (e.g., "Viernes, 10 de Julio")
 */
export function formatSpanishDate(dateString: string | null): string {
  if (!dateString) return 'No seleccionado';
  try {
    const [year, month, day] = dateString.split('-').map(Number);
    // Create date in local timezone to avoid UTC shifts
    const date = new Date(year, month - 1, day);
    const options: Intl.DateTimeFormatOptions = {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    };
    const formatted = date.toLocaleDateString('es-ES', options);
    // Capitalize first letter
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  } catch (e) {
    return dateString;
  }
}

const EMOJI = {
  nail: String.fromCodePoint(0x1F485),
  person: String.fromCodePoint(0x1F464),
  phone: String.fromCodePoint(0x1F4F1),
  sparkle: String.fromCodePoint(0x2728),
  repair: String.fromCodePoint(0x1F527),
  money: String.fromCodePoint(0x1F4B0),
  calendar: String.fromCodePoint(0x1F4C5),
  clock: String.fromCodePoint(0x1F552),
  camera: String.fromCodePoint(0x1F4F7),
  warning: String.fromCodePoint(0x26A0) + String.fromCodePoint(0xFE0F),
  smile: String.fromCodePoint(0x1F60A)
};

/**
 * Generates the wa.me link with encoded text message.
 */
export function generateWhatsAppLink(state: AppState): string {
  const nombre = state.nombre.trim();
  const telefono = state.telefono.trim();
  const precio = calculatePrice(state);
  const fecha = formatSpanishDate(state.fecha);
  const hora = state.hora || 'No seleccionado';

  let solicitud = '';
  if (state.flujoSeleccionado === 'nuevo_set') solicitud = 'Nuevo Set';
  else if (state.flujoSeleccionado === 'relleno') solicitud = 'Relleno';
  else if (state.flujoSeleccionado === 'retiro') solicitud = 'Retiro';

  let servicio = '';
  let extras = '';
  let reparaciones = '';

  if (state.flujoSeleccionado === 'nuevo_set' || state.flujoSeleccionado === 'retiro') {
    servicio = state.servicio ? state.servicio.nombre : 'No seleccionado';
  } else if (state.flujoSeleccionado === 'relleno') {
    const tipo = CONFIG.rellenoOpciones.tipos.find(t => t.id === state.rellenoDetalles.tipoId);
    servicio = tipo ? tipo.nombre : 'No seleccionado';

    const rep = CONFIG.rellenoOpciones.reparacion.find(r => r.id === state.rellenoDetalles.reparacionesId);
    if (rep && rep.id !== 'rep_ninguna') {
      reparaciones = rep.nombre;
    }

    const cambio = CONFIG.rellenoOpciones.cambioDiseno.find(c => c.id === state.rellenoDetalles.cambioDisenoId);
    if (cambio && cambio.id === 'cambio_si') {
      extras = cambio.nombre;
    }
  }

  const lines = [
    `${EMOJI.nail} ¡Hola Carlita!`,
    ``,
    `Quiero solicitar una cita en Carlita Nails.`,
    ``,
    `━━━━━━━━━━━━━━━━━━`,
    ``,
    `${EMOJI.person} Nombre:`,
    nombre,
    ``
  ];

  if (telefono && telefono.trim() !== "") {
    lines.push(`${EMOJI.phone} Teléfono:`);
    lines.push(telefono);
    lines.push("");
  }

  lines.push(`${EMOJI.nail} Solicitud:`);
  lines.push(solicitud);
  lines.push("");

  lines.push(`${EMOJI.nail} Servicio:`);
  lines.push(servicio);
  lines.push("");

  if (extras && extras.trim() !== "") {
    lines.push(`${EMOJI.sparkle} Extras:`);
    lines.push(extras);
    lines.push("");
  }

  if (reparaciones && reparaciones.trim() !== "") {
    lines.push(`${EMOJI.repair} Reparaciones:`);
    lines.push(reparaciones);
    lines.push("");
  }

  lines.push(`${EMOJI.money} Precio estimado:`);
  lines.push(`Bs.${precio}`);
  lines.push("");

  lines.push(`${EMOJI.calendar} Fecha solicitada:`);
  lines.push(fecha);
  lines.push("");

  lines.push(`${EMOJI.clock} Hora solicitada:`);
  lines.push(hora);
  lines.push("");

  lines.push(`━━━━━━━━━━━━━━━━━━`);
  lines.push("");

  lines.push(`${EMOJI.camera} Tengo imágenes de referencia y las enviaré a continuación.`);
  lines.push("");

  lines.push(`${EMOJI.warning} Entiendo que este precio es únicamente un estimado y que Carlita confirmará el precio final según la complejidad del diseño y la disponibilidad de la fecha y horario solicitados.`);
  lines.push("");

  lines.push(`¡Muchas gracias! ${EMOJI.smile}`);

  const message = lines.join("\n");

  console.log("MENSAJE ORIGINAL:", message);

  const encoded = encodeURIComponent(message);
  return `https://api.whatsapp.com/send?phone=${CONFIG.whatsapp}&text=${encoded}`;
}
