import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SalonesService } from '../../services/salones.service';
import { MesasService } from '../../services/mesas.service';
import { ReservacionesService } from '../../services/reservaciones.service';

import { Salon } from '../../models/salon.model';
import { Mesa } from '../../models/mesa.model';

import {
  Reservacion,
  ConfirmacionReservacion
} from '../../models/reservacion.model';

import {
  SalonTridimensionalComponent
} from '../../components/salon-tridimensional/salon-tridimensional.component';

@Component({
  selector: 'app-reservaciones',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    SalonTridimensionalComponent
  ],
  templateUrl: './reservaciones.component.html',
  styleUrls: ['./reservaciones.component.css']
})
export class ReservacionesComponent implements OnInit {

  // SERVICIOS

  private salonesService = inject(SalonesService);
  private mesasService = inject(MesasService);
  private reservacionesService = inject(ReservacionesService);
  private cdr = inject(ChangeDetectorRef);

  // SALONES Y MESAS

  salones: Salon[] = [];
  mesas: Mesa[] = [];

  salonSeleccionado: Salon | null = null;
  mesaSeleccionada: Mesa | null = null;

  // FOTOGRAFÍAS

  vistaPrevia: Salon | null = null;
  fotoActual = 0;

  imagenesFallidas = new Set<string>();

  // DATOS DE LA VISITA

  fecha = '';
  hora = '';
  personas = 2;
  fechaMinima = '';

  // DATOS DEL CLIENTE

  nombre = '';
  telefono = '';
  correo = '';
  motivo = '';
  solicitudesEspeciales = '';
  aceptaPoliticas = false;

  // ESTADOS

  paso = 1;
  cargando = false;
  guardando = false;
  error = '';

  private consultaId = 0;

  confirmacion: ConfirmacionReservacion | null = null;

  // HORARIOS

  horarios = [
    '13:00',
    '13:30',
    '14:00',
    '14:30',
    '15:00',
    '15:30',
    '16:00',
    '16:30',
    '17:00',
    '17:30',
    '18:00',
    '18:30',
    '19:00',
    '19:30',
    '20:00',
    '20:30',
    '21:00',
    '21:30'
  ];

  // MOTIVOS DE LA VISITA

  motivos = [
    'Comida casual',
    'Cumpleaños',
    'Aniversario',
    'Cena romántica',
    'Reunión familiar',
    'Reunión de negocios',
    'Otro'
  ];

  // INICIALIZACIÓN

  async ngOnInit(): Promise<void> {

    this.actualizarFechaMinima();

    this.fecha = this.fechaMinima;

    await this.cargarSalones();

  }

  actualizarFechaMinima(): void {

    const partes = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Mexico_City',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());

    const anio = partes.find(p => p.type === 'year')?.value;
    const mes = partes.find(p => p.type === 'month')?.value;
    const dia = partes.find(p => p.type === 'day')?.value;

    this.fechaMinima = `${anio}-${mes}-${dia}`;

  }

  // CARGAR SALONES

  async cargarSalones(): Promise<void> {

    this.cargando = true;
    this.error = '';

    try {

      this.salones =
        await this.salonesService.obtenerSalones();

      if (this.salones.length === 0) {

        this.error = 'No se encontraron salones activos.';

      }

      console.log('Salones recibidos:', this.salones);

    } catch (error) {

      this.error = 'No se pudieron cargar los salones.';

      console.error(error);

    } finally {

      this.cargando = false;
      this.cdr.detectChanges();

    }

  }

  // CONTINUAR AL PASO 2

