import { Injectable } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DateRange, toQuery } from '../../shared/domain/model/date-range';

import { BaseApi } from '../../shared/infrastructure/base-api';
import { BaseApiEndpoint } from '../../shared/infrastructure/base-api-endpoint';

import { Purchase, PurchaseProductOption, Supplier } from '../domain/model/purchase.entity';

import { PurchaseAssembler, SupplierAssembler } from './purchase.assembler';
import { StockMovementResource } from './stock-movement.resource';

import {
  PurchaseProductOptionResource,
  PurchaseResource,
  RegisterPurchaseRequest,
  SupplierResource,
} from './purchase.resource';

interface PurchaseMovementApiResource {
  id: number;
  quantity: number;
  type: string;
  reference: string | null;
  createdAt: string | null;
}
@Injectable({ providedIn: 'root' })
export class PurchasesApi extends BaseApi {
  private readonly url = `${this.baseUrl}${environment.endpoints.purchases}`;

  private readonly assembler = new PurchaseAssembler();

  readonly suppliers = new BaseApiEndpoint<Supplier, SupplierResource>(
    this.http,
    `${this.baseUrl}${environment.endpoints.suppliers}`,
    new SupplierAssembler(),
  );

  list(range: DateRange): Observable<{
    purchases: Purchase[];
    total: number;
  }> {
    const { desde, hasta } = toQuery(range);

    return forkJoin({
      list: this.http.get<PurchaseResource[]>(this.url),
      suppliers: this.http
        .get<SupplierResource[]>(
          `${this.baseUrl}${environment.endpoints.suppliers}`,
        )
        .pipe(catchError(() => of([] as SupplierResource[]))),
    }).pipe(
      map(({ list, suppliers }) => {
        const enriched = list.map((purchase) => ({
          ...purchase,
          proveedorNombre:
            purchase.proveedorNombre?.trim() ||
            suppliers.find(
              (supplier) =>
                supplier.id !== null &&
                Number(supplier.id) === Number(purchase.proveedorId),
            )?.nombre ||
            `Proveedor #${purchase.proveedorId}`,
        }));

        const purchases = this.assembler
          .toEntitiesFromResources(enriched)
          .filter(
            (p) =>
              !p.date ||
              ((!desde || p.date >= desde) &&
                (!hasta || p.date.slice(0, 10) <= hasta)),
          );

        return {
          purchases,
          total: purchases.reduce(
            (sum, purchase) => sum + Number(purchase.total),
            0,
          ),
        };
      }),
    );
  }
  get(id: string): Observable<Purchase> {
    return forkJoin({
      resource: this.http.get<PurchaseResource>(`${this.url}/${id}`),
      suppliers: this.http.get<SupplierResource[]>(
        `${this.baseUrl}${environment.endpoints.suppliers}`
      ),
      products: this.http.get<PurchaseProductOptionResource[]>(
        `${this.baseUrl}${environment.endpoints.products}`
      ),
    }).pipe(
      switchMap(({ resource, suppliers, products }) => {
        const items = (resource.productos ?? []).map((item) => ({
          ...item,
          productoNombre:
            item.productoNombre ||
            products.find((p) => p.id === item.productoId)?.nombre ||
            `Producto #${item.productoId}`,
        }));

        const requests: Observable<StockMovementResource[]>[] =
          resource.estado === 'RECEIVED'
            ? items.map((item) => {
                const reference =
                  `PURCHASE-${resource.id}-PRODUCT-${item.productoId}`;

                return this.http
                  .get<PurchaseMovementApiResource[]>(
                    `${this.baseUrl}${environment.endpoints.products}/${item.productoId}/movimientos`
                  )
                  .pipe(
                    map((history): StockMovementResource[] =>
                      history
                        .filter(
                          (movement) =>
                            movement.type === 'PURCHASE_RECEIPT' &&
                            movement.reference === reference
                        )
                        .map((movement) => ({
                          id: movement.id,
                          productoId: item.productoId,
                          productoNombre: item.productoNombre,
                          tipo: 'IN',
                          origen: 'PURCHASE',
                          origenId: String(resource.id),
                          cantidad: movement.quantity,
                          fecha: movement.createdAt ?? '',
                        }))
                    )
                  );
              })
            : [];

        const histories = requests.length
          ? forkJoin(requests)
          : of([] as StockMovementResource[][]);

        return histories.pipe(
          map((groups) =>
            this.assembler.toEntityFromResource({
              ...resource,
              proveedorNombre:
                resource.proveedorNombre ||
                suppliers.find((s) => s.id === resource.proveedorId)?.nombre ||
                `Proveedor #${resource.proveedorId}`,
              productos: items,
              movimientos: groups.flat(),
            })
          )
        );
      })
    );
  }

  register(request: RegisterPurchaseRequest): Observable<{ id: string }> {
    return this.http.post<{ id: string }>(this.url, request);
  }

  receive(id: string): Observable<unknown> {
    return this.http.post(`${this.url}/${id}/recibir`, {});
  }

  productOptions(): Observable<PurchaseProductOption[]> {
    return this.http
      .get<PurchaseProductOptionResource[]>(`${this.baseUrl}${environment.endpoints.products}`)
      .pipe(map((list) => list.map((r) => this.assembler.toOption(r))));
  }
}
