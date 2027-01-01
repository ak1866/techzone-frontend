import { Injectable, Inject, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap, shareReplay, finalize } from 'rxjs';
import { Product } from '../models/product.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private apiUrl = `${environment.apiUrl}/products`;
  private readonly cacheKey = 'techzone-products-cache-v1';
  private cachedProducts: Product[] | null = null;
  private inFlightRequest$: Observable<Product[]> | null = null;
  private isRefreshing = false;

  // Shared reactive catalog for instant header search & filtering
  readonly products = signal<Product[]>([]);

  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.hydrateFromStorage();
  }

  private hydrateFromStorage(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      const raw = localStorage.getItem(this.cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Product[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.cachedProducts = parsed;
          this.products.set(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }

  private saveToStorage(products: Product[]): void {
    this.cachedProducts = products;
    this.products.set(products);
    if (isPlatformBrowser(this.platformId)) {
      try {
        localStorage.setItem(this.cacheKey, JSON.stringify(products));
      } catch {
        // Ignore quota errors
      }
    }
  }

  private clearCache(): void {
    this.cachedProducts = null;
    this.inFlightRequest$ = null;
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(this.cacheKey);
    }
  }

  getProducts(forceRefresh = false): Observable<Product[]> {
    if (!forceRefresh && this.cachedProducts && this.cachedProducts.length > 0) {
      // Return cached data immediately (0ms), then silently refresh in background
      this.refreshInBackground();
      return of(this.cachedProducts);
    }

    // Deduplicate concurrent HTTP requests on initial cold load
    if (!forceRefresh && this.inFlightRequest$) {
      return this.inFlightRequest$;
    }

    this.inFlightRequest$ = this.http.get<Product[]>(this.apiUrl).pipe(
      tap((products) => this.saveToStorage(products)),
      shareReplay(1),
      finalize(() => {
        this.inFlightRequest$ = null;
      })
    );

    return this.inFlightRequest$;
  }

  private refreshInBackground(): void {
    if (this.isRefreshing) return;
    this.isRefreshing = true;

    this.http.get<Product[]>(this.apiUrl).subscribe({
      next: (fresh) => {
        this.saveToStorage(fresh);
        this.isRefreshing = false;
      },
      error: () => {
        this.isRefreshing = false;
      }
    });
  }

  getProductById(id: number): Observable<Product> {
    const found = this.cachedProducts?.find((p) => Number(p.id) === Number(id));
    if (found) {
      return of(found);
    }
    return this.http.get<Product>(`${this.apiUrl}/${id}`).pipe(
      tap((product) => {
        if (this.cachedProducts) {
          const exists = this.cachedProducts.some((p) => Number(p.id) === Number(product.id));
          if (!exists) {
            this.saveToStorage([...this.cachedProducts, product]);
          }
        }
      })
    );
  }

  // Call on (mouseenter) on product cards to warm cache before click
  prefetchProduct(id: number): void {
    const exists = this.cachedProducts?.some((p) => Number(p.id) === Number(id));
    if (!exists) {
      this.getProductById(id).subscribe();
    }
  }

  addProduct(product: Product): Observable<Product> {
    return this.http.post<Product>(this.apiUrl, product).pipe(
      tap(() => this.clearCache())
    );
  }

  deleteProduct(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this.clearCache())
    );
  }
}
