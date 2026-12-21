import { ChangeDetectorRef, Component, HostListener, inject, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Solicitud as SolicitudService } from '../../../services/solicitud';
import { UsuarioService } from '../../../services/usuario-service/usuario-service';
import { EspacioService } from '../../../services/espacio-service/espacio-service';
import { Comision, ComisionService } from '../../../services/comision-service/comision-service';
import { Evento, EventoService } from '../../../services/evento-service/evento-service';
import { Espacio } from '../../../models/espacio';
import { RecursoDisponible, RecursoService } from '../../../services/recurso-service/recurso-service';
import { ReservaModificable, ReservaService as ReservaApiService } from '../../../services/reserva.service';
import { Subject, debounceTime, Subscription } from 'rxjs';

interface RecursoSeleccionable extends RecursoDisponible {
  seleccionado: boolean;
  cantidadSolicitada: number;
}

@Component({
  selector: 'app-nueva',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './nueva.html',
  styleUrl: './nueva.css',
})
export class Nueva implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private solicitudService = inject(SolicitudService);
  private usuarioService = inject(UsuarioService);
  private espacioService = inject(EspacioService);
  private comisionService = inject(ComisionService);
  private eventoService = inject(EventoService);
  private recursoService = inject(RecursoService);
  private reservaApiService = inject(ReservaApiService);

  form!: FormGroup;
  espacios: Espacio[] = [];
  comisiones: Comision[] = [];
  comisionesFiltradas: Comision[] = [];
  comisionSeleccionadaBuscada: Comision | null = null;
  comisionTexto = '';
  mostrarOpcionesComisiones = false;
  espaciosFiltradosBusqueda: Espacio[] = [];
  espacioSeleccionadoBuscado: Espacio | null = null;
  espacioTexto = '';
  mostrarOpcionesEspacios = false;
  eventos: Evento[] = [];
  reservasModificables: ReservaModificable[] = [];
  recursosDisponibles: RecursoSeleccionable[] = [];
  disponibilidadConsultada = false;
  cargandoRecursos = false;
  cargandoReservas = false;
  cargandoEventos = false;
  errorRecursos: string | null = null;
  errorEventos: string | null = null;
  private consultaDisponibilidadId = 0;
  fechaMinima = '';
  fechaFinMinima = '';
  private fechaMinimaNueva = '';
  private fechaFinMinimaNueva = '';
  loading = false;
  mensaje: string | null = null;
  error: string | null = null;
  reservaInicialNoDisponible = false;
  private readonly disponibilidadSubject = new Subject<void>();
  private disponibilidadSubscription?: Subscription;

  ngOnInit() {
    const hoy = new Date();
    this.fechaMinima = this.toDateInputValue(hoy);
    this.fechaMinimaNueva = this.fechaMinima;
    this.fechaFinMinima = this.fechaMinima;
    this.fechaFinMinimaNueva = this.fechaFinMinima;

    this.form = this.fb.group({
      reserva_original_id: [null],
      tipo_reserva: ['COMISION'],
      comentario_profesor: [''],
      dia_semana: ['LUNES', [Validators.required]],
      fecha_inicio: ['', [Validators.required, this.fechaNoAnteriorAHoy]],
      fecha_fin: ['', [Validators.required, this.fechaPosteriorAHoy]],
      hora_inicio: ['', [Validators.required, this.horarioLaboralValido]],
      hora_fin: ['', [Validators.required, this.horarioLaboralValido]],
      nuevo_espacio_id: [null, [Validators.required]],
      comision_id: [null, [Validators.required]],
      evento_id: [{ value: null, disabled: true }, [Validators.required]]
    }, {
      validators: [this.rangoFechasValido, this.rangoHorasValido, this.diaSemanaIncluidoEnRango],
    });

    this.disponibilidadSubscription = this.disponibilidadSubject
      .pipe(debounceTime(350))
      .subscribe(() => this.cargarRecursosDisponibles());

    this.usuarioService.me().subscribe({
      next: () => {
        this.cargarEspacios();
        this.cargarComisionesDelProfesor();
        this.cargarEventosDelOrganizador();
        this.cargarReservasModificables();
      },
      error: () => this.router.navigate(['/login']),
    });
  }

  get nombreMateriaSeleccionada(): string {
    const comisionId = Number(this.form?.get('comision_id')?.value);
    return this.comisiones.find((comision) => comision.id === comisionId)?.materiaNombre ?? '';
  }

  get comisionSeleccionada(): Comision | undefined {
    const comisionId = Number(this.form?.get('comision_id')?.value);
    return this.comisiones.find((comision) => comision.id === comisionId);
  }

  get eventoSeleccionado(): Evento | undefined {
    const eventoId = Number(this.form?.get('evento_id')?.value);
    return this.eventos.find((evento) => evento.id === eventoId);
  }

  get espacioSeleccionado(): Espacio | undefined {
    const espacioId = Number(this.form?.get('nuevo_espacio_id')?.value);
    return this.espacios.find((espacio) => espacio.id === espacioId);
  }

  get espaciosFiltrados(): Espacio[] {
    const tipo = this.form?.get('tipo_reserva')?.value;
    const cantidadRequerida = tipo === 'COMISION'
      ? this.comisionSeleccionada?.cantidadEstudiantes
      : tipo === 'EVENTO'
        ? this.eventoSeleccionado?.participantesMaximos
        : undefined;

    if (cantidadRequerida == null) {
      return [];
    }

    return this.espacios.filter(
      (espacio) => espacio.capacidad >= cantidadRequerida
    );
  }

  get nombreEventoSeleccionado(): string {
    const eventoId = Number(this.form?.get('evento_id')?.value);
    return this.eventos.find((evento) => evento.id === eventoId)?.nombre
      ?? this.reservaOriginalSeleccionada()?.nombreEvento
      ?? '';
  }

  get errorEspacioReservado(): boolean {
    return this.error === 'El espacio ya está reservado en el día y horario solicitado.';
  }

  private readonly fechaNoAnteriorAHoy: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
    control.value && control.value < this.fechaMinima ? { fechaAnteriorAHoy: true } : null;

  private readonly fechaPosteriorAHoy: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
    control.value && control.value < this.fechaMinimaNueva ? { fechaAnteriorAHoy: true } : null;

  private readonly rangoFechasValido: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
    const fechaInicio = control.get('fecha_inicio')?.value;
    const fechaFin = control.get('fecha_fin')?.value;
    return fechaInicio && fechaFin && fechaInicio > fechaFin ? { rangoFechasInvalido: true } : null;
  };

  private readonly diaSemanaIncluidoEnRango: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
    const fechaInicio = control.get('fecha_inicio')?.value;
    const fechaFin = control.get('fecha_fin')?.value;
    const diaSemana = control.get('dia_semana')?.value;
    if (!fechaInicio || !fechaFin || !diaSemana || fechaInicio > fechaFin) return null;

    const diasSemana: Record<string, number> = {
      DOMINGO: 0,
      LUNES: 1,
      MARTES: 2,
      MIERCOLES: 3,
      JUEVES: 4,
      VIERNES: 5,
      SABADO: 6,
    };
    const inicioUTC = Date.parse(`${fechaInicio}T00:00:00Z`);
    const finUTC = Date.parse(`${fechaFin}T00:00:00Z`);
    const duracionDias = (finUTC - inicioUTC) / 86_400_000;
    const diaInicio = new Date(inicioUTC).getUTCDay();
    const diasHastaDiaElegido = (diasSemana[diaSemana] - diaInicio + 7) % 7;

    return diasHastaDiaElegido <= duracionDias ? null : { diaSemanaFueraDeRango: true };
  };

  private readonly rangoHorasValido: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
    const horaInicio = control.get('hora_inicio')?.value;
    const horaFin = control.get('hora_fin')?.value;
    return horaInicio && horaFin && horaInicio >= horaFin ? { rangoHorasInvalido: true } : null;
  };

  private readonly horarioLaboralValido: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
    control.value && (control.value < '07:00' || control.value > '22:00')
      ? { horarioFueraDeRango: true }
      : null;

  private toDateInputValue(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private sumarDias(fecha: string, dias: number): string {
    const [year, month, day] = fecha.split('-').map(Number);
    return this.toDateInputValue(new Date(year, month - 1, day + dias));
  }

  private maxFecha(...fechas: string[]): string {
    return fechas.reduce((mayor, fecha) => fecha > mayor ? fecha : mayor);
  }

  actualizarFechaFinMinima(): void {
    const fechaInicio = this.form.get('fecha_inicio')?.value;
    this.fechaFinMinima = fechaInicio
      ? this.maxFecha(this.fechaFinMinimaNueva, fechaInicio)
      : this.fechaFinMinimaNueva;
  }

  onReservaOriginalChange(): void {
    const reserva = this.reservaOriginalSeleccionada();
    this.recursosDisponibles = [];
    this.disponibilidadConsultada = false;
    this.errorRecursos = null;

    if (!reserva) {
      this.form.get('tipo_reserva')?.enable();
      this.cambiarTipoReserva('COMISION');
      this.fechaMinima = this.fechaMinimaNueva;
      this.fechaFinMinima = this.fechaFinMinimaNueva;
      this.form.patchValue({
        nuevo_espacio_id: null,
        comision_id: null,
        dia_semana: 'LUNES',
        fecha_inicio: '',
        fecha_fin: '',
        hora_inicio: '',
        hora_fin: '',
      });
      this.comisionSeleccionadaBuscada = null;
      this.comisionTexto = '';
      this.espacioSeleccionadoBuscado = null;
      this.espacioTexto = '';
      this.programarConsultaRecursos();
      return;
    }

    const tipoReserva = reserva.eventoId != null ? 'EVENTO' : 'COMISION';
    this.cambiarTipoReserva(tipoReserva);
    this.form.get('tipo_reserva')?.disable();
    if (tipoReserva === 'EVENTO') {
      this.form.get('evento_id')?.disable();
    }
    this.fechaMinima = this.fechaMinimaNueva;
    const fechaInicio = this.fechaMinima;
    const fechaInicioReserva = this.maxFecha(reserva.fechaInicio, fechaInicio);
    this.fechaFinMinima = this.maxFecha(
      this.fechaFinMinimaNueva,
      fechaInicioReserva
    );
    const fechaFin = this.maxFecha(reserva.fechaFin, this.fechaFinMinima);

    this.form.patchValue({
      nuevo_espacio_id: reserva.espacioId,
      comision_id: reserva.comisionId,
      evento_id: reserva.eventoId,
      dia_semana: reserva.diaSemana,
      fecha_inicio: fechaInicioReserva,
      fecha_fin: fechaFin,
      hora_inicio: reserva.horaInicio,
      hora_fin: reserva.horaFin,
    });
    this.sincronizarComisionSeleccionada();
    this.sincronizarEspacioSeleccionado();
    if (tipoReserva === 'EVENTO') {
      this.onEventoChange();
    } else {
      this.onComisionChange();
    }
    this.programarConsultaRecursos();
  }

  ngOnDestroy(): void {
    this.disponibilidadSubscription?.unsubscribe();
    this.disponibilidadSubject.complete();
  }

  @HostListener('document:click', ['$event'])
  cerrarBuscadoresAlHacerClicFuera(event: MouseEvent): void {
    if (!(event.target instanceof Element)) {
      return;
    }

    if (!event.target.closest('.buscador-comision')) {
      this.mostrarOpcionesComisiones = false;
      this.comisionesFiltradas = [];
    }

    if (!event.target.closest('.buscador-espacio')) {
      this.mostrarOpcionesEspacios = false;
      this.espaciosFiltradosBusqueda = [];
    }
  }

  programarConsultaRecursos(): void {
    this.consultaDisponibilidadId++;
    this.cargandoRecursos = true;
    this.disponibilidadSubject.next();
  }

  onTipoReservaChange(): void {
    const tipo = this.form.get('tipo_reserva')?.value === 'EVENTO' ? 'EVENTO' : 'COMISION';
    this.cambiarTipoReserva(tipo);
  }

  buscarComisiones(): void {
    const textoEscrito = this.comisionTexto;
    const texto = textoEscrito.trim().toLowerCase();

    if (
      this.comisionSeleccionadaBuscada &&
      textoEscrito !== this.obtenerTextoComision(this.comisionSeleccionadaBuscada)
    ) {
      this.comisionSeleccionadaBuscada = null;
      this.form.patchValue({ comision_id: null });
    }

    if (!texto) {
      this.comisionesFiltradas = [...this.comisiones];
      this.mostrarOpcionesComisiones = this.comisionesFiltradas.length > 0;
      return;
    }

    this.comisionesFiltradas = this.comisiones
      .filter((comision) => {
        const nombre = comision.nombre?.toLowerCase() ?? '';
        return nombre.includes(texto);
      })
      .slice(0, 8);

    this.mostrarOpcionesComisiones = this.comisionesFiltradas.length > 0;
  }

  abrirComisiones(): void {
    this.comisionSeleccionadaBuscada = null;
    this.comisionTexto = '';
    this.form.patchValue({ comision_id: null });
    this.comisionesFiltradas = [...this.comisiones];
    this.mostrarOpcionesComisiones = this.comisionesFiltradas.length > 0;
  }

  seleccionarComision(comision: Comision): void {
    this.comisionSeleccionadaBuscada = comision;
    this.comisionTexto = this.obtenerTextoComision(comision);
    this.form.patchValue({ comision_id: comision.id });
    this.form.get('comision_id')?.markAsDirty();
    this.form.get('comision_id')?.markAsTouched();
    this.comisionesFiltradas = [];
    this.mostrarOpcionesComisiones = false;
    this.onComisionChange();
  }

  quitarComision(marcarTocado = true): void {
    this.comisionSeleccionadaBuscada = null;
    this.comisionTexto = '';
    this.comisionesFiltradas = [];
    this.mostrarOpcionesComisiones = false;
    this.form.patchValue({ nuevo_espacio_id: null });
    this.sincronizarEspacioSeleccionado();
    this.form.patchValue({ comision_id: null });
    if (marcarTocado) {
      this.form.get('comision_id')?.markAsDirty();
      this.form.get('comision_id')?.markAsTouched();
    }
  }

  buscarEspacios(): void {
    const textoEscrito = this.espacioTexto;
    const texto = textoEscrito.trim().toLowerCase();

    if (
      this.espacioSeleccionadoBuscado &&
      textoEscrito !== this.obtenerTextoEspacio(this.espacioSeleccionadoBuscado)
    ) {
      this.espacioSeleccionadoBuscado = null;
      this.form.patchValue({ nuevo_espacio_id: null });
    }

    if (!texto) {
      this.espaciosFiltradosBusqueda = [...this.espaciosFiltrados];
      this.mostrarOpcionesEspacios = this.espaciosFiltradosBusqueda.length > 0;
      return;
    }

    this.espaciosFiltradosBusqueda = this.espaciosFiltrados
      .filter((espacio) => {
        const nombre = espacio.nombre?.toLowerCase() ?? '';
        return nombre.includes(texto);
      })
      .slice(0, 8);

    this.mostrarOpcionesEspacios = this.espaciosFiltradosBusqueda.length > 0;
  }

  abrirEspacios(): void {
    this.espacioSeleccionadoBuscado = null;
    this.espacioTexto = '';
    this.form.patchValue({ nuevo_espacio_id: null });
    this.espaciosFiltradosBusqueda = [...this.espaciosFiltrados];
    this.mostrarOpcionesEspacios = this.espaciosFiltradosBusqueda.length > 0;
  }

  seleccionarEspacio(espacio: Espacio): void {
    this.espacioSeleccionadoBuscado = espacio;
    this.espacioTexto = this.obtenerTextoEspacio(espacio);
    this.form.patchValue({ nuevo_espacio_id: espacio.id });
    this.form.get('nuevo_espacio_id')?.markAsDirty();
    this.form.get('nuevo_espacio_id')?.markAsTouched();
    this.espaciosFiltradosBusqueda = [];
    this.mostrarOpcionesEspacios = false;
    this.programarConsultaRecursos();
  }

  quitarEspacio(marcarTocado = true): void {
    this.espacioSeleccionadoBuscado = null;
    this.espacioTexto = '';
    this.espaciosFiltradosBusqueda = [];
    this.mostrarOpcionesEspacios = false;
    this.form.patchValue({ nuevo_espacio_id: null });
    if (marcarTocado) {
      this.form.get('nuevo_espacio_id')?.markAsDirty();
      this.form.get('nuevo_espacio_id')?.markAsTouched();
    }
    this.programarConsultaRecursos();
  }

  private obtenerTextoComision(comision: Comision): string {
    return comision.nombre;
  }

  private obtenerTextoEspacio(espacio: Espacio): string {
    return espacio.nombre;
  }

  private sincronizarComisionSeleccionada(): void {
    const id = Number(this.form.get('comision_id')?.value);
    const comision = this.comisiones.find((item) => item.id === id) ?? null;
    this.comisionSeleccionadaBuscada = comision;
    this.comisionTexto = comision ? this.obtenerTextoComision(comision) : '';
  }

  private sincronizarEspacioSeleccionado(): void {
    const id = Number(this.form.get('nuevo_espacio_id')?.value);
    const espacio = this.espacios.find((item) => item.id === id) ?? null;
    this.espacioSeleccionadoBuscado = espacio;
    this.espacioTexto = espacio ? this.obtenerTextoEspacio(espacio) : '';
  }

  onComisionChange(): void {
    const espacioId = Number(this.form.get('nuevo_espacio_id')?.value);
    const comision = this.comisionSeleccionada;
    const espacio = this.espacios.find((item) => item.id === espacioId);

    if (comision && espacio && espacio.capacidad < comision.cantidadEstudiantes) {
      this.form.patchValue({ nuevo_espacio_id: null });
      this.sincronizarEspacioSeleccionado();
    }
  }

  onEventoChange(): void {
    const espacioId = Number(this.form.get('nuevo_espacio_id')?.value);
    const evento = this.eventoSeleccionado;
    const espacio = this.espacios.find((item) => item.id === espacioId);

    if (evento && espacio && espacio.capacidad < evento.participantesMaximos) {
      this.form.patchValue({ nuevo_espacio_id: null });
      this.sincronizarEspacioSeleccionado();
    }
  }

  private validarEspacioCompatible(): boolean {
    const tipo = this.form.get('tipo_reserva')?.value;
    const espacio = this.espacioSeleccionado;
    if (!espacio) return true;

    if (tipo === 'COMISION') {
      const comision = this.comisionSeleccionada;
      if (comision && espacio.capacidad < comision.cantidadEstudiantes) {
        this.error = `La comisión tiene ${comision.cantidadEstudiantes} alumnos y el espacio admite ${espacio.capacidad}. Elegí un espacio compatible.`;
        return false;
      }
    }

    if (tipo === 'EVENTO') {
      const evento = this.eventoSeleccionado;
      if (evento && espacio.capacidad < evento.participantesMaximos) {
        this.error = `El evento tiene ${evento.participantesMaximos} participantes y el espacio admite ${espacio.capacidad}. Elegí un espacio compatible.`;
        return false;
      }
    }

    return true;
  }

  private cambiarTipoReserva(tipo: 'COMISION' | 'EVENTO'): void {
    const comision = this.form.get('comision_id');
    const evento = this.form.get('evento_id');
    this.form.patchValue({
      tipo_reserva: tipo,
      comision_id: tipo === 'COMISION' ? comision?.value : null,
      evento_id: tipo === 'EVENTO' ? evento?.value : null,
    });

    if (tipo === 'EVENTO') {
      comision?.clearValidators();
      comision?.disable();
      evento?.setValidators([Validators.required]);
      evento?.enable();
      this.onEventoChange();
    } else {
      evento?.clearValidators();
      evento?.disable();
      comision?.setValidators([Validators.required]);
      comision?.enable();
      this.onComisionChange();
    }

    comision?.updateValueAndValidity();
    evento?.updateValueAndValidity();
  }

  private reservaOriginalSeleccionada(): ReservaModificable | null {
    const id = this.form.get('reserva_original_id')?.value;
    if (id == null || String(id).trim() === '') return null;
    return this.reservasModificables.find((reserva) => reserva.id === Number(id)) ?? null;
  }

  etiquetaReserva(reserva: ReservaModificable): string {
    const entidad = reserva.nombreEvento ?? reserva.nombreComision ?? 'Reserva';
    return `${entidad} — ${reserva.nombreEspacio}, ${reserva.diaSemana} `
      + `${reserva.horaInicio}-${reserva.horaFin} (${reserva.fechaInicio} - ${reserva.fechaFin})`;
  }

  cargarRecursosDisponibles(): void {
    const { fecha_inicio, fecha_fin, dia_semana, hora_inicio, hora_fin } = this.form.getRawValue();
    if (!fecha_inicio || !fecha_fin || !dia_semana || !hora_inicio || !hora_fin
      || fecha_inicio > fecha_fin || hora_inicio >= hora_fin || this.form.hasError('diaSemanaFueraDeRango')) {
      this.consultaDisponibilidadId++;
      this.recursosDisponibles = [];
      this.disponibilidadConsultada = false;
      this.cargandoRecursos = false;
      this.errorRecursos = null;
      return;
    }

    const consultaId = ++this.consultaDisponibilidadId;
    this.cargandoRecursos = true;
    this.disponibilidadConsultada = true;
    this.errorRecursos = null;
    const reservaOriginalId = this.form.get('reserva_original_id')?.value;
    const reservaOriginal = this.reservaOriginalSeleccionada();
    this.recursoService.getDisponibles(
      fecha_inicio,
      fecha_fin,
      dia_semana,
      hora_inicio,
      hora_fin,
      reservaOriginalId == null ? undefined : Number(reservaOriginalId)
    ).subscribe({
      next: (recursos) => {
        if (consultaId !== this.consultaDisponibilidadId) return;
        const recursosOriginales = reservaOriginal?.recursos ?? [];
        this.recursosDisponibles = recursos
          .filter((recurso) => recurso.available > 0
            || recursosOriginales.some((original) => original.recursoId === recurso.id))
          .map((recurso) => {
            const anterior = this.recursosDisponibles.find((seleccionado) => seleccionado.id === recurso.id);
            const recursoOriginal = recursosOriginales.find(
              (seleccionado) => seleccionado.recursoId === recurso.id
            );
            return {
              ...recurso,
              seleccionado: anterior?.seleccionado ?? Boolean(recursoOriginal),
              cantidadSolicitada: anterior
                ? Math.min(anterior.cantidadSolicitada, recurso.available)
                : recursoOriginal?.cantidad ?? 1,
            };
          });
        this.cargandoRecursos = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        if (consultaId !== this.consultaDisponibilidadId) return;
        this.recursosDisponibles = [];
        this.errorRecursos = this.mensajeError(err);
        this.cargandoRecursos = false;
        this.cdr.markForCheck();
      },
    });
  }

  seleccionarRecurso(recurso: RecursoSeleccionable, seleccionado: boolean): void {
    recurso.seleccionado = seleccionado;
  }

  actualizarCantidadRecurso(recurso: RecursoSeleccionable, cantidad: number): void {
    recurso.cantidadSolicitada = cantidad;
  }

  private cargarEspacios() {
    this.espacioService.getActivos().subscribe({
      next: (espacios) => {
        this.espacios = espacios;
        this.sincronizarEspacioSeleccionado();
      },
      error: () => {
        this.error = 'No se pudieron cargar los espacios. Intentá nuevamente más tarde.';
      },
    });
  }

  private cargarComisionesDelProfesor() {
    this.comisionService.getMisComisiones().subscribe({
      next: (comisiones) => {
        this.comisiones = comisiones;
        this.sincronizarComisionSeleccionada();
      },
      error: () => {
        this.error = 'No se pudieron cargar tus comisiones. Intentá nuevamente más tarde.';
      },
    });
  }

  private cargarEventosDelOrganizador(): void {
    this.cargandoEventos = true;
    this.errorEventos = null;
    this.eventoService.obtenerMisEventos().subscribe({
      next: (eventos) => {
        this.eventos = eventos.filter((evento) => evento.activo);
        this.cargandoEventos = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.errorEventos = 'No se pudieron cargar tus eventos activos. Intentá nuevamente más tarde.';
        this.cargandoEventos = false;
        this.cdr.markForCheck();
      },
    });
  }

  private cargarReservasModificables(): void {
    this.cargandoReservas = true;
    this.reservaApiService.getMisReservasModificables().subscribe({
      next: (reservas) => {
        this.reservasModificables = reservas;
        this.cargandoReservas = false;
        const reservaId = this.route.snapshot.queryParamMap.get('reservaId');
        if (reservaId !== null) {
          const reserva = reservas.find((item) => String(item.id) === reservaId);
          if (!reserva) {
            this.reservaInicialNoDisponible = true;
            this.error = 'La reserva seleccionada ya no está disponible para modificar.';
          } else {
            this.form.patchValue({ reserva_original_id: reserva.id });
            this.onReservaOriginalChange();
          }
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.error = 'No se pudieron cargar tus reservas actuales o futuras.';
        this.cargandoReservas = false;
        this.cdr.markForCheck();
      },
    });
  }

  onSubmit() {
    this.mensaje = null;
    this.error = null;

    if (this.reservaInicialNoDisponible) {
      this.error = 'La reserva seleccionada ya no está disponible para modificar.';
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const form = this.form.getRawValue();
    if (!this.validarEspacioCompatible()) {
      return;
    }

    const seleccionInvalida = this.recursosDisponibles.some(
      (recurso) => recurso.seleccionado
        && (!Number.isInteger(recurso.cantidadSolicitada)
          || recurso.cantidadSolicitada < 1
          || recurso.cantidadSolicitada > recurso.available)
    );
    if (seleccionInvalida) {
      this.error = 'La cantidad solicitada de cada recurso debe estar dentro de su disponibilidad.';
      return;
    }

    const esEvento = form.tipo_reserva === 'EVENTO';
    const solicitud = {
      reservaOriginalId: form.reserva_original_id == null || String(form.reserva_original_id).trim() === ''
        ? null
        : Number(form.reserva_original_id),
      nuevoEspacioId: Number(form.nuevo_espacio_id),
      fechaInicio: form.fecha_inicio,
      fechaFin: form.fecha_fin,
      horaInicio: form.hora_inicio,
      horaFin: form.hora_fin,
      comentarioSolicitante: form.comentario_profesor?.trim() || null,
      comisionId: esEvento ? null : Number(form.comision_id),
      eventoId: esEvento ? Number(form.evento_id) : null,
      diaSemana: form.dia_semana,
      recursos: this.recursosDisponibles
        .filter((recurso) => recurso.seleccionado)
        .map((recurso) => ({
          recursoId: recurso.id,
          cantidad: Number(recurso.cantidadSolicitada),
        })),
    };
    this.loading = true;
    const enviarSolicitud = solicitud.reservaOriginalId == null
      ? this.solicitudService.createNuevaSolicitud(solicitud)
      : this.solicitudService.createModificacionSolicitud(solicitud);
    enviarSolicitud.subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/solicitud/mis-solicitudes']);
      },
      error: (err) => {
        this.loading = false;
        this.error = this.mensajeError(err);
      },
    });
  }

  private mensajeError(error: {
    error?: unknown;
    message?: string;
  }): string {
    const respuesta = error?.error;
    if (typeof respuesta === 'string' && respuesta.trim()) {
      return respuesta;
    }

    if (respuesta && typeof respuesta === 'object') {
      const datos = respuesta as Record<string, unknown>;
      const mensaje = datos['mensaje'] ?? datos['message'];
      if (typeof mensaje === 'string' && mensaje.trim()) {
        return mensaje;
      }

      const errores = Object.values(datos).filter(
        (valor): valor is string => typeof valor === 'string' && valor.trim().length > 0
      );
      if (errores.length > 0) {
        return errores.join(' ');
      }
    }

    return error?.message || 'No se pudo enviar la solicitud. Intentá nuevamente.';
  }

  cancelar() {
    this.router.navigate(['/dashboard']);
  }

  abrirAgendaPublica(): void {
    window.open(
      `${window.location.origin}/agenda`,
      '_blank',
      'noopener,noreferrer'
    );
  }
}
