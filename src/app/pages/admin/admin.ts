// 1. src/app/pages/admin/admin.ts
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ProductService } from '../../core/services/product';
import { Product } from '../../core/models/product.model';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin.html',
  styleUrl: './admin.scss'
})
export class Admin implements OnInit {
  products: Product[] = [];
  orders: any[] = [];

  newProduct: any = {
    id: Date.now(),
    name: '',
    brand: '',
    category: 'Mobiles',
    price: 0,
    originalPrice: 0,
    rating: 4.5,
    reviews: 10,
    image: '',
    description: '',
    featuresText: '',
    specsText: ''
  };

  categories = ['Mobiles', 'Laptops', 'Headphones', 'Smart Watches', 'Televisions', 'Accessories'];

  constructor(
    private productService: ProductService,
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadProducts();
    this.loadOrders();
  }

  loadProducts(): void {
    this.productService.getProducts().subscribe({
      next: (data) => {
        this.products = data;
        this.cdr.detectChanges();
      }
    });
  }

  loadOrders(): void {
    this.http.get<any[]>(`${environment.apiUrl}/orders/all`).subscribe({
      next: (data) => {
        this.orders = data;
        this.cdr.detectChanges();
      }
    });
  }

  addProduct(): void {
    if (!this.newProduct.name || !this.newProduct.price) {
      alert('Product name and price are required!');
      return;
    }

    const payload: Product = {
      id: Number(this.newProduct.id) || Date.now(),
      name: this.newProduct.name,
      brand: this.newProduct.brand,
      category: this.newProduct.category,
      price: Number(this.newProduct.price),
      originalPrice: Number(this.newProduct.originalPrice) || Number(this.newProduct.price),
      rating: Number(this.newProduct.rating) || 4.5,
      reviews: Number(this.newProduct.reviews) || 0,
      image: this.newProduct.image,
      description: this.newProduct.description,
      features: this.newProduct.featuresText
        ? this.newProduct.featuresText.split(',').map((f: string) => f.trim())
        : [],
      specifications: this.newProduct.specsText
        ? this.newProduct.specsText.split(',').map((pair: string) => {
            const [key, value] = pair.split(':');
            return { key: (key || '').trim(), value: (value || '').trim() };
          })
        : []
    };

    this.productService.addProduct(payload).subscribe({
      next: () => {
        alert('Product added successfully!');
        this.newProduct.id = Date.now();
        this.newProduct.name = '';
        this.newProduct.brand = '';
        this.newProduct.price = 0;
        this.newProduct.originalPrice = 0;
        this.newProduct.image = '';
        this.newProduct.description = '';
        this.newProduct.featuresText = '';
        this.newProduct.specsText = '';
        this.loadProducts();
      },
      error: (err) => console.error('Failed to add product:', err)
    });
  }

  deleteProduct(id: number): void {
    if (!confirm('Are you sure you want to delete this product?')) return;

    this.productService.deleteProduct(id).subscribe({
      next: () => {
        alert('Product deleted!');
        this.loadProducts();
      },
      error: (err) => console.error('Failed to delete product:', err)
    });
  }

    onFileSelected(event: any): void {
    const file: File = event.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert('Please select an image smaller than 2 MB!');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      this.newProduct.image = reader.result as string;
      this.cdr.detectChanges();
    };
    reader.readAsDataURL(file);
  }


  get totalRevenue(): number {
    return this.orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  }
}
