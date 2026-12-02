import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';

// =====================================
// INTERFAZ DE RESERVACIONES
// =====================================

export interface ReservaDashboard {

  id: number;
  nombre: string;
  fecha: string;
  hora: string;
  personas: number;
  estado: string;
  mesa_id: number;

  llegada_en?: string | null;
  salida_en?: string | null;

  mesas: {
    numero: number;
    salon_id: number;

    salones: {
      nombre: string;
    } | null;

  } | null;

}

// =====================================
// ESTADÍSTICAS POR SALÓN
// =====================================

export interface EstadisticaSalon {

  nombre: string;
  reservaciones: number;
  porcentaje: number;

}

// =====================================
// INFORMACIÓN DEL DASHBOARD
// =====================================

export interface DatosDashboard {

  totalReservaciones: number;
  totalInvitados: number;

  mesasReservadas: number;
  mesasActivas: number;

  confirmadas: number;
  pendientes: number;
  canceladas: number;

  enServicio: number;
  finalizadas: number;

  reservaciones: ReservaDashboard[];
  salones: EstadisticaSalon[];

  proximaReservacion: ReservaDashboard | null;

}

// =====================================
// INTERFACES DE BASE DE DATOS
// =====================================

interface ReservaBD {

  id: number;
  nombre: string;
  fecha: string;
  hora: string;
  personas: number;
  estado: string | null;
  mesa_id: number;

  llegada_en?: string | null;
  salida_en?: string | null;

}

interface MesaBD {

  id: number;
  numero: number;
  salon_id: number;
  activa: boolean;

}

interface SalonBD {

  id: number;
  nombre: string;
  activo: boolean;

}

// =====================================
// SERVICIO DEL DASHBOARD
// =====================================

@Injectable({
  providedIn: 'root'
})
export class DashboardService {

  private supabase = inject(SupabaseService);

  // COLUMNAS DE RESERVACIONES

  private readonly columnas = `
    id,
    nombre,
    fecha,
    hora,
    personas,
    estado,
    mesa_id,
    llegada_en,
    salida_en
  `;

  // =====================================
  // OBTENER FECHA Y HORA ACTUAL DE MÉXICO
  // =====================================

  private obtenerFechaHoraActual() {

    const partes = new Intl.DateTimeFormat(
      'en-CA',
      {
        timeZone: 'America/Mexico_City',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23'
      }
    ).formatToParts(new Date());

    const obtener = (tipo: string) =>
      partes.find(p => p.type === tipo)?.value;

    return {

      fecha: `${obtener('year')}-${obtener('month')}-${obtener('day')}`,

      hora: `${obtener('hour')}:${obtener('minute')}:${obtener('second')}`

    };

  }

  // =====================================
  // RELACIONAR RESERVACIÓN, MESA Y SALÓN
  // =====================================

  private relacionarReserva(
    reserva: ReservaBD,
    mesas: MesaBD[],
    salones: SalonBD[]
  ): ReservaDashboard {

    const mesa = mesas.find(
      m => m.id === reserva.mesa_id
    );

    const salon = salones.find(
      s => s.id === mesa?.salon_id
    );

    return {

      id: reserva.id,

      nombre: reserva.nombre,

      fecha: reserva.fecha,

      hora: reserva.hora,

      personas: reserva.personas,

      estado: reserva.estado || 'sin estado',

      mesa_id: reserva.mesa_id,

      llegada_en: reserva.llegada_en ?? null,

      salida_en: reserva.salida_en ?? null,

      mesas: mesa ? {

        numero: mesa.numero,

        salon_id: mesa.salon_id,

        salones: salon ? {

          nombre: salon.nombre

        } : null

      } : null

    };

  }

  // =====================================
  // OBTENER INFORMACIÓN DEL DASHBOARD
  // =====================================

