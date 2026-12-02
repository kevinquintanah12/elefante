import {
  Component,
  Input,
  inject,
  HostListener
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  Router,
  RouterLink,
  RouterLinkActive
} from '@angular/router';

import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-admin-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive
  ],
  templateUrl: './admin-sidebar.component.html',
  styleUrls: ['./admin-sidebar.component.css']
})
export class AdminSidebarComponent {

  private authService = inject(AuthService);
  private router = inject(Router);

  @Input() nombre = 'Personal';
  @Input() rol = 'empleado';

  menuAbierto = false;
  cerrandoSesion = false;
  error = '';

  // MENÚ PRINCIPAL

  enlaces = [

    {
      nombre: 'Dashboard',
      ruta: '/admin/dashboard',
      icono: 'bi-grid-1x2',
      soloAdmin: false
    }

  ];

  // ENLACES VISIBLES

  get enlacesVisibles() {

    return this.enlaces.filter(
      enlace =>
        !enlace.soloAdmin ||
        this.rol === 'administrador'
    );

  }

  // INICIALES DEL USUARIO

  get iniciales(): string {

    return this.nombre
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(palabra => palabra.charAt(0))
      .join('')
      .toUpperCase();

  }

  // ABRIR MENÚ MÓVIL

  alternarMenu(): void {

    this.menuAbierto = !this.menuAbierto;

  }

  // CERRAR MENÚ MÓVIL

  cerrarMenu(): void {

    this.menuAbierto = false;

  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {

    this.cerrarMenu();

  }

  @HostListener('window:resize')
  ajustarMenu(): void {

    if (window.innerWidth > 991) {

      this.cerrarMenu();

    }

  }

  // CERRAR SESIÓN

  async cerrarSesion(): Promise<void> {

    if (this.cerrandoSesion) return;

    this.cerrandoSesion = true;
    this.error = '';

    try {

      await this.authService.cerrarSesion();

      this.cerrarMenu();

      await this.router.navigate(
        ['/admin/login'],
        { replaceUrl: true }
      );

    } catch (error) {

      console.error(
        'Error al cerrar sesión:',
        error
      );

      this.error = 'No fue posible cerrar sesión.';

    } finally {

      this.cerrandoSesion = false;

    }

  }

}