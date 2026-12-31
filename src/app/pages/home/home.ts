import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Product } from '../../core/models/product.model';
import { ProductService } from '../../core/services/product';
import { CartService } from '../../core/services/cart';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.scss'
})
export class Home implements OnInit {
  readonly isLoading = signal(true);
  readonly skeletons = [1, 2, 3, 4];

  readonly categoryCards = [
    { name: 'Mobiles', icon: 'bi-phone', subtitle: 'Latest Smartphones', query: 'Mobiles' },
    { name: 'Laptops', icon: 'bi-laptop', subtitle: 'Powerful Performance', query: 'Laptops' },
    { name: 'Headphones', icon: 'bi-headphones', subtitle: 'Premium Sound', query: 'Headphones' },
    { name: 'Televisions', icon: 'bi-tv', subtitle: 'Entertainment', query: 'Televisions' },
    { name: 'Smart Watches', icon: 'bi-smartwatch', subtitle: 'Stay Connected', query: 'Smart Watches' },
    { name: 'Accessories', icon: 'bi-usb-drive', subtitle: 'Essential Gear', query: 'Accessories' }
  ];

  readonly bestSellingProducts = computed(() =>
    this.productService.products().slice(0, 4)
  );

  constructor(
    public productService: ProductService,
    private cartService: CartService
  ) {}

  ngOnInit(): void {
    if (this.productService.products().length > 0) {
      this.isLoading.set(false);
    }

    this.productService.getProducts().subscribe({
      next: () => this.isLoading.set(false),
      error: (err) => {
        console.error('Failed to load home products:', err);
        this.isLoading.set(false);
      }
    });
  }

  addToCart(product: Product): void {
    this.cartService.addToCart(product, 1);
  }
}
