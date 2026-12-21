import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { EspacioCreateDto } from '../../../models/espacioCreateDto';
import { EspacioService } from '../../../services/espacio-service/espacio-service';
import { CODIGO_PATTERN, normalizarCodigo } from '../../../shared/codigo';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-registrar-espacio',
  imports: [RouterModule, ReactiveFormsModule],
  templateUrl: './registrar-espacio.html',
  styleUrl: './registrar-espacio.css',
})
export class RegistrarEspacio {
  private fb = inject(FormBuilder);
  private espacioService = inject(EspacioService);
  private router = inject(Router);


  error = signal('');
  exito = signal('');

  form = this.fb.group({
    codigo: ['', [Validators.required, Validators.pattern(CODIGO_PATTERN)]],
    nombre: ['', [Validators.required, Validators.maxLength(50)]],
    capacidad: [null as number | null, [Validators.required, Validators.min(1)]],
    nroPiso: [null as number | null, [Validators.required]],
  });

  registrarEspacio() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.error.set('');
    this.exito.set('');

    const value = this.form.getRawValue();
    const payload: EspacioCreateDto = {
      codigo: normalizarCodigo(value.codigo || ''),
      nombre: (value.nombre || '').trim(),
      capacidad: Number(value.capacidad),
      nroPiso: Number(value.nroPiso),
    };

    this.espacioService.crear(payload).subscribe({
      next: () => {
        this.exito.set('Espacio registrado correctamente.');

        setTimeout(() => {
          this.router.navigate(['/espacios/administrar']);
        }, 2000);
      },
      error: (error: HttpErrorResponse) => {
        const mensaje = typeof error.error === 'string'
          ? error.error
          : error.error?.mensaje || error.error?.message || error.error?.detail;

        this.error.set(
          mensaje || 'No se pudo registrar el espacio.'
        );
      },
    });
  }
}
