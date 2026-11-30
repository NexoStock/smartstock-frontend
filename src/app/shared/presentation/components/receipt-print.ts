import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { TranslatePipe } from '@ngx-translate/core';
import { Money } from './money';

export type ReceiptKind = 'sale' | 'purchase';

export interface ReceiptPrintItem {
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

@Component({
  selector: 'app-receipt-print',
  imports: [DatePipe, MatButtonModule, TranslatePipe, Money],
  template: `
    <div class="receipt-actions ss-no-print">
      <button mat-stroked-button type="button" (click)="print()">
        {{ 'inventory.receipt.print' | translate }}
      </button>
    </div>

    <article class="receipt-paper">
      <header class="receipt-header">
        <div class="brand">SMARTSTOCK</div>
        <h2>{{ businessName() || 'SMARTSTOCK' }}</h2>

        <p class="document-title">
          {{
            (type() === 'sale'
              ? 'inventory.receipt.saleTitle'
              : 'inventory.receipt.purchaseTitle') | translate
          }}
        </p>
      </header>

      <dl class="receipt-meta">
        <div>
          <dt>{{ 'inventory.receipt.number' | translate }}</dt>
          <dd>{{ documentId() }}</dd>
        </div>

        <div>
          <dt>{{ 'inventory.receipt.date' | translate }}</dt>
          <dd>{{ date() | date: 'medium' }}</dd>
        </div>

        @if (type() === 'purchase') {
          <div>
            <dt>{{ 'inventory.receipt.supplier' | translate }}</dt>
            <dd>
              {{ supplierName() || ('inventory.receipt.unknownSupplier' | translate) }}
            </dd>
          </div>

          <div>
            <dt>{{ 'inventory.receipt.status' | translate }}</dt>
            <dd>{{ statusLabel() | translate }}</dd>
          </div>
        }
      </dl>

      <table class="receipt-table">
        <thead>
          <tr>
            <th>{{ 'inventory.receipt.product' | translate }}</th>
            <th>{{ 'inventory.receipt.quantity' | translate }}</th>
            <th>{{ 'inventory.receipt.unitPrice' | translate }}</th>
            <th>{{ 'inventory.receipt.subtotal' | translate }}</th>
          </tr>
        </thead>

        <tbody>
          @for (item of items(); track $index) {
            <tr>
              <td>{{ item.productName }}</td>
              <td>{{ item.quantity }}</td>
              <td><app-money [amount]="item.unitPrice" /></td>
              <td><app-money [amount]="item.subtotal" /></td>
            </tr>
          }
        </tbody>
      </table>

      <div class="receipt-total">
        <span>{{ 'inventory.receipt.total' | translate }}</span>
        <strong><app-money [amount]="total()" /></strong>
      </div>

      <footer class="receipt-footer">
        <p>{{ 'inventory.receipt.footer' | translate }}</p>
        <small>SMARTSTOCK</small>
      </footer>

      <p class="print-help ss-no-print">
        {{ 'inventory.receipt.printHelp' | translate }}
      </p>
    </article>
  `,
  styles: `
    :host {
      display: block;
    }

    .receipt-actions {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 1rem;
    }

    .receipt-paper {
      box-sizing: border-box;
      max-width: 760px;
      margin: 0 auto 1.5rem;
      padding: 2rem;
      background: #fff;
      color: #172033;
      border: 1px solid #d8dee9;
      border-radius: 0.9rem;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.06);
    }

    .receipt-header {
      text-align: center;
      padding-bottom: 1.25rem;
      border-bottom: 2px solid #172033;
    }

    .brand {
      font-size: 0.85rem;
      font-weight: 800;
      letter-spacing: 0.2em;
      color: #2563eb;
    }

    .receipt-header h2 {
      margin: 0.5rem 0;
      font-size: 1.4rem;
    }

    .document-title {
      margin: 0;
      font-size: 0.9rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }

    .receipt-meta {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem;
      margin: 1.5rem 0;
    }

    dt {
      color: #64748b;
      font-size: 0.75rem;
      text-transform: uppercase;
      margin-bottom: 0.25rem;
    }

    dd {
      margin: 0;
      font-weight: 600;
      overflow-wrap: anywhere;
    }

    .receipt-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.9rem;
    }

    .receipt-table th,
    .receipt-table td {
      padding: 0.8rem 0.45rem;
      text-align: left;
      border-bottom: 1px solid #e2e8f0;
    }

    .receipt-table th {
      background: #f1f5f9;
      font-size: 0.72rem;
      text-transform: uppercase;
    }

    .receipt-table th:nth-child(n+2),
    .receipt-table td:nth-child(n+2) {
      text-align: right;
    }

    .receipt-total {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 2rem;
      margin-top: 1.5rem;
      padding-top: 1rem;
      border-top: 2px solid #172033;
      font-size: 1.1rem;
    }

    .receipt-total strong {
      font-size: 1.35rem;
    }

    .receipt-footer {
      text-align: center;
      margin-top: 2rem;
      padding-top: 1rem;
      border-top: 1px dashed #cbd5e1;
    }

    .receipt-footer p {
      font-weight: 600;
    }

    .receipt-footer small {
      color: #64748b;
      letter-spacing: 0.15em;
    }

    .print-help {
      color: #64748b;
      font-size: 0.8rem;
      text-align: center;
    }

    @media (max-width: 600px) {
      .receipt-paper {
        padding: 1rem;
      }

      .receipt-table {
        font-size: 0.75rem;
      }

      .receipt-table th,
      .receipt-table td {
        padding: 0.55rem 0.2rem;
      }
    }

    @media print {
      .receipt-actions,
      .print-help {
        display: none !important;
      }

      .receipt-paper {
        max-width: none;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        box-shadow: none;
      }
    }
  `,
})
export class ReceiptPrint {
  readonly type = input.required<ReceiptKind>();
  readonly documentId = input.required<string>();
  readonly date = input.required<string>();
  readonly items = input.required<ReceiptPrintItem[]>();
  readonly total = input.required<number>();

  readonly businessName = input<string>('');
  readonly supplierName = input<string | null>(null);
  readonly status = input<string | null>(null);

  protected print(): void {
    window.print();
  }

  protected statusLabel(): string {
    switch (this.status()) {
      case 'RECEIVED':
        return 'inventory.receipt.statusReceived';
      case 'CANCELLED':
        return 'inventory.receipt.statusCancelled';
      default:
        return 'inventory.receipt.statusPending';
    }
  }
}