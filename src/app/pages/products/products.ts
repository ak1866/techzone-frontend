// src/app/pages/products/products.ts
import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';

import { CartService } from '../../core/services/cart';
import { ProductService } from '../../core/services/product';
import { WishlistService } from '../../core/services/wishlist';
import { Product } from '../../core/models/product.model';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './products.html',
  styleUrl: './products.scss'
})
export class Products implements OnInit, OnDestroy {

  searchText = '';
  selectedCategory = 'All';
  sortOrder = '';
  products: Product[] = [];

  private routeSubscription?: Subscription;

  categories = [
    'All',
    'Mobiles',
    'Laptops',
    'Headphones',
    'Smart Watches',
    'Televisions',
    'Accessories'
  ];

  constructor(
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private cartService: CartService,
    private productService: ProductService,
    private wishlistService: WishlistService
  ) {}

  ngOnInit() {
    this.productService.getProducts().subscribe({
      next: (data) => {
        this.products = data;
        this.cdr.detectChanges();
      },
      error: (err: any) => console.error('Error fetching products:', err)
    });

    this.routeSubscription = this.route.queryParamMap.subscribe(params => {
      const category = params.get('category') || 'All';
      const search = params.get('search') || '';

      this.updateCategory(category);
      this.searchText = search;
      this.cdr.detectChanges();
    });
  }

  ngOnDestroy() {
    this.routeSubscription?.unsubscribe();
  }

  updateCategory(category: string) {
    if (this.categories.includes(category)) {
      this.selectedCategory = category;
    } else {
      this.selectedCategory = 'All';
    }
  }

  selectCategory(category: string) {
    this.selectedCategory = category;
  }

  addToCart(product: Product) {
    this.cartService.addToCart(product, 1);
  }

  addToWishlist(product: Product) {
    this.wishlistService.addToWishlist(product);
  }

  get filteredProducts() {
    let result = this.products.filter(product => {
      const matchesCategory =
        this.selectedCategory === 'All' ||
        (product.category || '').trim().toLowerCase() ===
        this.selectedCategory.trim().toLowerCase();

      const matchesSearch =
        product.name.toLowerCase().includes(this.searchText.toLowerCase()) ||
        product.brand.toLowerCase().includes(this.searchText.toLowerCase());

      return matchesCategory && matchesSearch;
    });

    if (this.sortOrder === 'low') {
      result = [...result].sort((a, b) => a.price - b.price);
    }

    if (this.sortOrder === 'high') {
      result = [...result].sort((a, b) => b.price - a.price);
    }

    return result;
  }
}
