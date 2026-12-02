import {
  Component,
  OnInit,
  inject,
  signal,
  computed,
  DestroyRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { forkJoin, finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { Platillo } from '../../models/platillo.model';
import { Categoria } from '../../models/categoria.model';

import {
  PlatillosService
} from '../../services/platillos.service';

import {
  CategoriasService
} from '../../services/categorias.service';

@Component({
  selector: 'app-carta',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './carta.component.html',
  styleUrls: ['./carta.component.css']
})
export class CartaComponent implements OnInit {

  private platillosService = inject(PlatillosService);
  private categoriasService = inject(CategoriasService);
  private destroyRef = inject(DestroyRef);

  platillos = signal<Platillo[]>([]);
  categorias = signal<Categoria[]>([]);

  cargando = signal(true);
  error = signal('');

  busqueda = signal('');
  categoriaSeleccionada = signal<number | null>(null);
  orden = signal('original');

  platillosFiltrados = computed(() => {

    const texto = this.normalizar(this.busqueda());
    const categoria = this.categoriaSeleccionada();

    let resultado = this.platillos().filter(platillo => {

      const coincideTexto =
        this.normalizar(platillo.nombre).includes(texto) ||
        this.normalizar(
          platillo.descripcion ?? ''
        ).includes(texto);

      const categoriaId =
        platillo.categoria?.id ??
        platillo.categoriaId ??
        platillo.categoria_id;

      const coincideCategoria =
        categoria === null ||
        Number(categoriaId) === categoria;

      return coincideTexto && coincideCategoria;

    });

    switch (this.orden()) {

      case 'menor-precio':

        resultado.sort(
          (a, b) => a.precio - b.precio
        );

        break;

      case 'mayor-precio':

        resultado.sort(
          (a, b) => b.precio - a.precio
        );

        break;

      case 'nombre':

        resultado.sort(
          (a, b) => a.nombre.localeCompare(b.nombre, 'es')
        );

        break;

    }

    return resultado;

  });

  totalResultados = computed(
    () => this.platillosFiltrados().length
  );

  ngOnInit(): void {

    this.cargarCarta();

  }

  cargarCarta(): void {

    this.cargando.set(true);
    this.error.set('');

    forkJoin({

      platillos: this.platillosService.obtenerPlatillos(),

      categorias: this.categoriasService.obtenerCategorias()

    })
    .pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.cargando.set(false))
    )
    .subscribe({

      next: respuesta => {

        this.platillos.set(respuesta.platillos);
        this.categorias.set(respuesta.categorias);

      },

      error: error => {

        console.error('Error al cargar la carta:', error);

        this.error.set(
          'No fue posible cargar nuestra carta. Intenta nuevamente.'
        );

      }

    });

  }

  seleccionarCategoria(id: number | null): void {

    this.categoriaSeleccionada.set(id);

  }

  limpiarFiltros(): void {

    this.busqueda.set('');
    this.categoriaSeleccionada.set(null);
    this.orden.set('original');

  }

  obtenerCategoria(platillo: Platillo): string {

    if (platillo.categoria?.nombre) {

      return platillo.categoria.nombre;

    }

    const id =
      platillo.categoriaId ??
      platillo.categoria_id;

    return this.categorias().find(
      categoria => categoria.id === Number(id)
    )?.nombre ?? 'Especialidad';

  }

  obtenerIcono(categoria: string): string {

    const nombre = this.normalizar(categoria);

    if (nombre.includes('pizza')) {
      return 'bi-pie-chart';
    }

    if (nombre.includes('pasta')) {
      return 'bi-fork-knife';
    }

    if (nombre.includes('ensalada') ||
        nombre.includes('insalate')) {
      return 'bi-flower1';
    }

    if (nombre.includes('mare')) {
      return 'bi-water';
    }

    if (nombre.includes('bebida')) {
      return 'bi-cup-straw';
    }

    if (nombre.includes('postre')) {
      return 'bi-cake2';
    }

    return 'bi-fork-knife';

  }

  obtenerImagen(platillo: Platillo): string | null {

    const foto = platillo.foto?.trim();

    if (!foto) {

      return null;

    }

    if (/^https?:\/\//i.test(foto)) {

      return foto;

    }

    if (foto.startsWith('assets/') ||
        foto.startsWith('/assets/')) {

      return foto;

    }

    return `assets/images/${foto}`;

  }

  imagenNoDisponible(event: Event): void {

    const imagen = event.target as HTMLImageElement;

    imagen.style.display = 'none';

  }

  private normalizar(texto: string): string {

    return texto
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  }

}