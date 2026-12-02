import { Injectable, inject } from '@angular/core';

import { SupabaseService } from './supabase.service';

import { Salon } from '../models/salon.model';

@Injectable({
  providedIn: 'root'
})
export class SalonesService {

  private supabase = inject(SupabaseService);

  async obtenerSalones(): Promise<Salon[]> {

    const { data, error } = await this.supabase.client
      .from('salones')
      .select(`
        id,
        nombre,
        descripcion,
        imagen,
        imagen_secundaria,
        activo,
        ancho_mapa,
        alto_mapa
      `)
      .eq('activo', true)
      .order('id', { ascending: true });

    if (error) {

      console.error('Error de Supabase:', error);

      throw error;

    }

    console.log('Salones obtenidos:', data);

    return data ?? [];

  }

}