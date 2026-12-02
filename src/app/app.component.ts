import {
  Component,
  inject,
  signal
} from '@angular/core';

import {
  Router,
  RouterOutlet,
  NavigationEnd
} from '@angular/router';

import {
  takeUntilDestroyed
} from '@angular/core/rxjs-interop';

import { filter } from 'rxjs';

import {
  NavbarComponent
} from './components/navbar/navbar.component';

import {
  FooterComponent
} from './components/footer/footer.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    NavbarComponent,
    FooterComponent
  ],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {

  private router = inject(Router);

  esAdmin = signal(false);

  constructor() {

    this.actualizarRuta(this.router.url);

    this.router.events
      .pipe(
        filter(
          (evento): evento is NavigationEnd =>
            evento instanceof NavigationEnd
        ),
        takeUntilDestroyed()
      )
      .subscribe(evento => {

        this.actualizarRuta(
          evento.urlAfterRedirects
        );

      });

  }

  private actualizarRuta(url: string): void {

    const ruta = url.split(/[?#]/)[0];

    this.esAdmin.set(
      ruta === '/admin' ||
      ruta.startsWith('/admin/')
    );

  }

}