export interface Reservacion {
  id?: number;
  folio?: string;
  mesa_id: number;
  nombre: string;
  telefono: string;
  correo: string | null;
  fecha: string;
  hora: string;
  personas: number;
  motivo: string | null;
  solicitudes_especiales: string | null;
  acepta_politicas: boolean;
  estado?: string;
  duracion_minutos?: number;
}

export interface ConfirmacionReservacion {
  exito: boolean;
  folio: string;
  salon: string;
  mesa: number;
  fecha: string;
  hora: string;
  personas: number;
  estado: string;
}