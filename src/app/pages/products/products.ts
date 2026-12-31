import { Component, OnInit, OnDestroy, signal, computed } from '@angular/core';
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
  readonly searchText = signal('');
  readonly selectedCategory = signal('All');
  readonly sortOrder = signal('');
  readonly isLoading = signal(true);
  readonly skeletons = [1, 2, 3, 4, 5, 6];

  private routeSubscription?: Subscription;

  // Aligned in the exact same order as the top navigation bar
  readonly categories = [
    'All',
    'Mobiles',
    'Laptops',
    'Televisions',
    'Headphones',
    'Smart Watches',
    'Accessories'
  ];

  readonly filteredProducts = computed(() => {
    const category = this.selectedCategory();
    const query = this.searchText().trim().toLowerCase();
    const sort = this.sortOrder();

    let result = this.productService.products().filter((product) => {
      const matchesCategory =
        category === 'All' ||
        (product.category || '').trim().toLowerCase() === category.trim().toLowerCase();

      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.brand.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });

    if (sort === 'low') {
      result = [...result].sort((a, b) => a.price - b.price);
    } else if (sort === 'high') {
      result = [...result].sort((a, b) => b.price - a.price);
    } else if (sort === 'rating') {
      result = [...result].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }

    return result;
  });

  constructor(
    private route: ActivatedRoute,
    private cartService: CartService,
    public productService: ProductService,
    private wishlistService: WishlistService
  ) {}

  ngOnInit(): void {
    // If cached products already exist, skip skeleton flicker completely
    if (this.productService.products().length > 0) {
      this.isLoading.set(false);
    }

    this.productService.getProducts().subscribe({
      next: () => this.isLoading.set(false),
      error: (err) => {
        console.error('Error fetching products:', err);
        this.isLoading.set(false);
      }
    });

    this.routeSubscription = this.route.queryParamMap.subscribe((params) => {
      const category = params.get('category') || 'All';
      const search = params.get('search') || '';
      this.selectedCategory.set(this.categories.includes(category) ? category : 'All');
      this.searchText.set(search);
    });
  }

  ngOnDestroy(): void {
    this.routeSubscription?.unsubscribe();
  }

  selectCategory(category: string): void {
    this.selectedCategory.set(category);
  }

  clearFilters(): void {
    this.selectedCategory.set('All');
    this.searchText.set('');
    this.sortOrder.set('');
  }

  addToCart(product: Product): void {
    this.cartService.addToCart(product, 1);
  }

  addToWishlist(product: Product): void {
    this.wishlistService.addToWishlist(product);
    this.cartService.showToast(`Saved "${product.name}" to wishlist`);
  }
}
