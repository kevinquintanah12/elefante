import { Injectable, inject } from '@angular/core';

import { SupabaseService } from './supabase.service';
import { Administrador } from '../models/administrador.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private supabase = inject(SupabaseService);

  async iniciarSesion(
    correo: string,
    password: string
  ): Promise<Administrador> {

    const { data, error } =
      await this.supabase.client.auth.signInWithPassword({
        email: correo,
        password: password
      });

    if (error || !data.user) {
      throw new Error('Correo o contraseña incorrectos.');
    }

    try {

      const perfil = await this.obtenerPerfil();

      if (!perfil || !perfil.activo) {
        throw new Error(
          'No tienes autorización para acceder al panel.'
        );
      }

      return perfil;

    } catch (error) {

      await this.cerrarSesion();

      throw error;

    }

  }

  async obtenerPerfil(): Promise<Administrador | null> {

    const { data: usuario, error: errorUsuario } =
      await this.supabase.client.auth.getUser();

    if (errorUsuario || !usuario.user) {
      return null;
    }

    const { data, error } =
      await this.supabase.client
        .from('administradores')
        .select('*')
        .eq('id', usuario.user.id)
        .eq('activo', true)
        .maybeSingle();

    if (error) {
      throw error;
    }

    return data as Administrador | null;

  }

  async obtenerSesion() {

    const { data, error } =
      await this.supabase.client.auth.getSession();

    if (error) {
      throw error;
    }

    return data.session;

  }

  async estaAutenticado(): Promise<boolean> {

    try {

      const perfil = await this.obtenerPerfil();

      return !!perfil && perfil.activo;

    } catch {

      return false;

    }

  }

  async esAdministrador(): Promise<boolean> {

    const { data, error } =
      await this.supabase.client.rpc('es_administrador');

    return !error && data === true;

  }

  async cerrarSesion(): Promise<void> {

    const { error } =
      await this.supabase.client.auth.signOut();

    if (error) {
      throw error;
    }

  }

}