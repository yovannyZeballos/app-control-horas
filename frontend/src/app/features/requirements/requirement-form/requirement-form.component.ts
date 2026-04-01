import { ChangeDetectionStrategy, Component, EventEmitter, inject, Input, OnInit, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RequirementService } from '../../../core/services/requirement.service';
import { Requirement } from '../../../core/models/requirement.model';

@Component({
  selector: 'app-requirement-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="card border-primary-200">
      <h3 class="text-base font-semibold text-gray-900 mb-4">
        {{ editRequirement ? 'Editar requerimiento' : 'Nuevo requerimiento' }}
      </h3>

      @if (errorMessage()) {
        <div class="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {{ errorMessage() }}
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <!-- Código: auto-generado en creación, read-only en edición -->
        <div>
          <label class="form-label">Código</label>
          @if (editRequirement) {
            <div class="form-input bg-gray-50 font-mono text-gray-700 select-all">
              {{ editRequirement.code }}
            </div>
          } @else {
            <div class="form-input bg-gray-50 font-mono text-gray-400 italic">
              {{ nextCodePreview }} (auto)
            </div>
          }
        </div>

        <div class="sm:col-span-2">
          <label class="form-label">Descripción</label>
          <input type="text" formControlName="description" class="form-input"
            placeholder="Descripción del requerimiento"/>
          @if (form.get('description')?.invalid && form.get('description')?.touched) {
            <p class="form-error">La descripción es requerida</p>
          }
        </div>

        <div>
          <label class="form-label">Horas</label>
          <input type="number" formControlName="hours" class="form-input"
            placeholder="0" min="0.01" step="0.5"/>
          @if (form.get('hours')?.invalid && form.get('hours')?.touched) {
            <p class="form-error">Las horas deben ser un número positivo</p>
          }
        </div>

        <div class="sm:col-span-2 flex justify-end items-end gap-3">
          <button type="button" class="btn-secondary" (click)="cancelled.emit()">Cancelar</button>
          <button type="submit" class="btn-primary" [disabled]="loading()">
            {{ loading() ? 'Guardando...' : (editRequirement ? 'Actualizar' : 'Agregar') }}
          </button>
        </div>
      </form>
    </div>
  `,
})
export class RequirementFormComponent implements OnInit {
  @Input({ required: true }) projectId!: number;
  @Input() editRequirement: Requirement | null = null;
  /** Prefijo del proyecto (ej: "RQ") para mostrar el preview del próximo código */
  @Input() requirementPrefix: string = 'RQ';
  /** Contador actual del proyecto para calcular el preview */
  @Input() requirementCounter: number = 0;
  @Output() saved = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  private fb = inject(FormBuilder);
  private requirementService = inject(RequirementService);

  loading = signal(false);
  errorMessage = signal('');

  get nextCodePreview(): string {
    return `${this.requirementPrefix}-${String(this.requirementCounter + 1).padStart(3, '0')}`;
  }

  form = this.fb.group({
    description: ['', Validators.required],
    hours: [null as number | null, [Validators.required, Validators.min(0.01)]],
  });

  ngOnInit(): void {
    if (this.editRequirement) {
      this.form.patchValue({
        description: this.editRequirement.description,
        hours: Number(this.editRequirement.hours),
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

    const { description, hours } = this.form.value;

    const obs = this.editRequirement
      ? this.requirementService.updateRequirement(this.projectId, this.editRequirement.id, {
          description: description!, hours: hours!,
        })
      : this.requirementService.createRequirement(this.projectId, {
          description: description!, hours: hours!,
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
