import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  ChangeDetectorRef,
  HostListener
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  AdminSidebarComponent
} from '../../../components/admin-sidebar/admin-sidebar.component';

import {
  DashboardService,
  DatosDashboard,
  ReservaDashboard
} from '../../../services/dashboard.service';

import {
  AuthService
} from '../../../services/auth.service';

import {
  Administrador
} from '../../../models/administrador.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AdminSidebarComponent
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, OnDestroy {

  // =====================================
  // SERVICIOS
  // =====================================

  private dashboardService = inject(DashboardService);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  // =====================================
  // INFORMACIÓN DEL DASHBOARD
  // =====================================

  perfil: Administrador | null = null;

  datos: DatosDashboard | null = null;

  fecha = '';

  cargando = true;

  error = '';

  mensajeExito = '';

  // =====================================
  // CONTROL DE OCUPACIÓN
  // =====================================

  mesasOcupadas: ReservaDashboard[] = [];

  // =====================================
  // GESTIÓN DE RESERVACIONES
  // =====================================

  reservaSeleccionada: ReservaDashboard | null = null;

  modalReservacion = false;

  actualizandoEstado = false;

  errorModal = '';

  // =====================================
  // CONTROL INTERNO
  // =====================================

  private consultaId = 0;

  private destruido = false;

  private temporizador:
    ReturnType<typeof setInterval> | null = null;

  // =====================================
  // INICIALIZAR DASHBOARD
  // =====================================

  async ngOnInit(): Promise<void> {

    this.fecha = this.obtenerFechaActual();

    try {

      this.perfil =
        await this.authService.obtenerPerfil();

      if (this.destruido) return;

      if (!this.perfil) {

        throw new Error('Perfil no disponible');

      }

      await this.cargarDashboard();

      if (!this.destruido) {

        this.iniciarActualizacionAutomatica();

      }

    } catch (error) {

      console.error(
        'Error al cargar perfil:',
        error
      );

      this.error =
        'No fue posible cargar tu perfil.';

      this.cargando = false;

    }

    if (!this.destruido) {

      this.cdr.detectChanges();

    }

  }

  // =====================================
  // PERMISOS DEL ADMINISTRADOR
  // =====================================

  get esAdministrador(): boolean {

    return (

      this.perfil?.rol === 'administrador' &&

      this.perfil?.activo === true

    );

  }

  // =====================================
  // OBTENER FECHA ACTUAL DE MÉXICO
  // =====================================

  obtenerFechaActual(): string {

    const partes = new Intl.DateTimeFormat(

      'en-CA',

      {
        timeZone: 'America/Mexico_City',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }

    ).formatToParts(new Date());

    const obtener = (tipo: string) =>

      partes.find(p => p.type === tipo)?.value;

    return `${obtener('year')}-${obtener('month')}-${obtener('day')}`;

  }

  // =====================================
  // CONSULTAR INFORMACIÓN DEL DASHBOARD
  // =====================================

  async cargarDashboard(
    mostrarCarga = true
  ): Promise<void> {

    if (!this.fecha || this.destruido) return;

    const id = ++this.consultaId;

    if (mostrarCarga) {

      this.cargando = true;

      this.datos = null;

    }

    this.error = '';

    try {

      const [
        datos,
        mesasOcupadas
      ] = await Promise.all([

        this.dashboardService
          .obtenerDashboard(this.fecha),

        this.dashboardService
          .obtenerMesasOcupadas()

      ]);

      if (

        id !== this.consultaId ||

        this.destruido

      ) return;

      this.datos = datos;

      this.mesasOcupadas = mesasOcupadas;

    } catch (error) {

      if (

        id !== this.consultaId ||

        this.destruido

      ) return;

      console.error(

        'Error al cargar dashboard:',

        error

      );

      this.error =

        'No fue posible consultar las reservaciones del restaurante.';

    } finally {

      if (

        id === this.consultaId &&

        !this.destruido

      ) {

        this.cargando = false;

        this.cdr.detectChanges();

      }

    }

  }

  // =====================================
  // SELECCIONAR FECHA ACTUAL
  // =====================================

  async seleccionarHoy(): Promise<void> {

    this.fecha = this.obtenerFechaActual();

    await this.cargarDashboard();

  }

  // =====================================
  // TOTAL DE MESAS OCUPADAS
  // =====================================

  get totalMesasOcupadas(): number {

    return new Set(

      this.mesasOcupadas.map(

        reserva => reserva.mesa_id

      )

    ).size;

  }

  // =====================================
  // TOTAL DE MESAS SIN OCUPAR
  // =====================================

  get totalMesasLibres(): number {

    return Math.max(

      0,

      (this.datos?.mesasActivas || 0)

      - this.totalMesasOcupadas

    );

  }

  // =====================================
  // CLIENTES ACTUALMENTE EN SERVICIO
  // =====================================

  get totalEnServicio(): number {

    return this.mesasOcupadas.length;

  }

  // =====================================
  // RESERVACIONES FINALIZADAS
  // =====================================

  get totalFinalizadas(): number {

    return this.datos?.finalizadas || 0;

  }

  // =====================================
  // RESERVACIONES CONFIRMADAS
  // =====================================

  get totalConfirmadas(): number {

    return this.datos?.confirmadas || 0;

  }

  // =====================================
  // RESERVACIONES PENDIENTES
  // =====================================

  get totalPendientes(): number {

    return this.datos?.pendientes || 0;

  }

  // =====================================
  // RESERVACIONES CANCELADAS
  // =====================================

  get totalCanceladas(): number {

    return this.datos?.canceladas || 0;

  }

  // =====================================
  // ABRIR MODAL DE RESERVACIÓN
  // =====================================

  abrirReservacion(
    reserva: ReservaDashboard
  ): void {

    if (this.actualizandoEstado) return;

    this.reservaSeleccionada = reserva;

    this.errorModal = '';

    this.mensajeExito = '';

    this.modalReservacion = true;

  }

  // =====================================
  // CERRAR MODAL
  // =====================================

  cerrarReservacion(): void {

    if (this.actualizandoEstado) return;

    this.modalReservacion = false;

    this.reservaSeleccionada = null;

    this.errorModal = '';

  }

  // CERRAR MODAL CON TECLA ESCAPE

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {

    if (this.modalReservacion) {

      this.cerrarReservacion();

    }

  }

  // =====================================
  // VALIDAR REGISTRO DE LLEGADA
  // =====================================

  get puedeRegistrarLlegada(): boolean {

    if (!this.reservaSeleccionada) {

      return false;

    }

    return (

      this.esAdministrador &&

      this.reservaSeleccionada.fecha ===
        this.obtenerFechaActual() &&

      [

        'confirmada',

        'pendiente'

      ].includes(

        this.reservaSeleccionada.estado

      )

    );

  }

  // =====================================
  // VALIDAR LIBERACIÓN DE MESA
  // =====================================

  get puedeLiberarMesa(): boolean {

    return (

      this.esAdministrador &&

      this.reservaSeleccionada?.estado ===
        'en_servicio'

    );

  }

  // =====================================
  // REGISTRAR LLEGADA DEL CLIENTE
  // =====================================

  async registrarLlegada(): Promise<void> {

    if (

      !this.reservaSeleccionada ||

      !this.puedeRegistrarLlegada ||

      this.actualizandoEstado

    ) return;

    const reserva = this.reservaSeleccionada;

    const mesaOcupada = this.mesasOcupadas.some(

      cliente =>

        cliente.mesa_id === reserva.mesa_id &&

        cliente.id !== reserva.id

    );

    if (mesaOcupada) {

      this.errorModal =

        'Esta mesa todavía está ocupada por otro cliente. Debes registrar su salida primero.';

      return;

    }

    this.actualizandoEstado = true;

    this.errorModal = '';

    this.mensajeExito = '';

    try {

      await this.dashboardService

        .registrarLlegada(reserva.id);

      if (this.destruido) return;

      this.mensajeExito =

        `La llegada de ${reserva.nombre} fue registrada correctamente. La mesa ahora está ocupada.`;

      this.modalReservacion = false;

      this.reservaSeleccionada = null;

      await this.cargarDashboard(false);

    } catch (error: unknown) {

      console.error(

        'Error al registrar llegada:',

        error

      );

      this.errorModal = this.obtenerMensajeError(

        error,

        'No fue posible registrar la llegada del cliente.'

      );

    } finally {

      this.actualizandoEstado = false;

      if (!this.destruido) {

        this.cdr.detectChanges();

      }

    }

  }

  // =====================================
  // FINALIZAR VISITA Y LIBERAR MESA
  // =====================================

  async liberarMesa(): Promise<void> {

    if (

      !this.reservaSeleccionada ||

      !this.puedeLiberarMesa ||

      this.actualizandoEstado

    ) return;

    const reserva = this.reservaSeleccionada;

    const numeroMesa =

      reserva.mesas?.numero != null

        ? `la mesa ${reserva.mesas.numero}`

        : 'la mesa asignada';

    const confirmar = window.confirm(

      `¿Confirmas que ${reserva.nombre} ya se retiró del restaurante y deseas liberar ${numeroMesa}?`

    );

    if (!confirmar) return;

    this.actualizandoEstado = true;

    this.errorModal = '';

    this.mensajeExito = '';

    try {

      await this.dashboardService

        .liberarMesa(reserva.id);

      if (this.destruido) return;

      this.mensajeExito =

        `La visita de ${reserva.nombre} ha finalizado. Se registró la salida y se liberó ${numeroMesa}.`;

      this.modalReservacion = false;

      this.reservaSeleccionada = null;

      await this.cargarDashboard(false);

    } catch (error: unknown) {

      console.error(

        'Error al liberar mesa:',

        error

      );

      this.errorModal = this.obtenerMensajeError(

        error,

        'No fue posible liberar la mesa.'

      );

    } finally {

      this.actualizandoEstado = false;

      if (!this.destruido) {

        this.cdr.detectChanges();

      }

    }

  }

  // =====================================
  // MANEJO DE MENSAJES DE ERROR
  // =====================================

  private obtenerMensajeError(

    error: unknown,

    mensajePredeterminado: string

  ): string {

    if (

      typeof error === 'object' &&

      error !== null &&

      'message' in error &&

      typeof error.message === 'string'

    ) {

      return error.message;

    }

    return mensajePredeterminado;

  }

  // =====================================
  // OBTENER NOMBRE DEL ESTADO
  // =====================================

  obtenerEstado(estado: string): string {

    switch (estado) {

      case 'confirmada':

        return 'Confirmada';

      case 'pendiente':

        return 'Pendiente';

      case 'en_servicio':

        return 'En servicio';

      case 'finalizada':

        return 'Finalizada';

      case 'cancelada':

        return 'Cancelada';

      default:

        return estado || 'Sin estado';

    }

  }

  // =====================================
  // OBTENER ICONO DEL ESTADO
  // =====================================

  obtenerIconoEstado(estado: string): string {

    switch (estado) {

      case 'confirmada':

        return 'bi-check-circle';

      case 'pendiente':

        return 'bi-clock';

      case 'en_servicio':

        return 'bi-person-check-fill';

      case 'finalizada':

        return 'bi-check-all';

      case 'cancelada':

        return 'bi-x-circle';

      default:

        return 'bi-info-circle';

    }

  }

  // =====================================
  // FORMATEAR REGISTRO DE LLEGADA Y SALIDA
  // =====================================

  formatearRegistro(

    fecha: string | null | undefined

  ): string {

    if (!fecha) {

      return 'Sin registrar';

    }

    const registro = new Date(fecha);

    if (!Number.isFinite(registro.getTime())) {

      return 'Horario no disponible';

    }

    return new Intl.DateTimeFormat(

      'es-MX',

      {

        timeZone: 'America/Mexico_City',

        day: 'numeric',

        month: 'short',

        hour: '2-digit',

        minute: '2-digit',

        hourCycle: 'h23'

      }

    ).format(registro);

  }

  // =====================================
  // TIEMPO QUE LLEVA OCUPADA UNA MESA
  // =====================================

  tiempoOcupacion(

    llegada: string | null | undefined

  ): string {

    if (!llegada) {

      return 'Sin registrar';

    }

    const fechaLlegada = new Date(llegada);

    if (!Number.isFinite(fechaLlegada.getTime())) {

      return 'Horario no disponible';

    }

    const diferencia =

      Date.now() - fechaLlegada.getTime();

    const minutos = Math.max(

      0,

      Math.floor(diferencia / 60000)

    );

    const dias = Math.floor(

      minutos / 1440

    );

    const horas = Math.floor(

      (minutos % 1440) / 60

    );

    const minutosRestantes = minutos % 60;

    if (dias > 0) {

      return `${dias} d ${horas} h ${minutosRestantes} min`;

    }

    if (horas > 0) {

      return `${horas} h ${minutosRestantes} min`;

    }

    return `${minutos} min`;

  }

  // =====================================
  // FORMATEAR FECHA DEL DASHBOARD
  // =====================================

  get fechaFormateada(): string {

    if (!this.fecha) return '';

    return new Intl.DateTimeFormat(

      'es-MX',

      {

        weekday: 'long',

        day: 'numeric',

        month: 'long',

        year: 'numeric',

        timeZone: 'UTC'

      }

    ).format(

      new Date(`${this.fecha}T12:00:00Z`)

    );

  }

  // =====================================
  // FORMATEAR FECHA DE UNA RESERVACIÓN
  // =====================================

  formatearFecha(fecha: string): string {

    if (!fecha) {

      return 'Sin fecha';

    }

    return new Intl.DateTimeFormat(

      'es-MX',

      {

        weekday: 'long',

        day: 'numeric',

        month: 'long',

        timeZone: 'UTC'

      }

    ).format(

      new Date(`${fecha}T12:00:00Z`)

    );

  }

  // =====================================
  // SALUDO SEGÚN LA HORA
  // =====================================

  get saludo(): string {

    const hora = Number(

      new Intl.DateTimeFormat(

        'en-GB',

        {

          timeZone: 'America/Mexico_City',

          hour: '2-digit',

          hourCycle: 'h23'

        }

      ).format(new Date())

    );

    if (hora < 12) {

      return 'Buenos días';

    }

    if (hora < 19) {

      return 'Buenas tardes';

    }

    return 'Buenas noches';

  }

  // =====================================
  // RESERVACIONES DEL DÍA
  // =====================================

  get reservacionesRecientes(): ReservaDashboard[] {

    return this.datos?.reservaciones || [];

  }

  // =====================================
  // FORMATEAR HORARIO
  // =====================================

  formatearHora(hora: string): string {

    if (!hora) {

      return '—';

    }

    return hora.substring(0, 5);

  }

  // =====================================
  // TIEMPO PARA LA PRÓXIMA RESERVACIÓN
  // =====================================

  get tiempoProximaReservacion(): string {

    const reserva =

      this.datos?.proximaReservacion;

    if (!reserva) {

      return '';

    }

    const hora = reserva.hora.substring(0, 8);

    const horaCompleta =

      hora.length === 5

        ? `${hora}:00`

        : hora;

    const fechaReserva = new Date(

      `${reserva.fecha}T${horaCompleta}-06:00`

    );

    const diferencia =

      fechaReserva.getTime() - Date.now();

    if (!Number.isFinite(diferencia)) {

      return 'Horario no disponible';

    }

    if (diferencia <= 0) {

      return 'Horario de llegada';

    }

    const minutos = Math.ceil(

      diferencia / 60000

    );

    const dias = Math.floor(

      minutos / 1440

    );

    const horas = Math.floor(

      (minutos % 1440) / 60

    );

    const minutosRestantes = minutos % 60;

    if (dias > 0) {

      return `En ${dias} ${dias === 1 ? 'día' : 'días'} y ${horas} h`;

    }

    if (horas > 0) {

      return `En ${horas} h y ${minutosRestantes} min`;

    }

    if (minutos === 1) {

      return 'En 1 minuto';

    }

    return `En ${minutos} minutos`;

  }

  // =====================================
  // ACTUALIZACIÓN AUTOMÁTICA CADA MINUTO
  // =====================================

  private iniciarActualizacionAutomatica(): void {

    if (typeof window === 'undefined') return;

    if (this.temporizador !== null) {

      clearInterval(this.temporizador);

    }

    this.temporizador = setInterval(() => {

      if (

        !this.cargando &&

        !this.destruido &&

        !this.actualizandoEstado &&

        !this.modalReservacion

      ) {

        void this.cargarDashboard(false);

      } else if (

        !this.destruido &&

        this.modalReservacion &&

        !this.actualizandoEstado

      ) {

        // Actualizar el tiempo de ocupación
        // mientras el modal está abierto.

        this.cdr.detectChanges();

      }

    }, 60000);

  }

  // =====================================
  // LIMPIAR COMPONENTE AL SALIR
  // =====================================

  ngOnDestroy(): void {

    this.destruido = true;

    this.consultaId++;

    this.modalReservacion = false;

    this.reservaSeleccionada = null;

    if (this.temporizador !== null) {

      clearInterval(this.temporizador);

      this.temporizador = null;

    }

  }

}