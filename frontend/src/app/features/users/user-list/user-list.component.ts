import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserService } from '../../../core/services/user.service';
import { User } from '../../../core/models/user.model';
import { UserFormComponent } from '../user-form/user-form.component';

@Component({
  selector: 'app-user-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, UserFormComponent],
  template: `
    <div>
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Gestión de Usuarios</h1>
          <p class="text-gray-500 text-sm mt-1">Administra los usuarios de tu equipo</p>
        </div>
        <button class="btn-primary" (click)="openForm()">
          <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
          </svg>
          Nuevo usuario
        </button>
      </div>

      @if (showForm()) {
        <app-user-form
          [editUser]="selectedUser()"
          (saved)="onSaved()"
          (cancelled)="closeForm()"
          class="mb-6 block"
        />
      }

      <div class="card p-0 overflow-hidden">
        @if (loading()) {
          <div class="text-center py-12 text-gray-400">Cargando usuarios...</div>
        } @else if (users().length === 0) {
          <div class="text-center py-12">
            <svg class="w-12 h-12 text-gray-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/>
            </svg>
            <p class="text-gray-500">No hay usuarios creados</p>
          </div>
        } @else {
          <table class="min-w-full">
            <thead class="bg-gray-50 border-b border-gray-200">
              <tr>
                <th class="table-header">Nombre</th>
                <th class="table-header">Correo</th>
                <th class="table-header">Estado</th>
                <th class="table-header">Creado</th>
                <th class="table-header text-right">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              @for (user of users(); track user.id) {
                <tr class="hover:bg-gray-50">
                  <td class="table-cell font-medium">{{ user.name }}</td>
                  <td class="table-cell text-gray-500">{{ user.email }}</td>
                  <td class="table-cell">
                    <span [class]="user.is_active ? 'badge-success' : 'badge-danger'">
                      {{ user.is_active ? 'Activo' : 'Inactivo' }}
                    </span>
                  </td>
                  <td class="table-cell text-gray-500">
                    {{ user.created_at | date:'dd/MM/yyyy' }}
                  </td>
                  <td class="table-cell text-right">
                    <div class="flex items-center justify-end gap-2">
                      <button (click)="editUser(user)" class="text-sm text-primary-600 hover:underline">Editar</button>
                      <button (click)="deleteUser(user)" class="text-sm text-red-600 hover:underline">Eliminar</button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>
  `,
})
export class UserListComponent implements OnInit {
  private userService = inject(UserService);

  users = signal<User[]>([]);
  loading = signal(true);
  showForm = signal(false);
  selectedUser = signal<User | null>(null);

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.userService.getUsers().subscribe({
      next: (users) => { this.users.set(users); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  openForm(): void {
    this.selectedUser.set(null);
    this.showForm.set(true);
  }

  editUser(user: User): void {
    this.selectedUser.set(user);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.selectedUser.set(null);
  }

  onSaved(): void {
    this.closeForm();
    this.loadUsers();
  }

  deleteUser(user: User): void {
    if (!confirm(`¿Eliminar el usuario "${user.name}"?`)) return;
    this.userService.deleteUser(user.id).subscribe({
      next: () => this.loadUsers(),
    });
  }
}
