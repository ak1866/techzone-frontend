import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { Product } from '../../core/models/product.model';
import { ProductService } from '../../core/services/product';
import { CartService } from '../../core/services/cart';
import { WishlistService } from '../../core/services/wishlist';

@Component({
  selector: 'app-product-details',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './product-details.html',
  styleUrl: './product-details.scss'
})
export class ProductDetails implements OnInit {
  product = signal<Product | undefined>(undefined);
  loading = signal<boolean>(true);
  quantity = signal<number>(1);

  // Interactive cursor-following image zoom state
  zoomOrigin = signal<string>('50% 50%');
  isZoomed = signal<boolean>(false);

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private productService: ProductService,
    private cartService: CartService,
    private wishlistService: WishlistService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      this.quantity.set(1);

      // Hydrate synchronously if already cached
      const cached = this.productService
        .products()
        .find((p) => Number(p.id) === id);

      if (cached) {
        this.product.set(cached);
        this.loading.set(false);
        return;
      }

      this.loading.set(true);
      this.productService.getProductById(id).subscribe({
        next: (data) => {
          this.product.set(data);
          this.loading.set(false);
        },
        error: (err: any) => {
          console.error('Error fetching product details:', err);
          this.product.set(undefined);
          this.loading.set(false);
        }
      });
    });
  }

  onImageMouseMove(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    this.zoomOrigin.set(`${x}% ${y}%`);
    this.isZoomed.set(true);
  }

  onImageMouseLeave(): void {
    this.isZoomed.set(false);
    this.zoomOrigin.set('50% 50%');
  }

  increaseQuantity(): void {
    this.quantity.update((q) => q + 1);
  }

  decreaseQuantity(): void {
    this.quantity.update((q) => (q > 1 ? q - 1 : 1));
  }

  addToCart(): void {
    const current = this.product();
    if (current) {
      this.cartService.addToCart(current, this.quantity(), true);
    }
  }

  buyNow(): void {
    const current = this.product();
    if (current) {
      this.cartService.addToCart(current, this.quantity(), false);
      this.router.navigate(['/checkout']);
    }
  }

  addToWishlist(): void {
    const current = this.product();
    if (current) {
      this.wishlistService.addToWishlist(current);
      this.cartService.showToast(`Saved "${current.name}" to wishlist`);
    }
  }
}
