import { Injectable, inject } from '@angular/core';
import { Observable, defer } from 'rxjs';

import { Platillo } from '../models/platillo.model';
import { SupabaseService } from './supabase.service';

@Injectable({
  providedIn: 'root'
})
export class PlatillosService {

  private supabase = inject(SupabaseService);

  // Obtener todos los platillos
  obtenerPlatillos(): Observable<Platillo[]> {

    return defer(async () => {

      const { data, error } = await this.supabase.client
        .from('platillos')
        .select('*')
        .order('id', { ascending: true });

      if (error) {
        console.error('Error al obtener platillos:', error);
        throw error;
      }

      return (data ?? []) as Platillo[];

    });

  }

  // Obtener un platillo por su ID
  obtenerPlatilloPorId(id: number): Observable<Platillo> {

    return defer(async () => {

      const { data, error } = await this.supabase.client
        .from('platillos')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        console.error('Error al obtener platillo:', error);
        throw error;
      }

      return data as Platillo;

    });

  }

  // Obtener platillos por categoría
  obtenerPlatillosPorCategoria(
    categoriaId: number
  ): Observable<Platillo[]> {

    return defer(async () => {

      const { data, error } = await this.supabase.client
        .from('platillos')
        .select('*')
        .eq('categoria_id', categoriaId)
        .order('nombre', { ascending: true });

      if (error) {
        console.error('Error al obtener categoría:', error);
        throw error;
      }

      return (data ?? []) as Platillo[];

    });

  }

}