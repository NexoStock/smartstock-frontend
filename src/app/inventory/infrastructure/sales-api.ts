import { HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DateRange, toQuery } from '../../shared/domain/model/date-range';
import { BaseApi } from '../../shared/infrastructure/base-api';
import { Sale, SaleProductOption } from '../domain/model/sale.entity';
import {
  RegisterSaleRequest,
  SaleListResource,
  SaleProductOptionResource,
  SaleResource,
} from './sale.resource';
import { SaleAssembler } from './sale.assembler';
import { StockMovementResource } from './stock-movement.resource';

interface SaleMovementApiResource {
  id: number;
  quantity: number;
  type: string;
  reference: string | null;
  createdAt: string | null;
}

// TS07 register sale, TS08 sales history and detail
@Injectable({ providedIn: 'root' })
export class SalesApi extends BaseApi {
  private readonly url = `${this.baseUrl}${environment.endpoints.sales}`;
  private readonly assembler = new SaleAssembler();

  list(range: DateRange): Observable<{ sales: Sale[]; total: number }> {
    const params = new HttpParams({ fromObject: toQuery(range) });
    return this.http.get<SaleListResource>(this.url, { params }).pipe(
      map((r) => ({
        sales: this.assembler.toEntitiesFromResources(r.ventas),
        total: r.total,
      })),
    );
  }

  get(id: string): Observable<Sale> {
    return forkJoin({
      resource: this.http.get<SaleResource>(`${this.url}/${id}`),
      products: this.http.get<SaleProductOptionResource[]>(
        `${this.baseUrl}${environment.endpoints.products}`,
      ),
    }).pipe(
      switchMap(({ resource, products }) => {
        const items = (resource.items ?? []).map((item) => ({
          ...item,
          productoNombre:
            item.productoNombre ||
            products.find((p) => p.id === item.productoId)?.nombre ||
            `Producto #${item.productoId}`,
        }));

        // Consultar una sola vez cada producto, evitando movimientos duplicados.
        const uniqueItems = items.filter(
          (item, index, all) =>
            all.findIndex((candidate) => candidate.productoId === item.productoId) === index,
        );

        const requests: Observable<StockMovementResource[]>[] = uniqueItems.map((item) =>
          this.http
            .get<SaleMovementApiResource[]>(
              `${this.baseUrl}${environment.endpoints.products}/${item.productoId}/movimientos`,
            )
            .pipe(
              map((history): StockMovementResource[] =>
                history
                  .filter(
                    (movement) =>
                      movement.type === 'SALE' &&
                      movement.reference === resource.id,
                  )
                  .map((movement) => ({
                    id: movement.id,
                    productoId: item.productoId,
                    productoNombre: item.productoNombre,
                    tipo: 'OUT',
                    origen: 'SALE',
                    origenId: resource.id,
                    cantidad: Math.abs(movement.quantity),
                    fecha: movement.createdAt ?? '',
                  })),
              ),
            ),
        );

        const histories = requests.length
          ? forkJoin(requests)
          : of([] as StockMovementResource[][]);

        return histories.pipe(
          map((groups) =>
            this.assembler.toEntityFromResource({
              ...resource,
              items,
              movimientos: groups.flat(),
            }),
          ),
        );
      }),
    );
  }

  register(request: RegisterSaleRequest): Observable<{ id: string }> {
    return this.http.post<{ id: string }>(this.url, request);
  }

  productOptions(): Observable<SaleProductOption[]> {
    return this.http
      .get<SaleProductOptionResource[]>(
        `${this.baseUrl}${environment.endpoints.products}`,
      )
      .pipe(map((list) => list.map((r) => this.assembler.toOption(r))));
  }
}