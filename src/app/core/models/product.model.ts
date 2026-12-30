
export interface Product {
  id: number;
  name: string;
  brand: string;
  category: string;
  price: number;
  originalPrice: number;
  rating: number;
  reviews: number;
  image: string;
  description: string;
  features: string[];
  specifications: {
    key: string;
    value: string;
  }[];
}
