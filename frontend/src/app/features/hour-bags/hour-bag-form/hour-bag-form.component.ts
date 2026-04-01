import { ChangeDetectionStrategy, Component, EventEmitter, inject, Input, OnInit, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HourBagService } from '../../../core/services/hour-bag.service';
import { HourBag } from '../../../core/models/hour-bag.model';

@Component({
  selector: 'app-hour-bag-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="card border-primary-200">
      <h3 class="text-base font-semibold text-gray-900 mb-4">
        {{ editBag ? 'Editar bolsa de horas' : 'Nueva bolsa de horas' }}
      </h3>

      @if (errorMessage()) {
        <div class="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {{ errorMessage() }}
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label class="form-label">Total de horas</label>
          <input type="number" formControlName="totalHours" class="form-input"
            placeholder="0" min="0.01" step="0.5"/>
          @if (form.get('totalHours')?.invalid && form.get('totalHours')?.touched) {
            <p class="form-error">Debe ser un número positivo</p>
          }
        </div>

        <div>
          <label class="form-label">Valor por hora (S/)</label>
          <input type="number" formControlName="hourlyRate" class="form-input"
            placeholder="0.00" min="0" step="0.01"/>
          @if (form.get('hourlyRate')?.invalid && form.get('hourlyRate')?.touched) {
            <p class="form-error">Debe ser un número no negativo</p>
          }
        </div>

        <div>
          <label class="form-label">Descripción (opcional)</label>
          <input type="text" formControlName="description" class="form-input"
            placeholder="Ej: Bolsa inicial Q1"/>
        </div>

        @if (form.get('totalHours')?.value && form.get('hourlyRate')?.value) {
          <div class="sm:col-span-3 p-3 bg-blue-50 rounded-lg text-sm text-blue-800">
            Monto total estimado:
            <strong>S/ {{ (form.get('totalHours')!.value! * form.get('hourlyRate')!.value!) | number:'1.2-2' }}</strong>
          </div>
        }

        <div class="sm:col-span-3 flex justify-end gap-3">
          <button type="button" class="btn-secondary" (click)="cancelled.emit()">Cancelar</button>
          <button type="submit" class="btn-primary" [disabled]="loading()">
            {{ loading() ? 'Guardando...' : (editBag ? 'Actualizar' : 'Crear bolsa') }}
          </button>
        </div>
      </form>
    </div>
  `,
})
export class HourBagFormComponent implements OnInit {
  @Input({ required: true }) projectId!: number;
  @Input() editBag: HourBag | null = null;
  @Output() saved = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  private fb = inject(FormBuilder);
  private hourBagService = inject(HourBagService);

  loading = signal(false);
  errorMessage = signal('');

  form = this.fb.group({
    totalHours: [null as number | null, [Validators.required, Validators.min(0.01)]],
    hourlyRate: [null as number | null, [Validators.required, Validators.min(0)]],
    description: [''],
  });

  ngOnInit(): void {
    if (this.editBag) {
      this.form.patchValue({
        totalHours: Number(this.editBag.total_hours),
        hourlyRate: Number(this.editBag.hourly_rate),
        description: this.editBag.description || '',
      });
    }
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.errorMessage.set('');

    const { totalHours, hourlyRate, description } = this.form.value;

    const obs = this.editBag
      ? this.hourBagService.updateHourBag(this.projectId, this.editBag.id, {
          totalHours: totalHours!, hourlyRate: hourlyRate!, description: description!,
        })
      : this.hourBagService.createHourBag(this.projectId, {
          totalHours: totalHours!, hourlyRate: hourlyRate!, description: description!,
        });

    obs.subscribe({
      next: () => { this.loading.set(false); this.saved.emit(); },
      error: (err) => {
        this.errorMessage.set(err.error?.message || 'Error al guardar');
        this.loading.set(false);
      },
    });
  }
}
