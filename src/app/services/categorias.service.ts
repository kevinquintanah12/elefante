import { Injectable, inject } from '@angular/core';
import { Observable, defer } from 'rxjs';

import { Categoria } from '../models/categoria.model';
import { SupabaseService } from './supabase.service';

@Injectable({
  providedIn: 'root'
})
export class CategoriasService {

  private supabase = inject(SupabaseService);

  // Obtener todas las categorías
  obtenerCategorias(): Observable<Categoria[]> {

    return defer(async () => {

      const { data, error } = await this.supabase.client
        .from('categorias')
        .select('*')
        .order('id', { ascending: true });

      if (error) {
        console.error('Error al obtener categorías:', error);
        throw error;
      }

      return (data ?? []) as Categoria[];

    });

  }

}