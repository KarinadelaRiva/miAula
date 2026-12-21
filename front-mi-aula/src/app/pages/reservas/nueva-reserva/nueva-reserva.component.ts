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
  Validators
} from '@angular/forms';
import { Router } from '@angular/router';
import { Comision, ComisionService } from '../../../services/comision-service/comision-service';
import { Espacio } from '../../../models/espacio';
import { EspacioService } from '../../../services/espacio-service/espacio-service';
import { RecursoDisponible, RecursoService } from '../../../services/recurso-service/recurso-service';
import { Profesor } from '../../../models/usuario';
import { UsuarioService } from '../../../services/usuario-service/usuario-service';
import { ReservaDirectaCreateRequest, ReservaService } from '../../../services/reserva.service';
import { Evento, EventoService } from '../../../services/evento-service/evento-service';
import { Subject, debounceTime, Subscription } from 'rxjs';

interface RecursoSeleccionable extends RecursoDisponible {
  seleccionado: boolean;
  cantidadSolicitada: number;
}

@Component({
  selector: 'app-nueva-reserva',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './nueva-reserva.component.html',
  styleUrl: '../../solicitud/nueva/nueva.css'
})
export class NuevaReservaComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly router = inject(Router);
  private readonly comisionService = inject(ComisionService);
  private readonly espacioService = inject(EspacioService);
  private readonly recursoService = inject(RecursoService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly reservaService = inject(ReservaService);
  private readonly eventoService = inject(EventoService);

  form!: FormGroup;
  profesores: Profesor[] = [];
  comisiones: Comision[] = [];
  eventos: Evento[] = [];
  espacios: Espacio[] = [];
  profesoresFiltrados: Profesor[] = [];
  profesorSeleccionadoBuscado: Profesor | null = null;
  profesorTexto = '';
  mostrarOpcionesProfesores = false;
  espaciosFiltradosBusqueda: Espacio[] = [];
  espacioSeleccionadoBuscado: Espacio | null = null;
  espacioTexto = '';
  mostrarOpcionesEspacios = false;
  recursosDisponibles: RecursoSeleccionable[] = [];
  disponibilidadConsultada = false;
  cargandoRecursos = false;
  errorRecursos: string | null = null;
  private consultaDisponibilidadId = 0;
  loading = false;
  mostrarConfirmacion = false;
  error: string | null = null;
  mensajeExito = '';
  errorEventos: string | null = null;
  fechaMinima = '';
  fechaFinMinima = '';
  private fechaMinimaNueva = '';
  private fechaFinMinimaNueva = '';
  private readonly disponibilidadSubject = new Subject<void>();
  private disponibilidadSubscription?: Subscription;


  ngOnInit(): void {
    const hoy = new Date();
    this.fechaMinima = this.toDateInputValue(hoy);
    this.fechaMinimaNueva = this.fechaMinima;
    this.fechaFinMinima = this.fechaMinima;
    this.fechaFinMinimaNueva = this.fechaFinMinima;

    this.form = this.fb.group({
      tipo_reserva: ['COMISION', [Validators.required]],
      profesor_id: [null, [Validators.required]],
      comision_id: [null, [Validators.required]],
      evento_id: [{ value: null, disabled: true }, [Validators.required]],
      nuevo_espacio_id: [null, [Validators.required]],
      dia_semana: ['LUNES', [Validators.required]],
      fecha_inicio: ['', [Validators.required, this.fechaNoAnteriorAHoy]],
      fecha_fin: ['', [Validators.required, this.fechaPosteriorAHoy]],
      hora_inicio: ['', [Validators.required, this.horarioLaboralValido]],
      hora_fin: ['', [Validators.required, this.horarioLaboralValido]],
      comentario: ['', [Validators.maxLength(1000)]]
    }, {
      validators: [this.rangoFechasValido, this.rangoHorasValido, this.diaSemanaIncluidoEnRango]
    });

    this.disponibilidadSubscription = this.disponibilidadSubject
      .pipe(debounceTime(350))
      .subscribe(() => this.cargarRecursosDisponibles());

    this.onTipoReservaChange();
    this.cargarProfesores();
    this.cargarComisiones();
    this.cargarEventos();
    this.cargarEspacios();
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
      this.mostrarOpcionesProfesores = false;
      this.profesoresFiltrados = [];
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

  get comisionesDisponibles(): Comision[] {
    const profesorId = Number(this.form?.get('profesor_id')?.value);
    if (!profesorId) {
      return [];
    }

    return this.comisiones.filter(comision =>
      comision.activo === true
      && comision.materiaActiva === true
      && comision.carreraActiva === true
      && Number(comision.profesorId) === profesorId
    );
  }

  get nombreMateriaSeleccionada(): string {
    return this.comisionSeleccionada?.materiaNombre ?? '';
  }

  get nombreCarreraSeleccionada(): string {
    return this.comisionSeleccionada?.carreraNombre ?? '';
  }

  get comisionSeleccionada(): Comision | undefined {
    const comisionId = Number(this.form?.get('comision_id')?.value);
    return this.comisionesDisponibles.find(comision => comision.id === comisionId);
  }

  get espacioSeleccionado(): Espacio | undefined {
    const espacioId = Number(this.form?.get('nuevo_espacio_id')?.value);
    return this.espacios.find(espacio => espacio.id === espacioId);
  }

  get eventoSeleccionado(): Evento | undefined {
    const eventoId = Number(this.form?.get('evento_id')?.value);
    return this.eventos.find(evento => evento.id === eventoId);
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

    return this.espacios.filter(espacio =>
      espacio.capacidad >= cantidadRequerida
    );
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

  onProfesorChange(): void {
    this.form.patchValue({ comision_id: null });
    this.form.patchValue({ nuevo_espacio_id: null });
    this.sincronizarEspacioSeleccionado();
    this.limpiarEspacioIncompatible();
  }

  buscarProfesores(): void {
    const textoEscrito = this.profesorTexto;
    const texto = textoEscrito.trim().toLowerCase();

    if (
      this.profesorSeleccionadoBuscado &&
      textoEscrito !== this.obtenerTextoProfesor(this.profesorSeleccionadoBuscado)
    ) {
      this.profesorSeleccionadoBuscado = null;
      this.form.patchValue({ profesor_id: null, comision_id: null });
    }

    if (!texto) {
      this.profesoresFiltrados = [...this.profesores];
      this.mostrarOpcionesProfesores = this.profesoresFiltrados.length > 0;
      return;
    }

    this.profesoresFiltrados = this.profesores
      .filter(profesor => {
        const nombre = profesor.nombre?.toLowerCase() ?? '';
        const apellido = profesor.apellido?.toLowerCase() ?? '';
        const nombreCompleto = `${nombre} ${apellido}`;
        const apellidoNombre = `${apellido} ${nombre}`;
        const email = profesor.email?.toLowerCase() ?? '';

        return nombre.includes(texto)
          || apellido.includes(texto)
          || nombreCompleto.includes(texto)
          || apellidoNombre.includes(texto)
          || email.includes(texto);
      })
      .slice(0, 8);

    this.mostrarOpcionesProfesores = this.profesoresFiltrados.length > 0;
  }

  abrirProfesores(): void {
    this.profesorSeleccionadoBuscado = null;
    this.profesorTexto = '';
    this.form.patchValue({ profesor_id: null, comision_id: null });
    this.profesoresFiltrados = [...this.profesores];
    this.mostrarOpcionesProfesores = this.profesoresFiltrados.length > 0;
  }

  seleccionarProfesor(profesor: Profesor): void {
    this.profesorSeleccionadoBuscado = profesor;
    this.profesorTexto = this.obtenerTextoProfesor(profesor);
    this.form.patchValue({ profesor_id: profesor.id, comision_id: null });
    this.form.get('profesor_id')?.markAsDirty();
    this.form.get('profesor_id')?.markAsTouched();
    this.profesoresFiltrados = [];
    this.mostrarOpcionesProfesores = false;
  }

  quitarProfesor(marcarTocado = true): void {
    this.profesorSeleccionadoBuscado = null;
    this.profesorTexto = '';
    this.profesoresFiltrados = [];
    this.mostrarOpcionesProfesores = false;
    this.form.patchValue({ profesor_id: null, comision_id: null });
    if (marcarTocado) {
      this.form.get('profesor_id')?.markAsDirty();
      this.form.get('profesor_id')?.markAsTouched();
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
      .filter(espacio =>
        (espacio.nombre?.toLowerCase() ?? '').includes(texto)
      )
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

  private obtenerTextoProfesor(profesor: Profesor): string {
    return profesor.email
      ? `${profesor.apellido}, ${profesor.nombre} - ${profesor.email}`
      : `${profesor.nombre} ${profesor.apellido}`;
  }

  private obtenerTextoEspacio(espacio: Espacio): string {
    return espacio.nombre;
  }

  private sincronizarProfesorSeleccionado(): void {
    const id = Number(this.form.get('profesor_id')?.value);
    const profesor = this.profesores.find(item => item.id === id) ?? null;
    this.profesorSeleccionadoBuscado = profesor;
    this.profesorTexto = profesor ? this.obtenerTextoProfesor(profesor) : '';
  }

  private sincronizarEspacioSeleccionado(): void {
    const id = Number(this.form.get('nuevo_espacio_id')?.value);
    const espacio = this.espacios.find(item => item.id === id) ?? null;
    this.espacioSeleccionadoBuscado = espacio;
    this.espacioTexto = espacio ? this.obtenerTextoEspacio(espacio) : '';
  }

  onComisionChange(): void {
    this.limpiarEspacioIncompatible();
  }

  onEventoChange(): void {
    this.limpiarEspacioIncompatible();
  }

  onTipoReservaChange(): void {
    const esReservaDeEvento = this.form.get('tipo_reserva')?.value === 'EVENTO';
    const profesorControl = this.form.get('profesor_id');
    const comisionControl = this.form.get('comision_id');
    const eventoControl = this.form.get('evento_id');

    if (esReservaDeEvento) {
      profesorControl?.reset(null);
      comisionControl?.reset(null);
      this.profesorSeleccionadoBuscado = null;
      this.profesorTexto = '';
      this.espacioSeleccionadoBuscado = null;
      this.espacioTexto = '';
      profesorControl?.disable();
      comisionControl?.disable();
      eventoControl?.enable();
      this.limpiarEspacioIncompatible();
      return;
    }

    eventoControl?.reset(null);
    eventoControl?.disable();
    profesorControl?.enable();
    comisionControl?.enable();
    this.limpiarEspacioIncompatible();
  }

  private limpiarEspacioIncompatible(): void {
    const espacioId = Number(this.form.get('nuevo_espacio_id')?.value);
    const espacio = this.espacios.find(item => item.id === espacioId);

    if (espacio && !this.espaciosFiltrados.some(item => item.id === espacio.id)) {
      this.form.patchValue({ nuevo_espacio_id: null });
      this.sincronizarEspacioSeleccionado();
    } else {
      this.sincronizarEspacioSeleccionado();
    }
  }

  private cargarProfesores(): void {
    this.usuarioService.getProfesores().subscribe({
      next: profesores => {
        this.profesores = profesores;
        this.sincronizarProfesorSeleccionado();
        this.cdr.markForCheck();
      },
      error: () => {
        this.error = 'No se pudieron cargar los profesores. Intentá nuevamente más tarde.';
        this.cdr.markForCheck();
      }
    });
  }

  private cargarComisiones(): void {
    this.comisionService.getActivas().subscribe({
      next: comisiones => {
        this.comisiones = comisiones;
        if (this.form.get('profesor_id')?.value) {
          this.onProfesorChange();
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.error = 'No se pudieron cargar las comisiones. Intentá nuevamente más tarde.';
        this.cdr.markForCheck();
      }
    });
  }

  private cargarEventos(): void {
    this.eventoService.obtenerActivos().subscribe({
      next: eventos => {
        this.eventos = eventos;
        this.cdr.markForCheck();
      },
      error: () => {
        this.errorEventos = 'No se pudieron cargar los eventos activos.';
        this.cdr.markForCheck();
      }
    });
  }

  private cargarEspacios(): void {
    this.espacioService.getActivos().subscribe({
      next: espacios => {
        this.espacios = espacios;
        this.sincronizarEspacioSeleccionado();
        this.cdr.markForCheck();
      },
      error: () => {
        this.error = 'No se pudieron cargar los espacios. Intentá nuevamente más tarde.';
        this.cdr.markForCheck();
      }
    });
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
    this.recursoService.getDisponibles(fecha_inicio, fecha_fin, dia_semana, hora_inicio, hora_fin).subscribe({
      next: recursos => {
        if (consultaId !== this.consultaDisponibilidadId) return;
        this.recursosDisponibles = recursos
          .filter(recurso => recurso.available > 0)
          .map(recurso => {
            const anterior = this.recursosDisponibles.find(seleccionado => seleccionado.id === recurso.id);
            return {
              ...recurso,
              seleccionado: anterior?.seleccionado ?? false,
              cantidadSolicitada: anterior
                ? Math.min(anterior.cantidadSolicitada, recurso.available)
                : 1
            };
          });
        this.cargandoRecursos = false;
      },
      error: err => {
        if (consultaId !== this.consultaDisponibilidadId) return;
        this.recursosDisponibles = [];
        this.errorRecursos = this.mensajeError(err);
        this.cargandoRecursos = false;
      }
    });
  }

  seleccionarRecurso(recurso: RecursoSeleccionable, seleccionado: boolean): void {
    recurso.seleccionado = seleccionado;
  }

  actualizarCantidadRecurso(recurso: RecursoSeleccionable, cantidad: number): void {
    recurso.cantidadSolicitada = cantidad;
  }

  onSubmit(): void {
    this.error = null;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const seleccionInvalida = this.recursosDisponibles.some(recurso =>
      recurso.seleccionado
      && (!Number.isInteger(recurso.cantidadSolicitada)
        || recurso.cantidadSolicitada < 1
        || recurso.cantidadSolicitada > recurso.available)
    );
    if (seleccionInvalida) {
      this.error = 'La cantidad solicitada de cada recurso debe estar dentro de su disponibilidad.';
      return;
    }

    this.mostrarConfirmacion = true;
    this.cdr.detectChanges();
  }

  cancelarConfirmacion(): void {
    if (!this.loading) {
      this.mostrarConfirmacion = false;
    }
  }

  confirmarCreacion(): void {
    if (this.loading || this.form.invalid) {
      return;
    }

    const form = this.form.getRawValue();
    const esReservaDeEvento = form.tipo_reserva === 'EVENTO';
    const reserva: ReservaDirectaCreateRequest = {
      profesorId: esReservaDeEvento ? null : Number(form.profesor_id),
      eventoId: esReservaDeEvento ? Number(form.evento_id) : null,
      comisionId: esReservaDeEvento ? null : Number(form.comision_id),
      espacioId: Number(form.nuevo_espacio_id),
      diaSemana: form.dia_semana,
      fechaInicio: form.fecha_inicio,
      fechaFin: form.fecha_fin,
      horaInicio: form.hora_inicio,
      horaFin: form.hora_fin,
      comentario: form.comentario?.trim() || null,
      recursos: this.recursosDisponibles
        .filter(recurso => recurso.seleccionado)
        .map(recurso => ({
          recursoId: recurso.id,
          cantidad: Number(recurso.cantidadSolicitada)
        }))
    };
    this.loading = true;

    this.reservaService.crearReservaDirecta(reserva).subscribe({
      next: () => {
        this.mostrarConfirmacion = false;
        this.mensajeExito = 'Reserva creada correctamente.';
        this.cdr.detectChanges();

        document.getElementById('mensaje-exito-reserva')
          ?.scrollIntoView({block: 'nearest'});

        setTimeout(() => {
          this.loading = false;
          this.router.navigate(['/reservas-todas']);
        }, 2000);
      },

      error: err => {
        this.loading = false;
        this.mostrarConfirmacion = false;
        this.error = this.mensajeError(err);
        this.cdr.markForCheck();
      }
    });
  }
  private mensajeError(error: { error?: unknown; message?: string; statusText?: string }): string {
    const respuesta = error?.error;
    if (typeof respuesta === 'string' && respuesta.trim()) {
      return respuesta;
    }

    if (respuesta && typeof respuesta === 'object') {
      const datos = respuesta as Record<string, unknown>;
      for (const campo of ['mensaje', 'detail', 'message', 'error_description', 'error']) {
        const mensaje = datos[campo];
        if (typeof mensaje === 'string' && mensaje.trim()) {
          return mensaje;
        }
      }
      const errores = Object.values(datos).filter(
        (valor): valor is string => typeof valor === 'string' && valor.trim().length > 0
      );
      if (errores.length > 0) {
        return errores.join(' ');
      }
    }

    return error?.statusText || error?.message || 'No se pudo crear la reserva. Intentá nuevamente.';
  }

  cancelar(): void {
    this.router.navigate(['/reservas-todas']);
  }

  abrirAgendaPublica(): void {
    window.open(
      `${window.location.origin}/agenda`,
      '_blank',
      'noopener,noreferrer'
    )
  }
}
