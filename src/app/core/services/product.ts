import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import { Product } from '../models/product.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private apiUrl = `${environment.apiUrl}/products`;
  private cachedProducts: Product[] | null = null;

  constructor(private http: HttpClient) {}

  getProducts(): Observable<Product[]> {
    if (this.cachedProducts) {
      return of(this.cachedProducts);
    }
    return this.http.get<Product[]>(this.apiUrl).pipe(
      tap((products) => (this.cachedProducts = products))
    );
  }

  getProductById(id: number): Observable<Product> {
    const found = this.cachedProducts?.find((p) => Number(p.id) === Number(id));
    if (found) {
      return of(found);
    }
    return this.http.get<Product>(`${this.apiUrl}/${id}`);
  }

  addProduct(product: Product): Observable<Product> {
    return this.http.post<Product>(this.apiUrl, product).pipe(
      tap(() => (this.cachedProducts = null))
    );
  }

  deleteProduct(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => (this.cachedProducts = null))
    );
  }
}
