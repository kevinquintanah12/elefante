import {
  Component,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import {
  ReservacionesService
} from '../../services/reservaciones.service';

@Component({
  selector: 'app-cancelar-reservacion',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './cancelar-reservacion.component.html',
  styleUrls: ['./cancelar-reservacion.component.css']
})
export class CancelarReservacionComponent {

  private reservacionesService = inject(ReservacionesService);
  private cdr = inject(ChangeDetectorRef);

  codigo = '';
  telefono = '';

  cargando = false;
  cancelada = false;
  confirmarCancelacion = false;

  error = '';
  mensaje = '';

  // VALIDAR CÓDIGO

  get codigoValido(): boolean {

    return /^[0-9a-fA-F]{8}$/.test(
      this.codigo.trim()
    );

  }

  // VALIDAR TELÉFONO

  get telefonoValido(): boolean {

    return /^\d{10}$/.test(
      this.telefono.replace(/[\s()-]/g, '')
    );

  }

  // VALIDAR FORMULARIO

  get formularioValido(): boolean {

    return this.codigoValido &&
      this.telefonoValido;

  }

  // FORMATEAR CÓDIGO

  formatearCodigo(): void {

    this.codigo = this.codigo
      .replace(/[^0-9a-fA-F]/g, '')
      .slice(0, 8)
      .toUpperCase();

    this.error = '';

  }

  // FORMATEAR TELÉFONO

  formatearTelefono(): void {

    this.telefono = this.telefono
      .replace(/\D/g, '')
      .slice(0, 10);

    this.error = '';

  }

  // MOSTRAR CONFIRMACIÓN

  solicitarCancelacion(): void {

    this.error = '';

    if (!this.formularioValido) {

      this.error =
        'Introduce el código y teléfono registrados.';

      return;

    }

    this.confirmarCancelacion = true;

  }

  // REGRESAR AL FORMULARIO

  cerrarConfirmacion(): void {

    if (this.cargando) return;

    this.confirmarCancelacion = false;

  }

  // CANCELAR RESERVACIÓN

  async cancelarReservacion(): Promise<void> {

    if (
      this.cargando ||
      this.cancelada ||
      !this.confirmarCancelacion
    ) return;

    if (!this.formularioValido) return;

    this.cargando = true;
    this.error = '';

    try {

      const resultado =
        await this.reservacionesService.cancelarReservacion(
          this.codigo,
          this.telefono
        );

      this.cancelada = resultado.exito;

      this.mensaje = resultado.mensaje;

      this.confirmarCancelacion = false;

      this.codigo = '';
      this.telefono = '';

    } catch {

      this.error =
        'No fue posible cancelar la reservación. Verifica tus datos o inténtalo nuevamente.';

      this.confirmarCancelacion = false;

    } finally {

      this.cargando = false;

      this.cdr.detectChanges();

    }

  }

}