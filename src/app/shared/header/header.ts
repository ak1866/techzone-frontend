import { Component, ElementRef, HostListener, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { CartService } from '../../core/services/cart';
import { AuthService } from '../../core/services/auth';
import { ProductService } from '../../core/services/product';
import { Product } from '../../core/models/product.model';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  readonly searchQuery = signal('');
  readonly showSuggestions = signal(false);

  readonly categories = [
    'All',
    'Mobiles',
    'Laptops',
    'Televisions',
    'Headphones',
    'Smart Watches',
    'Accessories'
  ];

  readonly liveResults = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return [];
    return this.productService
      .products()
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          (p.category || '').toLowerCase().includes(q)
      )
      .slice(0, 5);
  });

  readonly freeDeliveryRemaining = computed(() =>
    Math.max(0, 999 - this.cartService.cartSubtotal())
  );

  constructor(
    public cartService: CartService,
    public authService: AuthService,
    public productService: ProductService,
    private router: Router,
    private elementRef: ElementRef
  ) {
    if (this.productService.products().length === 0) {
      this.productService.getProducts().subscribe();
    }
  }

  onSearchInput(value: string): void {
    this.searchQuery.set(value);
    this.showSuggestions.set(value.trim().length > 0);
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.showSuggestions.set(false);
  }

  searchProducts(searchText: string): void {
    const search = searchText.trim();
    this.showSuggestions.set(false);
    this.router.navigate(['/products'], {
      queryParams: {
        category: 'All',
        search: search || null
      }
    });
  }

  selectSuggestion(product: Product): void {
    this.showSuggestions.set(false);
    this.searchQuery.set('');
    this.router.navigate(['/products', product.id]);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.showSuggestions.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.showSuggestions.set(false);
    this.cartService.closeDrawer();
  }

  logout(): void {
    this.authService.logout();
    this.cartService.cartItems = [];
    this.router.navigate(['/login']);
  }
}
