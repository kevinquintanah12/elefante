import {
  Injectable,
  inject
} from '@angular/core';

import {
  SupabaseService
} from './supabase.service';

import {
  Reservacion,
  ConfirmacionReservacion
} from '../models/reservacion.model';

// RESPUESTA DE CANCELACIÓN

export interface CancelacionReservacion {

  exito: boolean;
  mensaje: string;

}

@Injectable({
  providedIn: 'root'
})
export class ReservacionesService {

  private supabase = inject(SupabaseService);

  // =====================================
  // CREAR RESERVACIÓN
  // =====================================

  async crearReservacion(
    reservacion: Reservacion
  ): Promise<ConfirmacionReservacion> {

    const { data, error } =
      await this.supabase.client.rpc(
        'crear_reservacion',
        {

          p_mesa_id: reservacion.mesa_id,

          p_nombre: reservacion.nombre,

          p_telefono: reservacion.telefono,

          p_correo: reservacion.correo,

          p_fecha: reservacion.fecha,

          p_hora: reservacion.hora,

          p_personas: reservacion.personas,

          p_motivo: reservacion.motivo,

          p_solicitudes_especiales:
            reservacion.solicitudes_especiales,

          p_acepta_politicas:
            reservacion.acepta_politicas

        }
      );

    if (error) {

      throw error;

    }

    if (!data || !data.exito || !data.folio) {

      throw new Error(
        'No fue posible confirmar la reservación.'
      );

    }

    return data as ConfirmacionReservacion;

  }

  // =====================================
  // CANCELAR RESERVACIÓN
  // =====================================

  async cancelarReservacion(
    codigo: string,
    telefono: string
  ): Promise<CancelacionReservacion> {

    // Limpiar código y teléfono

    const codigoLimpio = codigo
      .trim()
      .toLowerCase();

    const telefonoLimpio = telefono
      .replace(/[\s()-]/g, '');

    // Validar código de cancelación

    if (!/^[0-9a-f]{8}$/.test(codigoLimpio)) {

      throw new Error(
        'Introduce los últimos 8 caracteres de tu folio.'
      );

    }

    // Validar teléfono

    if (!/^\d{10}$/.test(telefonoLimpio)) {

      throw new Error(
        'Introduce el teléfono registrado de 10 dígitos.'
      );

    }

    // Ejecutar función de Supabase

    const { data, error } =
      await this.supabase.client.rpc(
        'cancelar_reservacion',
        {

          p_codigo: codigoLimpio,

          p_telefono: telefonoLimpio

        }
      );

    if (error) {

      throw error;

    }

    if (!data || !data.exito) {

      throw new Error(
        'No fue posible cancelar la reservación.'
      );

    }

    return data as CancelacionReservacion;

  }

  // =====================================
  // OBTENER CÓDIGO DE CANCELACIÓN
  // =====================================

  obtenerCodigoCancelacion(
    folio: string
  ): string {

    return folio
      .trim()
      .slice(-8)
      .toUpperCase();

  }

}