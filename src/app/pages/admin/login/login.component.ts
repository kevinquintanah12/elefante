import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {

  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  correo = '';
  password = '';

  mostrarPassword = false;
  cargando = false;
  error = '';

  async ngOnInit(): Promise<void> {

    const autorizado =
      await this.authService.estaAutenticado();

    if (autorizado) {

      await this.router.navigate(['/admin/dashboard']);

    }

  }

  cambiarVisibilidad(): void {

    this.mostrarPassword = !this.mostrarPassword;

  }

  async iniciarSesion(): Promise<void> {

    if (this.cargando) return;

    this.error = '';

    if (!this.correo.trim() || !this.password) {

      this.error = 'Completa todos los campos.';

      return;

    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      this.correo.trim()
    )) {

      this.error = 'Introduce un correo electrónico válido.';

      return;

    }

    this.cargando = true;

    try {

      await this.authService.iniciarSesion(
        this.correo.trim(),
        this.password
      );

      this.password = '';

      await this.router.navigate(['/admin/dashboard']);

    } catch (error: unknown) {

      const fallo = error as { message?: string };

      this.error =
        fallo?.message ||
        'No fue posible iniciar sesión.';

    } finally {

      this.cargando = false;

      this.cdr.detectChanges();

    }

  }

}