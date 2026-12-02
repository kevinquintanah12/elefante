export interface Salon {

  id: number;

  nombre: string;

  descripcion: string;

  imagen: string;

  imagen_secundaria?: string | null;

  activo: boolean;

  ancho_mapa: number;

  alto_mapa: number;

}