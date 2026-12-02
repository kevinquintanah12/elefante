import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [

  // =====================================
  // PÁGINAS PÚBLICAS
  // =====================================

  {
    path: '',
    title: 'Elefante | Cocina italiana',
    loadComponent: () =>
      import('./pages/inicio/inicio.component')
        .then(m => m.InicioComponent)
  },

  {
    path: 'carta',
    title: 'Nuestra carta | Elefante',
    loadComponent: () =>
      import('./pages/carta/carta.component')
        .then(m => m.CartaComponent)
  },

  {
    path: 'reservaciones',
    title: 'Reservaciones | Elefante',
    loadComponent: () =>
      import('./pages/reservaciones/reservaciones.component')
        .then(m => m.ReservacionesComponent)
  },

  {
  path: 'cancelar-reservacion',
  title: 'Cancelar reservación | Elefante',
  loadComponent: () =>
    import(
      './pages/cancelar-reservacion/cancelar-reservacion.component'
    ).then(m => m.CancelarReservacionComponent)
},

  {
    path: 'confirmacion',
    title: 'Confirmación | Elefante',
    loadComponent: () =>
      import('./pages/confirmacion/confirmacion.component')
        .then(m => m.ConfirmacionComponent)
  },

  // =====================================
  // INICIO DE SESIÓN
  // =====================================

  {
    path: 'admin/login',
    title: 'Acceso del personal | Elefante',
    loadComponent: () =>
      import('./pages/admin/login/login.component')
        .then(m => m.LoginComponent)
  },

  // =====================================
  // PANEL ADMINISTRATIVO PROTEGIDO
  // =====================================

  {
    path: 'admin',
    canActivateChild: [authGuard],

    children: [

      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },

      {
        path: 'dashboard',
        title: 'Panel administrativo | Elefante',
        loadComponent: () =>
          import('./pages/admin/dashboard/dashboard.component')
            .then(m => m.DashboardComponent)
      },

      {
        path: 'reservaciones',
        title: 'Gestionar reservaciones | Elefante',
        loadComponent: () =>
          import('./pages/admin/reservaciones/reservaciones.component')
            .then(m => m.ReservacionesComponent)
      },

      {
        path: 'mesas',
        title: 'Gestionar mesas | Elefante',
        loadComponent: () =>
          import('./pages/admin/mesas/mesas.component')
            .then(m => m.MesasComponent)
      },

      {
        path: 'platillos',
        title: 'Gestionar platillos | Elefante',
        loadComponent: () =>
          import('./pages/admin/platillos/platillos.component')
            .then(m => m.PlatillosComponent)
      },

      {
        path: 'salones',
        title: 'Gestionar salones | Elefante',
        loadComponent: () =>
          import('./pages/admin/salones/salones.component')
            .then(m => m.SalonesComponent)
      },

      {
        path: '**',
        redirectTo: 'dashboard'
      }

    ]
  },

  // =====================================
  // RUTA NO ENCONTRADA
  // =====================================

  {
    path: '**',
    redirectTo: ''
  }

];