import { ChangeDetectionStrategy, Component, computed, EventEmitter, inject, Input, OnInit, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ProjectService } from '../../../core/services/project.service';
import { Project } from '../../../core/models/project.model';

@Component({
  selector: 'app-project-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="card border-primary-200">
      <h3 class="text-lg font-semibold text-gray-900 mb-4">
        {{ editProject ? 'Editar proyecto' : 'Nuevo proyecto' }}
      </h3>

      @if (errorMessage()) {
        <div class="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {{ errorMessage() }}
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="form-label">Nombre del proyecto</label>
            <input type="text" formControlName="name" class="form-input" placeholder="Ej: Sistema de Cajas"/>
            @if (form.get('name')?.invalid && form.get('name')?.touched) {
              <p class="form-error">El nombre es requerido</p>
            }
          </div>

          <div>
            <label class="form-label">Prefijo de requerimientos</label>
            <div class="flex items-center gap-2">
              <input type="text" formControlName="requirementPrefix" class="form-input uppercase w-32"
                placeholder="RQ" maxlength="10"/>
              <span class="text-sm text-gray-500">→ {{ previewCode() }}</span>
            </div>
            @if (form.get('requirementPrefix')?.invalid && form.get('requirementPrefix')?.touched) {
              <p class="form-error">Solo letras, números y guiones (máx. 10)</p>
            }
          </div>

          @if (editProject) {
            <div class="flex items-center gap-2 pt-6">
              <input type="checkbox" formControlName="isActive" id="projectActive" class="rounded border-gray-300"/>
              <label for="projectActive" class="text-sm text-gray-700">Proyecto activo</label>
            </div>
          }
        </div>

        <div>
          <label class="form-label">Descripción</label>
          <textarea formControlName="description" class="form-input" rows="3"
            placeholder="Descripción del proyecto..."></textarea>
        </div>

        <div class="flex justify-end gap-3">
          <button type="button" class="btn-secondary" (click)="cancelled.emit()">Cancelar</button>
          <button type="submit" class="btn-primary" [disabled]="loading()">
            {{ loading() ? 'Guardando...' : (editProject ? 'Actualizar' : 'Crear proyecto') }}
          </button>
        </div>
      </form>
    </div>
  `,
})
export class ProjectFormComponent implements OnInit {
  @Input() editProject: Project | null = null;
  @Output() saved = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  private fb = inject(FormBuilder);
  private projectService = inject(ProjectService);

  loading = signal(false);
  errorMessage = signal('');

  form = this.fb.group({
    name: ['', Validators.required],
    description: [''],
    requirementPrefix: ['RQ', [Validators.required, Validators.maxLength(10), Validators.pattern(/^[A-Za-z0-9-]+$/)]],
    isActive: [true],
  });

  previewCode = computed(() => {
    const prefix = (this.form.get('requirementPrefix')?.value || 'RQ').toUpperCase();
    const next = (this.editProject?.requirement_counter ?? 0) + 1;
    return `${prefix}-${String(next).padStart(3, '0')}`;
  });

  ngOnInit(): void {
    if (this.editProject) {
      this.form.patchValue({
        name: this.editProject.name,
        description: this.editProject.description || '',
        requirementPrefix: this.editProject.requirement_prefix || 'RQ',
        isActive: this.editProject.is_active,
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

    const { name, description, requirementPrefix, isActive } = this.form.value;

    const obs = this.editProject
      ? this.projectService.updateProject(this.editProject.id, { name: name!, description: description!, isActive: isActive!, requirementPrefix: requirementPrefix! })
      : this.projectService.createProject({ name: name!, description: description!, requirementPrefix: requirementPrefix! });

    obs.subscribe({
      next: () => { this.loading.set(false); this.saved.emit(); },
      error: (err) => {
        this.errorMessage.set(err.error?.message || 'Error al guardar');
        this.loading.set(false);
      },
    });
  }
}
