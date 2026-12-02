import { Categoria } from './categoria.model';

export interface Platillo {

  id: number;

  nombre: string;

  descripcion: string | null;

  precio: number;

  categoria_id: number;

  foto?: string | null;

  categoria?: Categoria;

  categoriaId?: number;

}