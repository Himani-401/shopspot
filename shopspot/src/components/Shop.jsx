import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import "./Shop.css";
import { apiUrl, getAuthHeaders, productImageUrl } from "../config/api";

function Shop() {
  const [selectedCategory, setSelectedCategory] = useState(null);  // Change to null initially
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  // Fetch categories
  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch(apiUrl('/api/categories'))
      .then((response) => {
        if (!response.ok) throw new Error(`Failed to load categories (${response.status})`);
        return response.json();
      })
      .then((data) => {
        setCategories(data);
        setLoading(false);
      })
      .catch((error) => {
        console.error("Error fetching categories:", error);
        setError("Failed to load categories.");
        setLoading(false);
      });
  }, []);

  // Fetch products based on selected category
  useEffect(() => {
    if (selectedCategory) {
      setLoading(true);
      setError(null);
      fetch(apiUrl(`/api/products?${new URLSearchParams({ category: selectedCategory })}`))
        .then((response) => {
          if (!response.ok) throw new Error(`Failed to load products (${response.status})`);
          return response.json();
        })
        .then((data) => {
          setProducts(data);
          setLoading(false);
        })
        .catch((error) => {
          console.error("Error fetching products:", error);
          setError("Failed to load products.");
          setLoading(false);
        });
    } else {
      // If no category is selected, show all products
      fetch(apiUrl('/api/products'))
        .then((response) => {
          if (!response.ok) throw new Error(`Failed to load products (${response.status})`);
          return response.json();
        })
        .then((data) => {
          setProducts(data);
          setLoading(false);
        })
        .catch((error) => {
          console.error("Error fetching all products:", error);
          setError("Failed to load products.");
          setLoading(false);
        });
    }
  }, [selectedCategory]);

  const addToCart = (productId) => {
    fetch(apiUrl('/api/cart/add'), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify({
        productId,
        quantity: 1,
      }),
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Failed to add product to cart');
        return data;
      })
      .then((data) => {
        if (data.success) {
          alert(data.message || "Product added to cart!");
        } else {
          alert(data.message || "Failed to add product to cart");
        }
      })
      .catch((error) => {
        console.error("Error adding product to cart:", error);
        alert("There was an error adding the product to the cart.");
      });
  };
  
  
  
  if (loading) {
    return <p>Loading...</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  return (
    <div className="shop-container">
      <div className="sidebar">
        <h2>Categories</h2>
        <ul>
          <li
            key="all"
            onClick={() => setSelectedCategory(null)}
            className={selectedCategory === null ? "active" : ""}
          >
            All Products
          </li>
          {categories.map((category) => (
            <li
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={selectedCategory === category ? "active" : ""}
            >
              {category}
            </li>
          ))}
        </ul>
      </div>

      <div className="shop-content">
        {selectedCategory === null ? (
          <h1>enjoy your shopping :)</h1>
        ) : (
          <h1>{selectedCategory} Products</h1>
        )}
        
        <div className="product-grid">
          {products.length > 0 ? (
            products.map((product) => (
              <div key={product._id} className="product-card1">
                <Link to={`/product/${product._id}`} className="product-card-link">
                  <div>
                    <img
                      src={productImageUrl(product.imageUrl)}
                      alt={product.name}
                      className="product-image1"
                    />
                    <h3 className="product-name1">{product.name}</h3>
                    <p className="product-description">{product.description}</p>
                    <p className="product-price1">Price: ₹{product.price}</p>
                  </div>
                </Link>

                <button
                  className="add-to-cart-btn"
                  onClick={() => addToCart(product._id)}
                >
                  Add to Cart
                </button>
              </div>
            ))
          ) : (
            <p>No products found for this category.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default Shop;
