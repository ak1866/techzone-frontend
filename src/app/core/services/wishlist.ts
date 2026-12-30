import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Product } from '../models/product.model';
import { AuthService } from './auth';
import { environment } from '../../../environments/environment';

interface WishlistResponse {
  id: string;
  userId: string;
  products: Product[];
}

@Injectable({
  providedIn: 'root'
})
export class WishlistService {
  private baseUrl = `${environment.apiUrl}/wishlist`
  wishlistItems: Product[] = [];

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    if (isPlatformBrowser(this.platformId) && this.authService.isLoggedIn()) {
      this.loadWishlist();
    }
  }

  private getUserId(): string {
    return this.authService.getCurrentUser()?.id || 'guest-1';
  }

  loadWishlist(): void {
    if (!this.authService.isLoggedIn()) {
      this.wishlistItems = [];
      return;
    }

    this.http.get<WishlistResponse>(`${this.baseUrl}/${this.getUserId()}`).subscribe({
      next: (res) => (this.wishlistItems = res.products || []),
      error: (err) => console.error('Failed to load wishlist:', err)
    });
  }

  addToWishlist(product: Product): void {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    this.http.post<WishlistResponse>(`${this.baseUrl}/${this.getUserId()}/add`, product).subscribe({
      next: (res) => {
        this.wishlistItems = res.products || [];
        alert('Added to wishlist!');
      },
      error: (err) => console.error('Failed to add to wishlist:', err)
    });
  }

  removeFromWishlist(productId: number): void {
    this.http.delete<WishlistResponse>(`${this.baseUrl}/${this.getUserId()}/remove/${productId}`).subscribe({
      next: (res) => (this.wishlistItems = res.products || []),
      error: (err) => console.error('Failed to remove from wishlist:', err)
    });
  }

  getWishlistItems(): Product[] {
    return this.wishlistItems;
  }
}
