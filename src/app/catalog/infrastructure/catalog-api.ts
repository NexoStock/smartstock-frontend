import { Injectable } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { BaseApi } from '../../shared/infrastructure/base-api';
import { BaseApiEndpoint } from '../../shared/infrastructure/base-api-endpoint';
import { Product } from '../domain/model/product.entity';
import { ProductAssembler } from './product.assembler';
import { ProductResource } from './product.resource';

interface SensorSummaryResource {
  id: number;
  productoId: number | null;
  estado: 'online' | 'disconnected' | 'available';
  unidades: number | null;
}

@Injectable({ providedIn: 'root' })
export class CatalogApi extends BaseApi {
  readonly products = new BaseApiEndpoint<Product, ProductResource>(
    this.http,
    `${this.baseUrl}${environment.endpoints.products}`,
    new ProductAssembler(),
  );

  getAllWithSensors(): Observable<Product[]> {
    return forkJoin({
      products: this.products.getAll(),
      sensors: this.http.get<SensorSummaryResource[]>(
        `${this.baseUrl}${environment.endpoints.sensors}`
      ),
    }).pipe(
      map(({ products, sensors }) => {
        const sensorsByProductId = new Map<number, SensorSummaryResource>();

        for (const sensor of sensors) {
          if (sensor.productoId !== null) {
            sensorsByProductId.set(sensor.productoId, sensor);
          }
        }

        return products.map((product) => {
          const sensor = product.id === null
            ? undefined
            : sensorsByProductId.get(Number(product.id));

          const sensorStatus: Product['sensorStatus'] =
            sensor?.estado === 'online' || sensor?.estado === 'disconnected'
              ? sensor.estado
              : 'none';

          return new Product(
            product.id,
            product.name,
            product.sku,
            product.category,
            product.unitWeight,
            product.salePrice,
            product.purchaseCost,
            product.usualSupplier,
            product.registeredStock,
            product.minThreshold,
            product.maxCapacity,
            sensor?.id ?? null,
            sensorStatus,
            sensor?.unidades ?? null,
          );
        });
      }),
    );
  }

  private linkedProductId(sensorId: number | string): Observable<number | null> {
    return this.http
      .get<{ productoId: number | null }>(
        `${this.baseUrl}${environment.endpoints.sensors}/${sensorId}`
      )
      .pipe(map((s) => s.productoId ?? null));
  }

  thresholdTarget(sensorId: number | string): Observable<Product | null> {
    return this.linkedProductId(sensorId).pipe(
      switchMap((productId) =>
        productId === null ? of(null) : this.products.getById(productId)
      ),
    );
  }

  setThreshold(sensorId: number | string, minThreshold: number): Observable<Product> {
    return this.linkedProductId(sensorId).pipe(
      switchMap((productId) =>
        this.http.put<ProductResource>(
          `${this.baseUrl}${environment.endpoints.products}/${productId}/umbral`,
          { umbralMinimo: minThreshold },
        ),
      ),
      map((r) => new ProductAssembler().toEntityFromResource(r)),
    );
  }
}
