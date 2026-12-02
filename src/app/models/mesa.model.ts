export interface Mesa {
  id: number;
  numero: number;
  capacidad: number;
  salon_id: number;
  forma: string;
  posicion_x: number;
  posicion_y: number;
  ancho: number;
  alto: number;
  disponible: boolean;
}