  async obtenerDashboard(
    fecha: string
  ): Promise<DatosDashboard> {

    const ahora = this.obtenerFechaHoraActual();

    const [
      resultadoReservaciones,
      resultadoMesas,
      resultadoSalones,
      resultadoProxima
    ] = await Promise.all([

      // RESERVACIONES DE LA FECHA SELECCIONADA

      this.supabase.client
        .from('reservaciones')
        .select(this.columnas)
        .eq('fecha', fecha)
        .order('hora', {
          ascending: true
        }),

      // MESAS DEL RESTAURANTE

      this.supabase.client
        .from('mesas')
        .select(`
          id,
          numero,
          salon_id,
          activa
        `),

      // SALONES DEL RESTAURANTE

      this.supabase.client
        .from('salones')
        .select(`
          id,
          nombre,
          activo
        `)
        .order('id'),

      // PRÓXIMA RESERVACIÓN
      // No incluye clientes que ya llegaron

      this.supabase.client
        .from('reservaciones')
        .select(this.columnas)
        .in('estado', [
          'confirmada',
          'pendiente'
        ])
        .or(
          `fecha.gt.${ahora.fecha},and(fecha.eq.${ahora.fecha},hora.gte.${ahora.hora})`
        )
        .order('fecha', {
          ascending: true
        })
        .order('hora', {
          ascending: true
        })
        .order('id', {
          ascending: true
        })
        .limit(1)
        .maybeSingle()

    ]);

    // =====================================
    // MANEJO DE ERRORES
    // =====================================

    if (resultadoReservaciones.error) {

      throw resultadoReservaciones.error;

    }

    if (resultadoMesas.error) {

      throw resultadoMesas.error;

    }

    if (resultadoSalones.error) {

      throw resultadoSalones.error;

    }

    if (resultadoProxima.error) {

      throw resultadoProxima.error;

    }

    // =====================================
    // INFORMACIÓN DE MESAS Y SALONES
    // =====================================

    const mesas: MesaBD[] =
      resultadoMesas.data || [];

    const salonesBD: SalonBD[] =
      resultadoSalones.data || [];

    // =====================================
    // RELACIONAR RESERVACIONES
    // =====================================

    const reservaciones: ReservaDashboard[] =

      (resultadoReservaciones.data || [])
        .map(reserva =>
          this.relacionarReserva(
            reserva,
            mesas,
            salonesBD
          )
        );

    // =====================================
    // RESERVACIONES ACTIVAS
    // =====================================

    const activas = reservaciones.filter(

      reserva =>

        reserva.estado === 'confirmada' ||

        reserva.estado === 'pendiente' ||

        reserva.estado === 'en_servicio'

    );

    // =====================================
    // PRÓXIMA RESERVACIÓN
    // =====================================

    const proximaReservacion =

      resultadoProxima.data

        ? this.relacionarReserva(
            resultadoProxima.data,
            mesas,
            salonesBD
          )

        : null;

    // =====================================
    // TOTAL DE INVITADOS
    // =====================================

    const totalInvitados = activas.reduce(

      (total, reserva) =>
        total + reserva.personas,

      0

    );

    // =====================================
    // MESAS RESERVADAS SIN DUPLICADOS
    // =====================================

    const mesasReservadas = new Set(

      activas.map(
        reserva => reserva.mesa_id
      )

    ).size;

    // =====================================
    // DISTRIBUCIÓN POR SALÓN
    // =====================================

    const salones: EstadisticaSalon[] =

      salonesBD

        .filter(salon =>

          salon.activo ||

          activas.some(
            reserva =>
              reserva.mesas?.salon_id === salon.id
          )

        )

        .map(salon => {

          const cantidad = activas.filter(

            reserva =>
              reserva.mesas?.salon_id === salon.id

          ).length;

          return {

            nombre: salon.nombre,

            reservaciones: cantidad,

            porcentaje: activas.length > 0

              ? Math.round(
                  cantidad / activas.length * 100
                )

              : 0

          };

        });

    // =====================================
    // RETORNAR INFORMACIÓN DEL DASHBOARD
    // =====================================

    return {

      totalReservaciones: activas.length,

      totalInvitados,

      mesasReservadas,

      mesasActivas: mesas.filter(

        mesa => mesa.activa

      ).length,

      // CONFIRMADAS

      confirmadas: reservaciones.filter(

        reserva =>
          reserva.estado === 'confirmada'

      ).length,

      // PENDIENTES

      pendientes: reservaciones.filter(

        reserva =>
          reserva.estado === 'pendiente'

      ).length,

      // CANCELADAS

      canceladas: reservaciones.filter(

        reserva =>
          reserva.estado === 'cancelada'

      ).length,

      // CLIENTES QUE YA LLEGARON

      enServicio: reservaciones.filter(

        reserva =>
          reserva.estado === 'en_servicio'

      ).length,

      // CLIENTES QUE YA SE RETIRARON

      finalizadas: reservaciones.filter(

        reserva =>
          reserva.estado === 'finalizada'

      ).length,

      reservaciones,

      salones,

      proximaReservacion

    };

  }

  // =====================================
  // CONSULTAR MESAS ACTUALMENTE OCUPADAS
  // =====================================

  async obtenerMesasOcupadas():
    Promise<ReservaDashboard[]> {

    const [
      resultadoReservaciones,
      resultadoMesas,
      resultadoSalones
    ] = await Promise.all([

      // CLIENTES ACTUALMENTE EN SERVICIO

      this.supabase.client
        .from('reservaciones')
        .select(this.columnas)
        .eq('estado', 'en_servicio')
        .order('llegada_en', {
          ascending: true
        }),

      // MESAS

      this.supabase.client
        .from('mesas')
        .select(`
          id,
          numero,
          salon_id,
          activa
        `),

      // SALONES

      this.supabase.client
        .from('salones')
        .select(`
          id,
          nombre,
          activo
        `)

    ]);

    if (resultadoReservaciones.error) {

      throw resultadoReservaciones.error;

    }

    if (resultadoMesas.error) {

      throw resultadoMesas.error;

    }

    if (resultadoSalones.error) {

      throw resultadoSalones.error;

    }

    const mesas: MesaBD[] =
      resultadoMesas.data || [];

    const salones: SalonBD[] =
      resultadoSalones.data || [];

    return (resultadoReservaciones.data || [])

      .map(reserva =>

        this.relacionarReserva(
          reserva,
          mesas,
          salones
        )

      );

  }

  // =====================================
  // ACTUALIZAR ESTADO DE UNA RESERVACIÓN
  // =====================================

  private async actualizarEstado(

    reservacionId: number,

    estado: 'en_servicio' | 'finalizada'

  ): Promise<void> {

    if (
      !Number.isInteger(reservacionId) ||
      reservacionId <= 0
    ) {

      throw new Error(
        'La reservación no es válida.'
      );

    }

    const { data, error } =

      await this.supabase.client.rpc(

        'actualizar_estado_reservacion',

        {

          p_reservacion_id: reservacionId,

          p_estado: estado

        }

      );

    if (error) {

      throw error;

    }

    if (!data?.exito) {

      throw new Error(
        'No fue posible actualizar la reservación.'
      );

    }

  }

  // =====================================
  // REGISTRAR LLEGADA DEL CLIENTE
  // =====================================

  async registrarLlegada(
    reservacionId: number
  ): Promise<void> {

    await this.actualizarEstado(

      reservacionId,

      'en_servicio'

    );

  }

  // =====================================
  // FINALIZAR VISITA Y LIBERAR MESA
  // =====================================

  async liberarMesa(
    reservacionId: number
  ): Promise<void> {

    await this.actualizarEstado(

      reservacionId,

      'finalizada'

    );

  }

}