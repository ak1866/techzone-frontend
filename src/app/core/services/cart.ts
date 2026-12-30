// src/app/core/services/cart.ts
import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { Product } from '../models/product.model';
import { AuthService } from './auth';
import { environment } from '../../../environments/environment';


export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartResponse {
  id: string;
  userId: string;
  items: CartItem[];
}

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private baseUrl = environment.apiUrl;
  cartItems: CartItem[] = [];

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    if (isPlatformBrowser(this.platformId) && this.authService.isLoggedIn()) {
      this.loadCartFromBackend();
    }
  }

  private getUserId(): string {
    return this.authService.getCurrentUser()?.id || 'guest-1';
  }

  loadCartFromBackend(): void {
    if (!this.authService.isLoggedIn()) {
      this.cartItems = [];
      return;
    }

    this.http.get<CartResponse>(`${this.baseUrl}/cart/${this.getUserId()}`).subscribe({
      next: (res) => (this.cartItems = res.items || []),
      error: (err) => console.error('Failed to load cart:', err)
    });
  }

  addToCart(product: Product, quantity: number = 1): void {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    const payload: CartItem = { product, quantity };

    this.http.post<CartResponse>(`${this.baseUrl}/cart/${this.getUserId()}/add`, payload).subscribe({
      next: (res) => {
        this.cartItems = res.items || [];
        alert('Product added to cart successfully!');
      },
      error: (err) => console.error('Failed to add to cart:', err)
    });
  }

  getCartItems(): CartItem[] {
    return this.cartItems;
  }

  clearCart(): void {
    this.http.delete<CartResponse>(`${this.baseUrl}/cart/${this.getUserId()}/clear`).subscribe({
      next: (res) => (this.cartItems = res.items || []),
      error: (err) => console.error('Failed to clear cart:', err)
    });
  }

  removeFromCart(productId: number): void {
    this.http.delete<CartResponse>(`${this.baseUrl}/cart/${this.getUserId()}/remove/${productId}`).subscribe({
      next: (res) => (this.cartItems = res.items || []),
      error: (err) => console.error('Failed to remove item:', err)
    });
  }

  getCartCount(): number {
    return this.cartItems.reduce(
      (total, item) => total + item.quantity,
      0
    );
  }

  placeOrder(customer: any, paymentMethod: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/orders/checkout/${this.getUserId()}`, {
      customer,
      paymentMethod
    }).pipe(
      tap(() => {
        this.cartItems = [];
      })
    );
  }
}