  async continuar(): Promise<void> {

    if (this.cargando) return;

    this.error = '';

    this.actualizarFechaMinima();

    if (
      !this.fecha ||
      !this.hora ||
      !this.horarios.includes(this.hora) ||
      !Number.isInteger(this.personas) ||
      this.personas < 1 ||
      this.personas > 8 ||
      this.fecha < this.fechaMinima
    ) {

      this.error =
        'Selecciona una fecha, horario y número de personas válidos.';

      return;

    }

    const horaActual = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'America/Mexico_City',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    }).format(new Date());

    if (
      this.fecha === this.fechaMinima &&
      this.hora <= horaActual
    ) {

      this.error = 'Selecciona un horario futuro.';

      return;

    }

    if (this.salones.length === 0) {

      await this.cargarSalones();

      if (this.salones.length === 0) return;

    }

    this.paso = 2;

    this.subirPantalla();

    this.cdr.detectChanges();

  }

  // OBTENER FOTOGRAFÍAS

  obtenerFotos(salon: Salon | null): string[] {

    if (!salon) return [];

    return [
      salon.imagen,
      salon.imagen_secundaria
    ].filter(
      (foto): foto is string =>
        typeof foto === 'string' &&
        foto.trim().length > 0
    );

  }

  get fotosVistaPrevia(): string[] {

    return this.obtenerFotos(this.vistaPrevia);

  }

  // ABRIR FOTOGRAFÍA

  abrirVistaPrevia(
    salon: Salon,
    indice = 0
  ): void {

    if (this.cargando || this.guardando) return;

    this.vistaPrevia = salon;

    const total = this.obtenerFotos(salon).length;

    this.fotoActual =
      indice >= 0 && indice < total
        ? indice
        : 0;

  }

  cerrarVistaPrevia(): void {

    this.vistaPrevia = null;
    this.fotoActual = 0;

  }

  siguienteFoto(): void {

    const total = this.fotosVistaPrevia.length;

    if (total > 0) {

      this.fotoActual =
        (this.fotoActual + 1) % total;

    }

  }

  anteriorFoto(): void {

    const total = this.fotosVistaPrevia.length;

    if (total > 0) {

      this.fotoActual =
        (this.fotoActual - 1 + total) % total;

    }

  }

  seleccionarFoto(indice: number): void {

    if (
      indice >= 0 &&
      indice < this.fotosVistaPrevia.length
    ) {

      this.fotoActual = indice;

    }

  }

  errorImagen(url: string): void {

    this.imagenesFallidas.add(url);

    console.warn(
      'No se pudo cargar la fotografía:',
      url
    );

    this.cdr.markForCheck();

  }

  imagenDisponible(
    url: string | null | undefined
  ): boolean {

    return !!url &&
      !this.imagenesFallidas.has(url);

  }

  // SELECCIONAR SALÓN

  async seleccionarSalon(salon: Salon): Promise<void> {

    if (this.cargando || this.guardando) return;

    const consulta = ++this.consultaId;

    this.cerrarVistaPrevia();

    this.salonSeleccionado = salon;
    this.mesaSeleccionada = null;

    this.mesas = [];
    this.error = '';
    this.cargando = true;

    try {

      const mesas =
        await this.mesasService.consultarMesas(
          this.fecha,
          this.hora,
          this.personas,
          salon.id
        );

      if (consulta !== this.consultaId) return;

      this.mesas = mesas;

      this.paso = 3;

      console.log('Salón seleccionado:', salon);
      console.log('Mesas recibidas:', this.mesas);

      this.subirPantalla();

    } catch (error) {

      if (consulta !== this.consultaId) return;

      this.error =
        'No se pudieron consultar las mesas del salón.';

      console.error(error);

    } finally {

      if (consulta === this.consultaId) {

        this.cargando = false;

        this.cdr.detectChanges();

      }

    }

  }

  // RESERVAR DESDE LA FOTOGRAFÍA

  async reservarDesdeVistaPrevia(): Promise<void> {

    const salon = this.vistaPrevia;

    if (!salon || this.cargando) return;

    await this.seleccionarSalon(salon);

  }

  // MESAS DISPONIBLES

  get mesasDisponibles(): number {

    return this.mesas.filter(
      mesa => mesa.disponible
    ).length;

  }

  // SELECCIONAR MESA DESDE EL 3D

  seleccionarMesa(mesa: Mesa): void {

    const mesaActual = this.mesas.find(
      item => item.id === mesa.id
    );

    if (!mesaActual?.disponible) return;

    this.mesaSeleccionada = mesaActual;

    this.error = '';

    console.log(
      'Mesa seleccionada:',
      this.mesaSeleccionada
    );

    this.cdr.markForCheck();

  }

  // CONTINUAR A LOS DATOS DEL CLIENTE

  continuarDatos(): void {

    if (!this.mesaSeleccionada) {

      this.error = 'Selecciona una mesa disponible.';

      return;

    }

    this.error = '';

    this.paso = 4;

    this.subirPantalla();

  }

  // CONFIRMAR RESERVACIÓN

  async confirmarReservacion(): Promise<void> {

    if (this.guardando || this.confirmacion) return;

    this.error = '';

    if (!this.mesaSeleccionada) {

      this.error = 'Debes seleccionar una mesa.';

      return;

    }

    if (
      this.nombre.trim().length < 3 ||
      this.nombre.trim().length > 100
    ) {

      this.error = 'Introduce tu nombre completo.';

      return;

    }

    const telefono =
      this.telefono.replace(/[\s()-]/g, '');

    if (!/^\d{10}$/.test(telefono)) {

      this.error =
        'Introduce un teléfono de 10 dígitos.';

      return;

    }

    if (
      this.correo.trim() &&
      (
        this.correo.trim().length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
          this.correo.trim()
        )
      )
    ) {

      this.error =
        'Introduce un correo electrónico válido.';

      return;

    }

    if (this.solicitudesEspeciales.length > 500) {

      this.error =
        'Las solicitudes no pueden superar los 500 caracteres.';

      return;

    }

    if (!this.aceptaPoliticas) {

      this.error =
        'Debes aceptar las condiciones de reservación.';

      return;

    }

    const reservacion: Reservacion = {

      mesa_id: this.mesaSeleccionada.id,

      nombre: this.nombre.trim(),

      telefono: telefono,

      correo: this.correo.trim() || null,

      fecha: this.fecha,

      hora: this.hora,

      personas: this.personas,

      motivo: this.motivo || null,

      solicitudes_especiales:
        this.solicitudesEspeciales.trim() || null,

      acepta_politicas: this.aceptaPoliticas

    };

    this.guardando = true;

    try {

      this.confirmacion =
        await this.reservacionesService.crearReservacion(
          reservacion
        );

      this.paso = 5;

      this.subirPantalla();

    } catch (error: unknown) {

      const fallo = error as {
        message?: string;
        code?: string;
      };

      const mensaje =
        fallo?.message ||
        'No fue posible confirmar tu reservación.';

      if (
        fallo?.code === '23P01' ||
        mensaje.toLowerCase().includes('acaba de ser reservada')
      ) {

        if (this.salonSeleccionado) {

          await this.seleccionarSalon(
            this.salonSeleccionado
          ).catch(() => {});

          // Actualizar disponibilidad después del conflicto.

          try {

            this.mesas =
              await this.mesasService.consultarMesas(
                this.fecha,
                this.hora,
                this.personas,
                this.salonSeleccionado.id
              );

          } catch {

            this.mesas = [];

          }

        }

        this.mesaSeleccionada = null;
        this.paso = 3;

        this.error =
          'La mesa acaba de ser reservada. Selecciona otra.';

      } else {

        this.error = mensaje;

      }

      console.error(error);

      this.subirPantalla();

    } finally {

      this.guardando = false;

      this.cdr.detectChanges();

    }

  }

  // NUEVA RESERVACIÓN

  nuevaReservacion(): void {

    this.confirmacion = null;

    this.nombre = '';
    this.telefono = '';
    this.correo = '';
    this.motivo = '';
    this.solicitudesEspeciales = '';
    this.aceptaPoliticas = false;

    this.salonSeleccionado = null;
    this.mesaSeleccionada = null;

    this.mesas = [];

    this.actualizarFechaMinima();

    this.fecha = this.fechaMinima;
    this.hora = '';
    this.personas = 2;

    this.error = '';
    this.paso = 1;

    this.subirPantalla();

  }

  // COPIAR FOLIO

  async copiarFolio(): Promise<void> {

    if (!this.confirmacion) return;

    try {

      await navigator.clipboard.writeText(
        this.confirmacion.folio
      );

      alert('Folio copiado correctamente.');

    } catch {

      alert(
        'Selecciona el folio para copiarlo manualmente.'
      );

    }

  }

  // REGRESAR

  regresar(): void {

    if (this.guardando || this.paso === 5) return;

    this.consultaId++;

    this.cargando = false;
    this.error = '';

    this.cerrarVistaPrevia();

    if (this.paso > 1) {

      this.paso--;

    }

    if (this.paso <= 2) {

      this.mesaSeleccionada = null;
      this.salonSeleccionado = null;
      this.mesas = [];

    }

    this.subirPantalla();

  }

  // SUBIR PANTALLA

  subirPantalla(): void {

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });

  }

}