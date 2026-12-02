export interface Administrador {
  id: string;
  nombre: string;
  rol: 'administrador' | 'empleado';
  activo: boolean;
  creado_en?: string;
}