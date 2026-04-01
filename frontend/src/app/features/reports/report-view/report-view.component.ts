import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ReportService } from '../../../core/services/report.service';
import { ProjectReport } from '../../../core/models/report.model';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

@Component({
  selector: 'app-report-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink, DecimalPipe],
  template: `
    <div>
      <!-- Breadcrumb -->
      <nav class="text-sm text-gray-500 mb-4">
        <a routerLink="/projects" class="hover:text-primary-600">Proyectos</a>
        <span class="mx-2">/</span>
        @if (report()) {
          <a [routerLink]="['/projects', report()!.project.id]" class="hover:text-primary-600">
            {{ report()!.project.name }}
          </a>
        }
        <span class="mx-2">/</span>
        <span class="text-gray-900">Reporte</span>
      </nav>

      @if (loading()) {
        <div class="text-center py-12 text-gray-400">Generando reporte...</div>
      } @else if (report()) {
        <!-- Header -->
        <div class="flex items-start justify-between mb-6">
          <div>
            <h1 class="text-2xl font-bold text-gray-900">Reporte: {{ report()!.project.name }}</h1>
            <p class="text-gray-500 text-sm mt-1">{{ report()!.project.description }}</p>
          </div>
          <div class="flex items-center gap-2">
            <button (click)="printReport()" class="btn-secondary flex items-center gap-2">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/>
              </svg>
              Imprimir
            </button>
            <button (click)="exportPdf()" class="btn-primary flex items-center gap-2">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
              </svg>
              Exportar PDF
            </button>
            <button (click)="shareReport()" class="btn-secondary flex items-center gap-2" title="Copiar enlace público">
              @if (linkCopied()) {
                <svg class="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                </svg>
                <span class="text-green-600">¡Copiado!</span>
              } @else {
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"/>
                </svg>
                Compartir
              }
            </button>
          </div>
        </div>

        <!-- Summary cards -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div class="card text-center">
            <p class="text-2xl font-bold text-gray-900">
              {{ report()!.summary.total_hours_in_bags | number:'1.0-1' }}h
            </p>
            <p class="text-xs text-gray-500 mt-1">Horas contratadas</p>
          </div>
          <div class="card text-center">
            <p class="text-2xl font-bold text-orange-600">
              {{ report()!.summary.total_consumed_hours | number:'1.0-1' }}h
            </p>
            <p class="text-xs text-gray-500 mt-1">Horas consumidas</p>
          </div>
          <div class="card text-center">
            <p class="text-2xl font-bold text-green-600">
              {{ report()!.summary.total_remaining_hours | number:'1.0-1' }}h
            </p>
            <p class="text-xs text-gray-500 mt-1">Horas disponibles</p>
          </div>
          <div class="card text-center">
            <p class="text-2xl font-bold text-primary-700">
              S/ {{ report()!.summary.total_consumed_amount | number:'1.2-2' }}
            </p>
            <p class="text-xs text-gray-500 mt-1">Monto consumido</p>
          </div>
        </div>

        <!-- Requirements table -->
        <div class="card p-0 overflow-hidden mb-6">
          <div class="px-6 py-4 border-b border-gray-200">
            <h2 class="text-lg font-semibold text-gray-900">Requerimientos</h2>
          </div>
          <div class="overflow-x-auto">
            <table class="min-w-full">
              <thead class="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th class="table-header">Código</th>
                  <th class="table-header">Descripción</th>
                  <th class="table-header text-right">Horas planificadas</th>
                  <th class="table-header text-right">Horas consumidas</th>
                  <th class="table-header text-right">Monto consumido</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                @for (req of report()!.requirements; track req.id) {
                  <tr class="hover:bg-gray-50">
                    <td class="table-cell">
                      <span class="font-mono text-xs bg-gray-100 px-2 py-1 rounded font-medium">{{ req.code }}</span>
                    </td>
                    <td class="table-cell">{{ req.description }}</td>
                    <td class="table-cell text-right">{{ req.planned_hours | number:'1.0-2' }}h</td>
                    <td class="table-cell text-right font-medium">
                      <span [class]="req.hours_consumed >= req.planned_hours ? 'text-orange-600' : 'text-gray-700'">
                        {{ req.hours_consumed | number:'1.0-2' }}h
                      </span>
                    </td>
                    <td class="table-cell text-right font-medium">
                      S/ {{ req.amount_consumed | number:'1.2-2' }}
                    </td>
                  </tr>
                }
              </tbody>
              <tfoot class="bg-gray-50 border-t-2 border-gray-300">
                <tr>
                  <td colspan="2" class="table-cell font-bold text-gray-900">TOTAL</td>
                  <td class="table-cell text-right font-bold">
                    {{ report()!.summary.total_planned_hours | number:'1.0-2' }}h
                  </td>
                  <td class="table-cell text-right font-bold text-orange-600">
                    {{ report()!.summary.total_consumed_hours | number:'1.0-2' }}h
                  </td>
                  <td class="table-cell text-right font-bold text-primary-700">
                    S/ {{ report()!.summary.total_consumed_amount | number:'1.2-2' }}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        <!-- Bags summary -->
        <div class="card p-0 overflow-hidden">
          <div class="px-6 py-4 border-b border-gray-200">
            <h2 class="text-lg font-semibold text-gray-900">Bolsas de Horas</h2>
          </div>
          <div class="overflow-x-auto">
            <table class="min-w-full">
              <thead class="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th class="table-header">Descripción</th>
                  <th class="table-header">Fecha</th>
                  <th class="table-header text-right">Horas contratadas</th>
                  <th class="table-header text-right">Horas usadas</th>
                  <th class="table-header text-right">Horas disponibles</th>
                  <th class="table-header text-right">Valor/hora</th>
                  <th class="table-header text-right">Monto contratado</th>
                  <th class="table-header text-right">Monto consumido</th>
                  <th class="table-header text-right">Saldo</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                @for (bag of report()!.bags; track bag.id) {
                  <tr class="hover:bg-gray-50">
                    <td class="table-cell">{{ bag.description || '—' }}</td>
                    <td class="table-cell text-gray-500 text-xs">{{ bag.created_at | date:'dd/MM/yyyy' }}</td>
                    <td class="table-cell text-right">{{ bag.total_hours | number:'1.0-2' }}h</td>
                    <td class="table-cell text-right text-orange-600">{{ bag.used_hours | number:'1.0-2' }}h</td>
                    <td class="table-cell text-right">
                      <span [class]="bag.remaining_hours <= 0 ? 'text-red-600 font-bold' : 'text-green-600 font-medium'">
                        {{ bag.remaining_hours | number:'1.0-2' }}h
                      </span>
                    </td>
                    <td class="table-cell text-right">S/ {{ bag.hourly_rate | number:'1.2-2' }}</td>
                    <td class="table-cell text-right">S/ {{ bag.total_amount | number:'1.2-2' }}</td>
                    <td class="table-cell text-right text-orange-600">S/ {{ bag.used_amount | number:'1.2-2' }}</td>
                    <td class="table-cell text-right font-medium text-green-600">S/ {{ bag.remaining_amount | number:'1.2-2' }}</td>
                  </tr>
                }
              </tbody>
              <tfoot class="bg-gray-50 border-t-2 border-gray-300">
                <tr>
                  <td colspan="2" class="table-cell font-bold text-gray-900">TOTAL</td>
                  <td class="table-cell text-right font-bold">{{ report()!.summary.total_hours_in_bags | number:'1.0-2' }}h</td>
                  <td class="table-cell text-right font-bold text-orange-600">{{ report()!.summary.total_consumed_hours | number:'1.0-2' }}h</td>
                  <td class="table-cell text-right font-bold text-green-600">{{ report()!.summary.total_remaining_hours | number:'1.0-2' }}h</td>
                  <td></td>
                  <td class="table-cell text-right font-bold">S/ {{ report()!.summary.total_bag_amount | number:'1.2-2' }}</td>
                  <td class="table-cell text-right font-bold text-orange-600">S/ {{ report()!.summary.total_consumed_amount | number:'1.2-2' }}</td>
                  <td class="table-cell text-right font-bold text-green-600">S/ {{ report()!.summary.total_remaining_amount | number:'1.2-2' }}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      }
    </div>
  `,
})
export class ReportViewComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private reportService = inject(ReportService);

  report = signal<ProjectReport | null>(null);
  loading = signal(true);
  linkCopied = signal(false);

  ngOnInit(): void {
    const projectId = parseInt(this.route.snapshot.paramMap.get('projectId') || '0');
    this.reportService.getProjectReport(projectId).subscribe({
      next: (r) => { this.report.set(r); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  printReport(): void {
    window.print();
  }

  shareReport(): void {
    const projectId = this.report()?.project.id;
    if (!projectId) return;
    const url = `${window.location.origin}/public/report/${projectId}`;
    navigator.clipboard.writeText(url).then(() => {
      this.linkCopied.set(true);
      setTimeout(() => this.linkCopied.set(false), 2500);
    });
  }

  exportPdf(): void {
    const data = this.report();
    if (!data) return;

    const doc = new jsPDF();
    const { project, requirements, summary } = data;

    // Title
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(`Reporte: ${project.name}`, 14, 18);

    if (project.description) {
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(project.description, 14, 25);
    }

    // Summary block
    const summaryY = project.description ? 34 : 27;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Resumen de horas', 14, summaryY);

    autoTable(doc, {
      startY: summaryY + 2,
      head: [['Horas contratadas', 'Horas consumidas', 'Horas restantes']],
      body: [[
        `${Number(summary.total_hours_in_bags).toFixed(2)}h`,
        `${Number(summary.total_consumed_hours).toFixed(2)}h`,
        `${Number(summary.total_remaining_hours).toFixed(2)}h`,
      ]],
      styles: { fontSize: 10 },
      headStyles: { fillColor: [37, 99, 235] },
      margin: { left: 14, right: 14 },
    });

    // Requirements table
    const afterSummary = (doc as any).lastAutoTable.finalY + 8;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Requerimientos', 14, afterSummary);

    autoTable(doc, {
      startY: afterSummary + 2,
      head: [['Código', 'Descripción', 'Horas consumidas']],
      body: requirements.map(r => [
        r.code,
        r.description,
        `${Number(r.hours_consumed).toFixed(2)}h`,
      ]),
      foot: [['', 'Total', `${Number(summary.total_consumed_hours).toFixed(2)}h`]],
      styles: { fontSize: 9 },
      headStyles: { fillColor: [37, 99, 235] },
      footStyles: { fillColor: [243, 244, 246], textColor: [17, 24, 39], fontStyle: 'bold' },
      columnStyles: { 2: { halign: 'right' } },
      margin: { left: 14, right: 14 },
    });

    const filename = `reporte-${project.name.toLowerCase().replace(/\s+/g, '-')}.pdf`;
    doc.save(filename);
  }
}
