import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink
  ],
  templateUrl: './inicio.component.html',
  styleUrls: ['./inicio.component.css']
})
export class InicioComponent {

  caracteristicas = [
    {
      icono: 'bi-fire',
      titulo: 'Pasión por la cocina',
      descripcion: 'El gusto por la gastronomía italiana en cada platillo.'
    },
    {
      icono: 'bi-flower1',
      titulo: 'Ingredientes seleccionados',
      descripcion: 'Sabores y texturas que hacen especial cada experiencia.'
    },
    {
      icono: 'bi-wine',
      titulo: 'Momentos especiales',
      descripcion: 'Un espacio para disfrutar y compartir.'
    }
  ];

  galeria = [
    {
      imagen: 'assets/images/interior.png',
      titulo: 'Nuestra esencia',
      descripcion: 'Espacios que invitan a disfrutar.'
    },
    {
      imagen: 'assets/images/interior2.png',
      titulo: 'Nuestro ambiente',
      descripcion: 'Cada detalle cuenta.'
    },
    {
      imagen: 'assets/images/lasagna.png',
      titulo: 'Nuestra cocina',
      descripcion: 'El sabor de Italia.'
    }
  ];

  imagenSeleccionada: string | null = null;

  abrirImagen(imagen: string): void {
    this.imagenSeleccionada = imagen;
  }

  cerrarImagen(): void {
    this.imagenSeleccionada = null;
  }
}