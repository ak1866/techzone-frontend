import { Injectable, Inject, PLATFORM_ID, computed, signal } from '@angular/core';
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
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  // Reactive signals for instant 0ms UI updates
  readonly itemsSignal = signal<CartItem[]>([]);
  readonly isDrawerOpen = signal<boolean>(false);
  readonly toastMessage = signal<string | null>(null);

  readonly cartCount = computed(() =>
    this.itemsSignal().reduce((total, item) => total + item.quantity, 0)
  );

  readonly cartSubtotal = computed(() =>
    this.itemsSignal().reduce((total, item) => total + item.product.price * item.quantity, 0)
  );

  // Keeps compatibility with any component still reading cartService.cartItems directly
  get cartItems(): CartItem[] {
    return this.itemsSignal();
  }
  set cartItems(value: CartItem[]) {
    this.itemsSignal.set(value || []);
  }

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

  openDrawer(): void {
    this.isDrawerOpen.set(true);
  }

  closeDrawer(): void {
    this.isDrawerOpen.set(false);
  }

  showToast(message: string): void {
    this.toastMessage.set(message);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastMessage.set(null), 2600);
  }

  loadCartFromBackend(): void {
    if (!this.authService.isLoggedIn()) {
      this.itemsSignal.set([]);
      return;
    }

    this.http.get<CartResponse>(`${this.baseUrl}/cart/${this.getUserId()}`).subscribe({
      next: (res) => this.itemsSignal.set(res.items || []),
      error: (err) => console.error('Failed to load cart:', err)
    });
  }

  addToCart(product: Product, quantity: number = 1, openDrawerAfter = true): void {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    // 1. Optimistic 0ms UI update
    const previous = [...this.itemsSignal()];
    const existingIndex = previous.findIndex(
      (i) => Number(i.product.id) === Number(product.id)
    );

    if (existingIndex > -1) {
      const updated = [...previous];
      updated[existingIndex] = {
        ...updated[existingIndex],
        quantity: updated[existingIndex].quantity + quantity
      };
      this.itemsSignal.set(updated);
    } else {
      this.itemsSignal.set([...previous, { product, quantity }]);
    }

    this.showToast(`Added "${product.name}" to cart`);
    if (openDrawerAfter) {
      this.openDrawer();
    }

    // 2. Sync with backend silently
    const payload: CartItem = { product, quantity };
    this.http.post<CartResponse>(`${this.baseUrl}/cart/${this.getUserId()}/add`, payload).subscribe({
      next: (res) => this.itemsSignal.set(res.items || []),
      error: (err) => {
        console.error('Failed to add to cart:', err);
        this.itemsSignal.set(previous); // Rollback on failure
        this.showToast('Could not update cart. Please try again.');
      }
    });
  }

  getCartItems(): CartItem[] {
    return this.itemsSignal();
  }

  clearCart(): void {
    const previous = [...this.itemsSignal()];
    this.itemsSignal.set([]);

    this.http.delete<CartResponse>(`${this.baseUrl}/cart/${this.getUserId()}/clear`).subscribe({
      next: (res) => this.itemsSignal.set(res.items || []),
      error: (err) => {
        console.error('Failed to clear cart:', err);
        this.itemsSignal.set(previous);
      }
    });
  }

  removeFromCart(productId: number): void {
    const previous = [...this.itemsSignal()];
    this.itemsSignal.set(
      previous.filter((item) => Number(item.product.id) !== Number(productId))
    );

    this.http.delete<CartResponse>(`${this.baseUrl}/cart/${this.getUserId()}/remove/${productId}`).subscribe({
      next: (res) => this.itemsSignal.set(res.items || []),
      error: (err) => {
        console.error('Failed to remove item:', err);
        this.itemsSignal.set(previous);
      }
    });
  }

  getCartCount(): number {
    return this.cartCount();
  }

  placeOrder(customer: any, paymentMethod: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/orders/checkout/${this.getUserId()}`, {
      customer,
      paymentMethod
    }).pipe(
      tap(() => {
        this.itemsSignal.set([]);
      })
    );
  }
}
