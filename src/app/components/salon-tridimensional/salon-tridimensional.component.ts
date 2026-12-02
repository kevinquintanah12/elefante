import {
  Component,
  ElementRef,
  ViewChild,
  AfterViewInit,
  OnDestroy,
  OnChanges,
  SimpleChanges,
  Input,
  Output,
  EventEmitter,
  NgZone,
  ChangeDetectorRef,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';

import * as THREE from 'three';

import { OrbitControls } from
  'three/addons/controls/OrbitControls.js';

import { Salon } from '../../models/salon.model';
import { Mesa } from '../../models/mesa.model';

@Component({
  selector: 'app-salon-tridimensional',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './salon-tridimensional.component.html',
  styleUrls: ['./salon-tridimensional.component.css']
})
export class SalonTridimensionalComponent
  implements AfterViewInit, OnDestroy, OnChanges {

  @ViewChild('contenedor3d')
  contenedor!: ElementRef<HTMLDivElement>;

  @Input() salon: Salon | null = null;
  @Input() mesas: Mesa[] = [];
  @Input() personas = 2;
  @Input() mesaSeleccionada: Mesa | null = null;

  @Output() mesaElegida = new EventEmitter<Mesa>();

  private zona = inject(NgZone);
  private cdr = inject(ChangeDetectorRef);

  private escena!: THREE.Scene;
  private camara!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private controles!: OrbitControls;

  private mobiliario = new THREE.Group();

  private objetosMesas: THREE.Mesh[] = [];

  private raycaster = new THREE.Raycaster();
  private puntero = new THREE.Vector2();

  private observador?: ResizeObserver;

  private animacion = 0;
  private iniciado = false;
  private destruido = false;

  private inicioX = 0;
  private inicioY = 0;

  private punteros = new Set<number>();
  private gestoMultiple = false;

  private anchoSalon = 12;
  private profundidadSalon = 8;

  error3d = '';
  rotacionAutomatica = false;

  // INICIALIZACIÓN

  ngAfterViewInit(): void {

    this.zona.runOutsideAngular(() => {

      try {

        this.inicializarEscena();

        this.iniciado = true;

        this.crearSalon();

        this.animar();

      } catch (error) {

        console.error('Error de Three.js:', error);

        this.zona.run(() => {

          this.error3d =
            'La vista 3D no está disponible en este dispositivo. ' +
            'Puedes seleccionar tu mesa desde la lista inferior.';

          this.cdr.detectChanges();

        });

      }

    });

  }

  ngOnChanges(cambios: SimpleChanges): void {

    if (!this.iniciado) return;

    if (
      cambios['salon'] ||
      cambios['mesas'] ||
      cambios['personas']
    ) {

      this.crearSalon();

    } else if (cambios['mesaSeleccionada']) {

      this.actualizarColoresMesas();

    }

  }

  // CONFIGURACIÓN THREE.JS

  private inicializarEscena(): void {

    const elemento = this.contenedor.nativeElement;

    this.escena = new THREE.Scene();

    this.escena.background =
      new THREE.Color('#eee9df');

    this.camara = new THREE.PerspectiveCamera(
      45,
      Math.max(elemento.clientWidth, 1) /
      Math.max(elemento.clientHeight, 1),
      0.1,
      150
    );

    this.camara.position.set(12, 11, 14);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'default'
    });

    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 1.5)
    );

    this.renderer.setSize(
      Math.max(elemento.clientWidth, 1),
      Math.max(elemento.clientHeight, 1)
    );

    this.renderer.shadowMap.enabled = true;

    this.renderer.shadowMap.type =
      THREE.PCFSoftShadowMap;

    this.renderer.outputColorSpace =
      THREE.SRGBColorSpace;

    this.renderer.toneMapping =
      THREE.ACESFilmicToneMapping;

    this.renderer.toneMappingExposure = 1.2;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.touchAction = 'none';

    elemento.appendChild(this.renderer.domElement);

    // CONTROLES DE CÁMARA

    this.controles = new OrbitControls(
      this.camara,
      this.renderer.domElement
    );

    this.controles.enableDamping = true;
    this.controles.dampingFactor = 0.08;

    this.controles.enableZoom = true;
    this.controles.enablePan = false;

    this.controles.minDistance = 5;
    this.controles.maxDistance = 45;

    this.controles.minPolarAngle = 0.15;
    this.controles.maxPolarAngle = Math.PI / 2.15;

    this.controles.target.set(0, 0.5, 0);

    this.controles.autoRotateSpeed = 0.8;

    this.controles.update();

    // ILUMINACIÓN AMBIENTAL

    const ambiente = new THREE.HemisphereLight(
      0xfff4df,
      0x777777,
      2.2
    );

    this.escena.add(ambiente);

    // LUZ PRINCIPAL

    const luz = new THREE.DirectionalLight(
      0xffe7c4,
      3
    );

    luz.position.set(7, 15, 10);

    luz.castShadow = true;

    luz.shadow.mapSize.set(1024, 1024);

    luz.shadow.camera.left = -15;
    luz.shadow.camera.right = 15;
    luz.shadow.camera.top = 15;
    luz.shadow.camera.bottom = -15;

    luz.shadow.camera.far = 50;

    luz.shadow.bias = -0.0002;

    this.escena.add(luz);

    this.escena.add(this.mobiliario);

    // EVENTOS TÁCTILES

    const canvas = this.renderer.domElement;

    canvas.addEventListener(
      'pointerdown',
      this.pointerDown
    );

    canvas.addEventListener(
      'pointerup',
      this.pointerUp
    );

    canvas.addEventListener(
      'pointercancel',
      this.pointerCancel
    );

    canvas.addEventListener(
      'webglcontextlost',
      this.contextoPerdido
    );

    // RESPONSIVE

    this.observador = new ResizeObserver(() => {

      this.redimensionar();

    });

    this.observador.observe(elemento);

  }

  // CREAR EL SALÓN SEGÚN SU ID

  private crearSalon(): void {

    this.liberarObjetos(this.mobiliario);

    this.mobiliario.clear();

    this.objetosMesas = [];

    this.anchoSalon = 12;
    this.profundidadSalon = 8;

    switch (this.salon?.id) {

      case 1:

        this.crearSalonPrincipal();

        break;

      case 2:

        this.crearTerraza();

        break;

      case 3:

        this.crearSalonPrivado();

        break;

      case 8:

        this.crearSalonPrincipalDos();

        break;

      default:

        this.crearSalonPrincipal();

    }

    // MESAS DE SUPABASE

    this.mesas.forEach(mesa => {

      this.crearMesa(mesa);

    });

    this.actualizarColoresMesas();

    this.reiniciarVista();

  }

  // =========================================
  // SALÓN PRINCIPAL DE ABAJO
  // =========================================

  private crearSalonPrincipal(): void {

    this.escena.background =
      new THREE.Color('#eee9df');

    this.crearPiso('#b49a7c', '#9a8166');

    // PARED DE PIEDRA

    this.agregarCaja(
      12, 2.7, 0.2,
      '#b7aa98',
      0, 1.35, -4
    );

    // PARED LATERAL

    this.agregarCaja(
      0.2, 2.7, 8,
      '#e0d4c0',
      -6, 1.35, 0
    );

    // PIEDRAS DECORATIVAS

    for (let fila = 0; fila < 5; fila++) {

      for (let x = -5.4; x <= 5.4; x += 1.1) {

        this.agregarCaja(
          1,
          0.43,
          0.08,
          fila % 2 === 0
            ? '#a99b89'
            : '#c4b7a4',
          x,
          0.28 + fila * 0.5,
          -3.86
        );

      }

    }

    // COLUMNAS DE MADERA

    for (const x of [-5.6, 0, 5.6]) {

      this.agregarCaja(
        0.22, 2.8, 0.22,
        '#674c36',
        x, 1.4, -3.65
      );

    }

    // VIGA SUPERIOR

    this.agregarCaja(
      12, 0.22, 0.25,
      '#674c36',
      0, 2.8, -3.65
    );

    // LÁMPARAS

    for (const x of [-4, 0, 4]) {

      this.crearLuzDecorativa(
        x, 2.55, -3.35
      );

    }

    this.crearPlanta(-5.2, -3.1);
    this.crearPlanta(5.2, -3.1);

    this.crearLetrero(
      'ELEFANTE',
      0,
      2.05,
      -3.7
    );

  }

  // =========================================
  // TERRAZA ABIERTA
  // =========================================

  private crearTerraza(): void {

    this.escena.background =
      new THREE.Color('#c9dce6');

    // PISO EXTERIOR

    this.crearPiso(
      '#ad9c83',
      '#897963'
    );

    // BASE ELEVADA DEL ROOFTOP

    this.agregarCaja(
      12.2, 0.35, 8.2,
      '#d3c9b7',
      0, -0.3, 0
    );

    // BARANDAL TRASERO

    for (let x = -6; x <= 6.01; x += 0.6) {

      this.agregarCaja(
        0.065, 1.15, 0.065,
        '#353a35',
        x, 0.575, -4
      );

    }

    this.agregarCaja(
      12, 0.12, 0.12,
      '#353a35',
      0, 1.15, -4
    );

    this.agregarCaja(
      12, 0.08, 0.08,
      '#353a35',
      0, 0.45, -4
    );

    // BARANDALES LATERALES

    for (const lado of [-1, 1]) {

      for (let z = -4; z <= 4.01; z += 0.6) {

        this.agregarCaja(
          0.065, 1.15, 0.065,
          '#353a35',
          lado * 6, 0.575, z
        );

      }

      this.agregarCaja(
        0.12, 0.12, 8,
        '#353a35',
        lado * 6, 1.15, 0
      );

      this.agregarCaja(
        0.08, 0.08, 8,
        '#353a35',
        lado * 6, 0.45, 0
      );

    }

    // BARANDAL FRONTAL CON ACCESO CENTRAL

    for (const lado of [-1, 1]) {

      this.agregarCaja(
        4.5, 0.12, 0.12,
        '#353a35',
        lado * 3.75, 1.15, 4
      );

      for (let i = 0; i <= 7; i++) {

        const x = lado * (1.5 + i * 0.64);

        this.agregarCaja(
          0.065, 1.15, 0.065,
          '#353a35',
          x, 0.575, 4
        );

      }

    }

    // COLUMNAS DE LA PÉRGOLA

    for (const x of [-5.7, 5.7]) {

      for (const z of [-3.7, 3.7]) {

        this.agregarCaja(
          0.18, 3.4, 0.18,
          '#554638',
          x, 1.7, z
        );

      }

    }

    // VIGAS SUPERIORES

    for (const z of [-3.7, 3.7]) {

      this.agregarCaja(
        11.6, 0.22, 0.22,
        '#554638',
        0, 3.4, z
      );

    }

    for (const x of [-5.7, 5.7]) {

      this.agregarCaja(
        0.22, 0.22, 7.5,
        '#554638',
        x, 3.4, 0
      );

    }

    // PÉRGOLA PARCIAL

    for (let x = -5.5; x <= -2.5; x += 0.6) {

      this.agregarCaja(
        0.12, 0.14, 7.5,
        '#725c43',
        x, 3.5, 0
      );

    }

    // GUIRNALDAS DE LUCES

    for (const z of [-3.4, 3.4]) {

      this.agregarCaja(
        10.8, 0.025, 0.025,
        '#333333',
        0, 3.2, z
      );

      for (let x = -5; x <= 5; x += 1.25) {

        this.crearLuzDecorativa(
          x, 2.95, z
        );

      }

    }

    // PLANTAS

    this.crearPlanta(-5.2, -3.1);
    this.crearPlanta(5.2, -3.1);
    this.crearPlanta(-5.2, 3.1);
    this.crearPlanta(5.2, 3.1);

    // JARDINERAS

    for (const x of [-3.8, 0, 3.8]) {

      this.crearJardinera(
        x, -3.6
      );

    }

  }

  // =========================================
  // PRIVADO DE LA TERRAZA
  // =========================================

  private crearSalonPrivado(): void {

    this.escena.background =
      new THREE.Color('#e5dfd4');

    this.crearPiso(
      '#79614b',
      '#5d4735'
    );

    // PARED VERDE

    this.agregarCaja(
      12, 2.9, 0.2,
      '#555e43',
      0, 1.45, -4
    );

    // PARED LATERAL

    this.agregarCaja(
      0.2, 2.9, 8,
      '#ddd1ba',
      -6, 1.45, 0
    );

    // PANELES DE MADERA

    for (let x = -5.6; x <= 5.6; x += 0.4) {

      this.agregarCaja(
        0.13, 2.6, 0.12,
        '#8c6d4c',
        x, 1.3, -3.8
      );

    }

    // VENTANAL

    this.agregarCaja(
      4.5, 1.8, 0.15,
      '#302f2b',
      0, 1.7, -3.6
    );

    this.agregarCaja(
      4.2, 1.5, 0.1,
      '#b5cbd0',
      0, 1.7, -3.49
    );

    // DIVISIONES DE LA VENTANA

    for (const x of [-1.4, 0, 1.4]) {

      this.agregarCaja(
        0.065, 1.5, 0.1,
        '#302f2b',
        x, 1.7, -3.4
      );

    }

    // MOLDURA

    this.agregarCaja(
      12, 0.15, 0.18,
      '#a18a58',
      0, 2.8, -3.7
    );

    // LUCES

    for (const x of [-4, 0, 4]) {

      this.crearLuzDecorativa(
        x, 2.7, -3.3
      );

    }

    this.crearPlanta(-5.2, -3.1);
    this.crearPlanta(5.2, -3.1);

  }

  // =========================================
  // SALÓN PRINCIPAL 2
  // =========================================

  private crearSalonPrincipalDos(): void {

    this.escena.background =
      new THREE.Color('#f0ebe2');

    this.crearPiso(
      '#c8bca9',
      '#b0a38f'
    );

    // PAREDES

    this.agregarCaja(
      12, 2.8, 0.2,
      '#e2d6c4',
      0, 1.4, -4
    );

    this.agregarCaja(
      0.2, 2.8, 8,
      '#c8c4af',
      -6, 1.4, 0
    );

    // MOLDURA INFERIOR

    this.agregarCaja(
      12, 0.65, 0.12,
      '#9c9e82',
      0, 0.325, -3.82
    );

    // ESPEJOS DECORATIVOS

    for (const x of [-3.6, 0, 3.6]) {

      this.agregarCaja(
        2.4, 1.8, 0.15,
        '#a18a58',
        x, 1.65, -3.8
      );

      const espejo = new THREE.Mesh(

        new THREE.BoxGeometry(
          2.18, 1.58, 0.08
        ),

        new THREE.MeshStandardMaterial({
          color: '#bfcfd0',
          metalness: 0.35,
          roughness: 0.2
        })

      );

      espejo.position.set(
        x, 1.65, -3.68
      );

      this.mobiliario.add(espejo);

      // DETALLE DE REFLEJO ILUSTRATIVO

      this.agregarCaja(
        0.08, 1.45, 0.025,
        '#e9efed',
        x - 0.7, 1.65, -3.62
      );

    }

    // COLUMNAS CLARAS

    for (const x of [-5.7, 5.7]) {

      this.agregarCaja(
        0.2, 2.9, 0.25,
        '#f1e7d7',
        x, 1.45, -3.65
      );

    }

    // ILUMINACIÓN

    for (const x of [-4, 0, 4]) {

      this.crearLuzDecorativa(
        x, 2.8, -3.3
      );

    }

    this.crearPlanta(-5.2, -3.1);
    this.crearPlanta(5.2, -3.1);

  }

  // =========================================
  // PISO
  // =========================================

  private crearPiso(
    color: string,
    colorLineas: string
  ): void {

    this.agregarCaja(
      12, 0.18, 8,
      color,
      0, -0.1, 0
    );

    for (let x = -5.5; x < 6; x += 0.5) {

      this.agregarCaja(
        0.012, 0.012, 8,
        colorLineas,
        x, 0.002, 0
      );

    }

  }

  // =========================================
  // MESAS DE SUPABASE
  // =========================================

  private crearMesa(mesa: Mesa): void {

    const grupo = new THREE.Group();

    const anchoMapa =
      this.salon?.ancho_mapa || 800;

    const altoMapa =
      this.salon?.alto_mapa || 500;

    const anchoMesa = Math.max(
      0.6,
      mesa.ancho / anchoMapa * this.anchoSalon
    );

    const profundidadMesa = Math.max(
      0.6,
      mesa.alto / altoMapa * this.profundidadSalon
    );

    const x =
      (mesa.posicion_x + mesa.ancho / 2) /
      anchoMapa * this.anchoSalon -
      this.anchoSalon / 2;

    const z =
      (mesa.posicion_y + mesa.alto / 2) /
      altoMapa * this.profundidadSalon -
      this.profundidadSalon / 2;

    grupo.position.set(x, 0, z);

    const esTerraza = this.salon?.id === 2;

    const colorMadera = esTerraza
      ? '#9c7955'
      : '#795638';

    const colorPatas = esTerraza
      ? '#353a35'
      : '#60442e';

    // TABLERO

    let tablero: THREE.Mesh;

    if (mesa.forma === 'redonda') {

      tablero = new THREE.Mesh(

        new THREE.CylinderGeometry(
          anchoMesa / 2,
          anchoMesa / 2,
          0.14,
          32
        ),

        new THREE.MeshStandardMaterial({
          color: colorMadera,
          roughness: 0.7
        })

      );

    } else {

      tablero = this.crearCaja(
        anchoMesa,
        0.14,
        profundidadMesa,
        colorMadera
      );

    }

    tablero.position.y = 0.85;
    tablero.castShadow = true;
    tablero.receiveShadow = true;

    grupo.add(tablero);

    // SUPERFICIE INDICADORA DE DISPONIBILIDAD

    const indicador = new THREE.Mesh(

      mesa.forma === 'redonda'

        ? new THREE.CylinderGeometry(
            anchoMesa * 0.46,
            anchoMesa * 0.46,
            0.025,
            32
          )

        : new THREE.BoxGeometry(
            anchoMesa * 0.92,
            0.025,
            profundidadMesa * 0.92
          ),

      new THREE.MeshStandardMaterial({
        color: this.obtenerColorMesa(mesa),
        roughness: 0.85
      })

    );

    indicador.position.y = 0.935;

    indicador.userData['mesa'] = mesa;

    grupo.add(indicador);

    this.objetosMesas.push(indicador);

    tablero.userData['mesa'] = mesa;

    this.objetosMesas.push(tablero);

    // PATAS

    if (mesa.forma === 'redonda') {

      const pata = new THREE.Mesh(

        new THREE.CylinderGeometry(
          0.12, 0.2, 0.8, 16
        ),

        new THREE.MeshStandardMaterial({
          color: colorPatas
        })

      );

      pata.position.y = 0.4;

      grupo.add(pata);

    } else {

      for (const px of [-1, 1]) {

        for (const pz of [-1, 1]) {

          const pata = this.crearCaja(
            0.1,
            0.8,
            0.1,
            colorPatas
          );

          pata.position.set(
            px * anchoMesa * 0.36,
            0.4,
            pz * profundidadMesa * 0.36
          );

          grupo.add(pata);

        }

      }

    }

    // SILLAS

    this.colocarSillas(
      grupo,
      mesa,
      anchoMesa,
      profundidadMesa
    );

    // DECORACIÓN DE MESA

    this.crearCentroMesa(grupo);

    // ETIQUETA

    const etiqueta = this.crearEtiqueta(
      `Mesa ${mesa.numero}`,
      `${mesa.capacidad} personas`
    );

    etiqueta.position.set(0, 1.65, 0);

    grupo.add(etiqueta);

    this.mobiliario.add(grupo);

  }

  // DISTRIBUIR SILLAS

  private colocarSillas(
    grupo: THREE.Group,
    mesa: Mesa,
    ancho: number,
    profundidad: number
  ): void {

    const capacidad = Math.min(
      20,
      Math.max(0, mesa.capacidad)
    );

    if (mesa.forma === 'redonda') {

      for (let i = 0; i < capacidad; i++) {

        const angulo =
          i / capacidad * Math.PI * 2;

        const silla = this.crearSilla();

        silla.position.set(
          Math.sin(angulo) * (ancho / 2 + 0.32),
          0,
          Math.cos(angulo) * (ancho / 2 + 0.32)
        );

        silla.rotation.y = angulo + Math.PI;

        grupo.add(silla);

      }

      return;

    }

    if (capacidad <= 4) {

      const posiciones = [
        [0, profundidad / 2 + 0.3, Math.PI],
        [0, -profundidad / 2 - 0.3, 0],
        [ancho / 2 + 0.3, 0, -Math.PI / 2],
        [-ancho / 2 - 0.3, 0, Math.PI / 2]
      ];

      for (let i = 0; i < capacidad; i++) {

        const [x, z, rotacion] = posiciones[i];

        const silla = this.crearSilla();

        silla.position.set(x, 0, z);

        silla.rotation.y = rotacion;

        grupo.add(silla);

      }

      return;

    }

    const ladoFrontal = Math.ceil(
      (capacidad - 2) / 2
    );

    const ladoTrasero = Math.floor(
      (capacidad - 2) / 2
    );

    for (let i = 0; i < ladoFrontal; i++) {

      const silla = this.crearSilla();

      silla.position.set(
        -ancho / 2 +
        ancho * (i + 1) / (ladoFrontal + 1),
        0,
        profundidad / 2 + 0.3
      );

      silla.rotation.y = Math.PI;

      grupo.add(silla);

    }

    for (let i = 0; i < ladoTrasero; i++) {

      const silla = this.crearSilla();

      silla.position.set(
        -ancho / 2 +
        ancho * (i + 1) / (ladoTrasero + 1),
        0,
        -profundidad / 2 - 0.3
      );

      grupo.add(silla);

    }

    const sillaIzquierda = this.crearSilla();

    sillaIzquierda.position.set(
      -ancho / 2 - 0.3,
      0,
      0
    );

    sillaIzquierda.rotation.y = Math.PI / 2;

    grupo.add(sillaIzquierda);

    const sillaDerecha = this.crearSilla();

    sillaDerecha.position.set(
      ancho / 2 + 0.3,
      0,
      0
    );

    sillaDerecha.rotation.y = -Math.PI / 2;

    grupo.add(sillaDerecha);

  }

  // =========================================
  // SILLAS
  // =========================================

  private crearSilla(): THREE.Group {

    const silla = new THREE.Group();

    const esTerraza = this.salon?.id === 2;

    const colorEstructura = esTerraza
      ? '#353a35'
      : '#60442e';

    const colorAsiento = esTerraza
      ? '#c8b99d'
      : this.salon?.id === 3
        ? '#687453'
        : '#d4c2a0';

    const asiento = this.crearCaja(
      0.44,
      0.12,
      0.44,
      colorAsiento
    );

    asiento.position.y = 0.45;

    silla.add(asiento);

    const respaldo = this.crearCaja(
      0.44,
      0.5,
      0.09,
      colorEstructura
    );

    respaldo.position.set(
      0,
      0.72,
      -0.2
    );

    silla.add(respaldo);

    for (const x of [-0.16, 0.16]) {

      for (const z of [-0.16, 0.16]) {

        const pata = this.crearCaja(
          0.055,
          0.4,
          0.055,
          colorEstructura
        );

        pata.position.set(x, 0.2, z);

        silla.add(pata);

      }

    }

    return silla;

  }

  // =========================================
  // CENTROS DE MESA
  // =========================================

  private crearCentroMesa(
    grupo: THREE.Group
  ): void {

    const florero = new THREE.Mesh(

      new THREE.CylinderGeometry(
        0.065,
        0.09,
        0.18,
        12
      ),

      new THREE.MeshStandardMaterial({
        color: '#e8e1d2'
      })

    );

    florero.position.set(0, 1.04, 0);

    grupo.add(florero);

    const planta = new THREE.Mesh(

      new THREE.SphereGeometry(
        0.12,
        10,
        10
      ),

      new THREE.MeshStandardMaterial({
        color: '#647c48'
      })

    );

    planta.position.set(0, 1.2, 0);

    grupo.add(planta);

  }

  // =========================================
  // PLANTAS DECORATIVAS
  // =========================================

  private crearPlanta(
    x: number,
    z: number
  ): void {

    const grupo = new THREE.Group();

    const maceta = new THREE.Mesh(

      new THREE.CylinderGeometry(
        0.28,
        0.2,
        0.5,
        16
      ),

      new THREE.MeshStandardMaterial({
        color: '#a77852',
        roughness: 0.9
      })

    );

    maceta.position.y = 0.25;

    grupo.add(maceta);

    const tronco = this.crearCaja(
      0.07,
      0.8,
      0.07,
      '#69543a'
    );

    tronco.position.y = 0.75;

    grupo.add(tronco);

    for (let i = 0; i < 5; i++) {

      const angulo = i * Math.PI * 2 / 5;

      const hojas = new THREE.Mesh(

        new THREE.SphereGeometry(
          0.3,
          10,
          10
        ),

        new THREE.MeshStandardMaterial({
          color: i % 2 === 0
            ? '#52683d'
            : '#70864e'
        })

      );

      hojas.position.set(
        Math.sin(angulo) * 0.22,
        1.05 + (i % 2) * 0.15,
        Math.cos(angulo) * 0.22
      );

      hojas.scale.set(1, 1.3, 1);

      hojas.castShadow = true;

      grupo.add(hojas);

    }

    grupo.position.set(x, 0, z);

    this.mobiliario.add(grupo);

  }

  // JARDINERAS DE TERRAZA

  private crearJardinera(
    x: number,
    z: number
  ): void {

    this.agregarCaja(
      1.4, 0.4, 0.45,
      '#8d7357',
      x, 0.2, z
    );

    for (let i = 0; i < 4; i++) {

      const hojas = new THREE.Mesh(

        new THREE.SphereGeometry(
          0.22,
          10,
          10
        ),

        new THREE.MeshStandardMaterial({
          color: i % 2 === 0
            ? '#536d3c'
            : '#718c50'
        })

      );

      hojas.position.set(
        x - 0.5 + i * 0.33,
        0.55,
        z
      );

      hojas.scale.y = 1.4;

      this.mobiliario.add(hojas);

    }

  }

  // =========================================
  // ILUMINACIÓN DECORATIVA
  // =========================================

  private crearLuzDecorativa(
    x: number,
    y: number,
    z: number
  ): void {

    const foco = new THREE.Mesh(

      new THREE.SphereGeometry(
        0.12,
        12,
        12
      ),

      new THREE.MeshStandardMaterial({
        color: '#fff1cc',
        emissive: '#ffcb75',
        emissiveIntensity: 2
      })

    );

    foco.position.set(x, y, z);

    this.mobiliario.add(foco);

    this.agregarCaja(
      0.025, 0.3, 0.025,
      '#403b33',
      x, y + 0.22, z
    );

  }

  // =========================================
  // OBJETOS RECTANGULARES
  // =========================================

  private crearCaja(
    ancho: number,
    alto: number,
    profundidad: number,
    color: string
  ): THREE.Mesh {

    const objeto = new THREE.Mesh(

      new THREE.BoxGeometry(
        ancho,
        alto,
        profundidad
      ),

      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.8
      })

    );

    objeto.castShadow = true;
    objeto.receiveShadow = true;

    return objeto;

  }

  private agregarCaja(
    ancho: number,
    alto: number,
    profundidad: number,
    color: string,
    x: number,
    y: number,
    z: number
  ): THREE.Mesh {

    const caja = this.crearCaja(
      ancho,
      alto,
      profundidad,
      color
    );

    caja.position.set(x, y, z);

    this.mobiliario.add(caja);

    return caja;

  }

  // =========================================
  // LETRERO
  // =========================================

  private crearLetrero(
    texto: string,
    x: number,
    y: number,
    z: number
  ): void {

    const canvas = document.createElement('canvas');

    canvas.width = 512;
    canvas.height = 128;

    const contexto = canvas.getContext('2d');

    if (!contexto) return;

    contexto.fillStyle = '#494c39';

    contexto.fillRect(0, 0, 512, 128);

    contexto.font = '48px Georgia';

    contexto.fillStyle = '#e8d5a8';

    contexto.textAlign = 'center';

    contexto.textBaseline = 'middle';

    contexto.fillText(texto, 256, 64);

    const textura = new THREE.CanvasTexture(canvas);

    textura.colorSpace = THREE.SRGBColorSpace;

    const letrero = new THREE.Mesh(

      new THREE.PlaneGeometry(3, 0.75),

      new THREE.MeshBasicMaterial({
        map: textura
      })

    );

    letrero.position.set(x, y, z);

    this.mobiliario.add(letrero);

  }

  // =========================================
  // ETIQUETAS DE MESAS
  // =========================================

  private crearEtiqueta(
    titulo: string,
    subtitulo: string
  ): THREE.Sprite {

    const canvas = document.createElement('canvas');

    canvas.width = 320;
    canvas.height = 140;

    const contexto = canvas.getContext('2d')!;

    contexto.fillStyle = '#ffffff';

    contexto.fillRect(0, 0, 320, 140);

    contexto.strokeStyle = '#a18a58';

    contexto.lineWidth = 6;

    contexto.strokeRect(3, 3, 314, 134);

    contexto.textAlign = 'center';

    contexto.textBaseline = 'middle';

    contexto.fillStyle = '#292b23';

    contexto.font = 'bold 38px Arial';

    contexto.fillText(titulo, 160, 47);

    contexto.fillStyle = '#69704c';

    contexto.font = '26px Arial';

    contexto.fillText(subtitulo, 160, 100);

    const textura = new THREE.CanvasTexture(canvas);

    textura.colorSpace = THREE.SRGBColorSpace;

    const material = new THREE.SpriteMaterial({
      map: textura,
      transparent: true,
      depthTest: true
    });

    const sprite = new THREE.Sprite(material);

    sprite.scale.set(1.8, 0.79, 1);

    return sprite;

  }

  // =========================================
  // COLORES DE DISPONIBILIDAD
  // =========================================

  private obtenerColorMesa(mesa: Mesa): string {

    if (this.mesaSeleccionada?.id === mesa.id) {

      return '#d4ad55';

    }

    if (mesa.capacidad < this.personas) {

      return '#b0b0b0';

    }

    if (mesa.disponible) {

      return '#82976b';

    }

    return '#bd7777';

  }

  private actualizarColoresMesas(): void {

    this.objetosMesas.forEach(objeto => {

      const mesa = objeto.userData['mesa'] as Mesa;

      // Solo cambiar la superficie indicadora,
      // no la madera de la mesa.

      if (
        objeto.position.y > 0.9 &&
        objeto.material instanceof THREE.MeshStandardMaterial
      ) {

        objeto.material.color.set(
          this.obtenerColorMesa(mesa)
        );

      }

    });

  }

  // =========================================
  // SELECCIÓN TÁCTIL
  // =========================================

  private pointerDown = (
    evento: PointerEvent
  ): void => {

    this.punteros.add(evento.pointerId);

    if (this.punteros.size > 1) {

      this.gestoMultiple = true;

    }

    this.inicioX = evento.clientX;
    this.inicioY = evento.clientY;

  };

  private pointerUp = (
    evento: PointerEvent
  ): void => {

    this.punteros.delete(evento.pointerId);

    if (this.gestoMultiple) {

      if (this.punteros.size === 0) {

        this.gestoMultiple = false;

      }

      return;

    }

    const distancia = Math.hypot(
      evento.clientX - this.inicioX,
      evento.clientY - this.inicioY
    );

    // NO SELECCIONAR MESA AL GIRAR

    if (distancia > 8) return;

    const rect =
      this.renderer.domElement.getBoundingClientRect();

    if (!rect.width || !rect.height) return;

    this.puntero.x =
      ((evento.clientX - rect.left) /
        rect.width) * 2 - 1;

    this.puntero.y =
      -((evento.clientY - rect.top) /
        rect.height) * 2 + 1;

    this.raycaster.setFromCamera(
      this.puntero,
      this.camara
    );

    const resultados =
      this.raycaster.intersectObjects(
        this.objetosMesas
      );

    if (resultados.length === 0) return;

    const mesa =
      resultados[0].object.userData['mesa'] as Mesa;

    if (
      mesa.disponible &&
      mesa.capacidad >= this.personas
    ) {

      this.zona.run(() => {

        this.mesaElegida.emit(mesa);

        this.cdr.markForCheck();

      });

    }

  };

  private pointerCancel = (
    evento: PointerEvent
  ): void => {

    this.punteros.delete(evento.pointerId);

    if (this.punteros.size === 0) {

      this.gestoMultiple = false;

    }

  };

  private contextoPerdido = (
    evento: Event
  ): void => {

    evento.preventDefault();

    cancelAnimationFrame(this.animacion);

    this.zona.run(() => {

      this.error3d =
        'Se perdió la conexión gráfica. ' +
        'Utiliza la lista de mesas o vuelve a seleccionar el salón.';

      this.cdr.markForCheck();

    });

  };

  // =========================================
  // CONTROLES DE CÁMARA
  // =========================================

  alternarRotacion(): void {

    if (!this.controles || this.error3d) return;

    this.rotacionAutomatica =
      !this.rotacionAutomatica;

    this.controles.autoRotate =
      this.rotacionAutomatica;

  }

  reiniciarVista(): void {

    if (!this.camara || !this.controles) return;

    this.rotacionAutomatica = false;

    this.controles.autoRotate = false;

    this.controles.target.set(0, 0.5, 0);

    const distancia = this.distanciaInicial();

    this.camara.position.set(
      distancia * 0.55,
      distancia * 0.55,
      distancia * 0.65
    );

    this.controles.update();

  }

  private distanciaInicial(): number {

    const radio = Math.hypot(
      this.anchoSalon / 2,
      this.profundidadSalon / 2,
      2
    );

    const vertical =
      THREE.MathUtils.degToRad(this.camara.fov);

    const horizontal = 2 * Math.atan(
      Math.tan(vertical / 2) *
      Math.max(this.camara.aspect, 0.1)
    );

    const angulo = Math.min(
      vertical,
      horizontal
    );

    return Math.min(
      44,
      radio / Math.sin(angulo / 2) * 1.1
    );

  }

  acercar(): void {

    this.cambiarZoom(0.85);

  }

  alejar(): void {

    this.cambiarZoom(1.15);

  }

  private cambiarZoom(factor: number): void {

    if (
      !this.camara ||
      !this.controles ||
      this.error3d
    ) return;

    const direccion = this.camara.position
      .clone()
      .sub(this.controles.target);

    const distancia = THREE.MathUtils.clamp(
      direccion.length() * factor,
      this.controles.minDistance,
      this.controles.maxDistance
    );

    direccion.setLength(distancia);

    this.camara.position.copy(
      this.controles.target.clone().add(direccion)
    );

    this.controles.update();

  }

  // =========================================
  // RESPONSIVE
  // =========================================

  private redimensionar(): void {

    if (!this.renderer || !this.camara) return;

    const elemento = this.contenedor.nativeElement;

    const ancho = elemento.clientWidth;
    const alto = elemento.clientHeight;

    if (!ancho || !alto) return;

    this.camara.aspect = ancho / alto;

    this.camara.updateProjectionMatrix();

    this.renderer.setSize(ancho, alto);

  }

  // =========================================
  // ANIMACIÓN
  // =========================================

  private animar = (): void => {

    if (this.destruido || this.error3d) return;

    this.animacion =
      requestAnimationFrame(this.animar);

    this.controles.update();

    this.renderer.render(
      this.escena,
      this.camara
    );

  };

  // =========================================
  // LIBERAR RECURSOS
  // =========================================

  private liberarObjetos(
    grupo: THREE.Object3D
  ): void {

    grupo.traverse(objeto => {

      if (objeto instanceof THREE.Mesh) {

        objeto.geometry.dispose();

        const materiales = Array.isArray(
          objeto.material
        )
          ? objeto.material
          : [objeto.material];

        materiales.forEach(material => {

          if (
            material instanceof THREE.MeshBasicMaterial ||
            material instanceof THREE.MeshStandardMaterial
          ) {

            material.map?.dispose();

          }

          material.dispose();

        });

      }

      if (objeto instanceof THREE.Sprite) {

        objeto.material.map?.dispose();

        objeto.material.dispose();

      }

    });

  }

  // =========================================
  // DESTRUIR COMPONENTE
  // =========================================

  ngOnDestroy(): void {

    this.destruido = true;

    cancelAnimationFrame(this.animacion);

    this.observador?.disconnect();

    this.controles?.dispose();

    this.liberarObjetos(this.mobiliario);

    if (this.renderer) {

      const canvas = this.renderer.domElement;

      canvas.removeEventListener(
        'pointerdown',
        this.pointerDown
      );

      canvas.removeEventListener(
        'pointerup',
        this.pointerUp
      );

      canvas.removeEventListener(
        'pointercancel',
        this.pointerCancel
      );

      canvas.removeEventListener(
        'webglcontextlost',
        this.contextoPerdido
      );

      this.renderer.dispose();

      this.renderer.forceContextLoss();

      canvas.remove();

    }

  }

}