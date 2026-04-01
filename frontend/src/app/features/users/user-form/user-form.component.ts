import { ChangeDetectionStrategy, Component, EventEmitter, inject, Input, OnInit, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { UserService } from '../../../core/services/user.service';
import { User } from '../../../core/models/user.model';

@Component({
  selector: 'app-user-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="card border-primary-200">
      <h3 class="text-lg font-semibold text-gray-900 mb-4">
        {{ editUser ? 'Editar usuario' : 'Nuevo usuario' }}
      </h3>

      @if (errorMessage()) {
        <div class="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {{ errorMessage() }}
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label class="form-label">Nombre</label>
          <input type="text" formControlName="name" class="form-input" placeholder="Nombre completo"/>
          @if (form.get('name')?.invalid && form.get('name')?.touched) {
            <p class="form-error">El nombre es requerido</p>
          }
        </div>

        <div>
          <label class="form-label">Correo electrónico</label>
          <input type="email" formControlName="email" class="form-input" placeholder="correo@ejemplo.com"/>
          @if (form.get('email')?.invalid && form.get('email')?.touched) {
            <p class="form-error">Correo electrónico inválido</p>
          }
        </div>

        <div>
          <label class="form-label">{{ editUser ? 'Nueva contraseña (opcional)' : 'Contraseña' }}</label>
          <input type="password" formControlName="password" class="form-input" placeholder="Mínimo 8 caracteres"/>
          @if (form.get('password')?.invalid && form.get('password')?.touched) {
            <p class="form-error">La contraseña debe tener al menos 8 caracteres</p>
          }
        </div>

        @if (editUser) {
          <div class="flex items-center gap-2 pt-6">
            <input type="checkbox" formControlName="isActive" id="isActive" class="rounded border-gray-300"/>
            <label for="isActive" class="text-sm text-gray-700">Usuario activo</label>
          </div>
        }

        <div class="sm:col-span-2 flex justify-end gap-3 pt-2">
          <button type="button" class="btn-secondary" (click)="cancelled.emit()">Cancelar</button>
          <button type="submit" class="btn-primary" [disabled]="loading()">
            {{ loading() ? 'Guardando...' : (editUser ? 'Actualizar' : 'Crear usuario') }}
          </button>
        </div>
      </form>
    </div>
  `,
})
export class UserFormComponent implements OnInit {
  @Input() editUser: User | null = null;
  @Output() saved = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  private fb = inject(FormBuilder);
  private userService = inject(UserService);

  loading = signal(false);
  errorMessage = signal('');

  form = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.minLength(8)]],
    isActive: [true],
  });

  ngOnInit(): void {
    if (this.editUser) {
      this.form.patchValue({
        name: this.editUser.name,
        email: this.editUser.email,
        isActive: this.editUser.is_active,
      });
    } else {
      this.form.get('password')?.addValidators(Validators.required);
    }
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.errorMessage.set('');

    const { name, email, password, isActive } = this.form.value;

    const obs = this.editUser
      ? this.userService.updateUser(this.editUser.id, {
          name: name!,
          email: email!,
          ...(password ? { password } : {}),
          isActive: isActive!,
        })
      : this.userService.createUser({ name: name!, email: email!, password: password! });

    obs.subscribe({
      next: () => { this.loading.set(false); this.saved.emit(); },
      error: (err) => {
        this.errorMessage.set(err.error?.message || 'Error al guardar');
        this.loading.set(false);
      },
    });
  }
}
