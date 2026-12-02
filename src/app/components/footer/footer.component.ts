import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink
  ],
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.css']
})
export class FooterComponent {

  anioActual = new Date().getFullYear();

  // INFORMACIÓN DEL RESTAURANTE

  restaurante = {

    nombre: 'ELEFANTE',

    descripcion: 'Cucina Italiana',

    direccion: 'Norte 1 #68, Col. Centro, C.P. 94300, Orizaba, Veracruz, México. Junto al Callejón de las Leyendas y detrás del Palacio de Hierro, dentro de las instalaciones del Hotel Emperador.',

    telefono: '+52 272 217 7540',

    correo: '',

    instagram: '',

    facebook: '',

    whatsapp: '',

    googleMaps: 'https://www.google.com/maps/search/?api=1&query=Elefante+Restaurante+Orizaba'

  };

  // ENLACES DE NAVEGACIÓN

  enlaces = [

    {
      nombre: 'Inicio',
      ruta: '/'
    },

    {
      nombre: 'Nuestra carta',
      ruta: '/carta'
    },

    {
      nombre: 'Reservar una mesa',
      ruta: '/reservaciones'
    },

    {
      nombre: 'Cancelar reservación',
      ruta: '/cancelar-reservacion'
    }

  ];

  // HORARIOS DEL RESTAURANTE

  horarios = [

    {
      dias: 'Lunes y martes',
      horario: '14:00 - 21:00'
    },

    {
      dias: 'Miércoles',
      horario: '14:30 - 21:30'
    },

    {
      dias: 'Jueves',
      horario: '14:00 - 22:00'
    },

    {
      dias: 'Viernes y sábado',
      horario: '14:00 - 23:00'
    },

    {
      dias: 'Domingo',
      horario: '14:00 - 21:00'
    }

  ];

  // REGRESAR AL INICIO DE LA PÁGINA

  regresarArriba(): void {

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });

  }

}