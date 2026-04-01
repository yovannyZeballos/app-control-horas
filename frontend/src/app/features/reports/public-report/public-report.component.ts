import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule, DecimalPipe, DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ReportService } from '../../../core/services/report.service';
import { ProjectReport } from '../../../core/models/report.model';

@Component({
  selector: 'app-public-report',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, DecimalPipe, DatePipe],
  styles: [`
    :host { display: block; }
    @media print {
      .no-print { display: none !important; }
      body { background: white; }
    }
  `],
  template: `
    <div class="min-h-screen bg-gray-50 py-10 px-4">
      @if (loading()) {
        <div class="flex items-center justify-center min-h-screen">
          <p class="text-gray-400 text-lg">Cargando reporte...</p>
        </div>
      } @else if (error()) {
        <div class="flex items-center justify-center min-h-screen">
          <div class="text-center">
            <p class="text-red-600 text-lg font-semibold">Reporte no encontrado</p>
            <p class="text-gray-500 mt-2">El enlace puede ser incorrecto o el proyecto no existe.</p>
          </div>
        </div>
      } @else if (report()) {
        <div class="max-w-4xl mx-auto bg-white shadow-sm rounded-lg overflow-hidden">

          <!-- Report header -->
          <div class="bg-primary-700 text-white px-8 py-6 flex items-start justify-between">
            <div>
              <h1 class="text-2xl font-bold">{{ report()!.project.name }}</h1>
              @if (report()!.project.description) {
                <p class="text-primary-200 mt-1 text-sm">{{ report()!.project.description }}</p>
              }
              <p class="text-primary-300 text-xs mt-2">Generado el {{ today | date:'dd/MM/yyyy' }}</p>
            </div>
            <button (click)="print()" class="no-print mt-1 flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white text-sm px-3 py-2 rounded transition">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/>
              </svg>
              Imprimir
            </button>
          </div>

          <!-- Summary cards -->
          <div class="grid grid-cols-3 gap-px bg-gray-200 border-b border-gray-200">
            <div class="bg-white px-6 py-5 text-center">
              <p class="text-2xl font-bold text-gray-900">
                {{ report()!.summary.total_hours_in_bags | number:'1.0-1' }}h
              </p>
              <p class="text-xs text-gray-500 mt-1 uppercase tracking-wide">Horas contratadas</p>
            </div>
            <div class="bg-white px-6 py-5 text-center">
              <p class="text-2xl font-bold text-orange-600">
                {{ report()!.summary.total_consumed_hours | number:'1.0-1' }}h
              </p>
              <p class="text-xs text-gray-500 mt-1 uppercase tracking-wide">Horas consumidas</p>
            </div>
            <div class="bg-white px-6 py-5 text-center">
              <p class="text-2xl font-bold text-green-600">
                {{ report()!.summary.total_remaining_hours | number:'1.0-1' }}h
              </p>
              <p class="text-xs text-gray-500 mt-1 uppercase tracking-wide">Horas disponibles</p>
            </div>
          </div>

          <!-- Requirements table -->
          <div class="px-8 py-6">
            <h2 class="text-base font-semibold text-gray-700 mb-3 uppercase tracking-wide">Requerimientos</h2>
            @if (report()!.requirements.length === 0) {
              <p class="text-gray-400 text-sm py-4">No hay requerimientos registrados.</p>
            } @else {
              <table class="min-w-full border border-gray-200 rounded-lg overflow-hidden text-sm">
                <thead class="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide w-28">Código</th>
                    <th class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Descripción</th>
                    <th class="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide w-36">Horas consumidas</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                  @for (req of report()!.requirements; track req.id) {
                    <tr class="hover:bg-gray-50">
                      <td class="px-4 py-3">
                        <span class="font-mono text-xs bg-gray-100 px-2 py-1 rounded font-medium">{{ req.code }}</span>
                      </td>
                      <td class="px-4 py-3 text-gray-700">{{ req.description }}</td>
                      <td class="px-4 py-3 text-right font-medium">
                        <span [class]="req.hours_consumed >= req.planned_hours ? 'text-orange-600' : 'text-gray-700'">
                          {{ req.hours_consumed | number:'1.0-2' }}h
                        </span>
                      </td>
                    </tr>
                  }
                </tbody>
                <tfoot class="bg-gray-50 border-t-2 border-gray-300">
                  <tr>
                    <td colspan="2" class="px-4 py-3 font-bold text-gray-900 text-sm">TOTAL</td>
                    <td class="px-4 py-3 text-right font-bold text-orange-600">
                      {{ report()!.summary.total_consumed_hours | number:'1.0-2' }}h
                    </td>
                  </tr>
                </tfoot>
              </table>
            }
          </div>

          <!-- Footer -->
          <div class="border-t border-gray-100 px-8 py-4 text-center">
            <p class="text-xs text-gray-400">Este reporte es de solo lectura y fue compartido desde el sistema de control de horas.</p>
          </div>

        </div>
      }
    </div>
  `,
})
export class PublicReportComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private reportService = inject(ReportService);

  report = signal<ProjectReport | null>(null);
  loading = signal(true);
  error = signal(false);
  today = new Date();

  ngOnInit(): void {
    const projectId = parseInt(this.route.snapshot.paramMap.get('projectId') || '0');
    this.reportService.getPublicProjectReport(projectId).subscribe({
      next: (r) => { this.report.set(r); this.loading.set(false); },
      error: () => { this.error.set(true); this.loading.set(false); },
    });
  }

  print(): void {
    window.print();
  }
}
