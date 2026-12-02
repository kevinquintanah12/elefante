import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { Mesa } from '../models/mesa.model';

@Injectable({
  providedIn: 'root'
})
export class MesasService {

  private supabase = inject(SupabaseService);

  async consultarMesas(
    fecha: string,
    hora: string,
    personas: number,
    salonId: number
  ): Promise<Mesa[]> {

    const { data, error } = await this.supabase.client
      .rpc('consultar_mesas', {
        p_fecha: fecha,
        p_hora: hora,
        p_personas: personas,
        p_salon_id: salonId
      });

    if (error) {
      throw error;
    }

    return data ?? [];
  }
}