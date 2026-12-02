import { Injectable } from '@angular/core';

import {
  createClient,
  SupabaseClient
} from '@supabase/supabase-js';

import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SupabaseService {

  private readonly cliente: SupabaseClient;

  constructor() {

    this.cliente = createClient(
      environment.supabaseUrl,
      environment.supabaseKey
    );

    this.probarConexion();

  }

  get client(): SupabaseClient {
    return this.cliente;
  }

  async probarConexion(): Promise<void> {

    console.log('Comprobando conexión con Supabase...');

    const { data, error } = await this.cliente
      .from('platillos')
      .select('*');

    if (error) {

      console.error('ERROR DE SUPABASE:', error);

    } else {

      console.log('SUPABASE CONECTADO CORRECTAMENTE');
      console.log('Platillos encontrados:', data.length);
      console.table(data);

    }

  }

}