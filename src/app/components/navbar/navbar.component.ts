import {
  Component,
  HostListener,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  Router,
  RouterLink,
  RouterLinkActive,
  NavigationEnd
} from '@angular/router';

import { filter } from 'rxjs';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive
  ],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent {

  private router = inject(Router);

  menuAbierto = false;
  scrollActivo = false;

  enlaces = [
    {
      nombre: 'Inicio',
      ruta: '/',
      icono: 'bi-house'
    },
    {
      nombre: 'Nuestra carta',
      ruta: '/carta',
      icono: 'bi-book'
    }
  ];

  constructor() {

    this.router.events
      .pipe(
        filter(evento => evento instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(() => {
        this.cerrarMenu();
      });

  }

  @HostListener('window:scroll')
  detectarScroll(): void {

    this.scrollActivo = window.scrollY > 40;

  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {

    this.cerrarMenu();

  }

  @HostListener('window:resize')
  detectarPantalla(): void {

    if (window.innerWidth > 1100) {
      this.cerrarMenu();
    }

  }

  alternarMenu(): void {

    this.menuAbierto = !this.menuAbierto;

  }

  cerrarMenu(): void {

    this.menuAbierto = false;

  }

  async iniciarSesion(): Promise<void> {

    this.cerrarMenu();

    try {

      const navegacion =
        await this.router.navigate(['/admin/login']);

      if (!navegacion) {
        console.warn('La navegación fue cancelada.');
      }

    } catch (error) {

      console.error(
        'Error al navegar al inicio de sesión:',
        error
      );

    }

  }

}