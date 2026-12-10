import React, { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import "./ProductDetails.css";
import { apiUrl, getAuthHeaders, productImageUrl } from "../config/api";

function ProductDetails() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [cartNotice, setCartNotice] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetch(apiUrl(`/api/products/${id}`))
      .then((response) => {
        if (!response.ok) {
          throw new Error(response.status === 404 ? "This product could not be found." : "Unable to load this product.");
        }
        return response.json();
      })
      .then((data) => {
        if (active) setProduct(data);
      })
      .catch((error) => {
        console.error("Error fetching product details:", error);
        if (active) setError(error.message || "Failed to load product details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleQuantityChange = (event) => {
    const value = Number(event.target.value);
    if (Number.isSafeInteger(value) && value >= 1) {
      setQuantity(value);
    }
  };

  const handleAddToCart = async () => {
    setCartNotice("");
    if (!localStorage.getItem("token")) {
      setCartNotice("Please log in before adding items to your cart.");
      return;
    }

    setIsAdding(true);
    try {
      const response = await fetch(apiUrl("/api/cart/add"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ productId: product._id, quantity }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Unable to add this product to your cart.");
      }
      setCartNotice("Product added to your cart.");
    } catch (error) {
      console.error("Error adding product to cart:", error);
      setCartNotice(error.message || "Unable to add this product to your cart.");
    } finally {
      setIsAdding(false);
    }
  };

  if (loading) {
    return <p>Loading product details...</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  if (!product) {
    return <p>Product not found!</p>;
  }

  const imageUrl = productImageUrl(product.imageUrl);

  return (
    <main className="product-detail-page">
      <nav className="product-breadcrumb" aria-label="Breadcrumb">
        <Link to="/shop">Shop</Link>
        <span aria-hidden="true">/</span>
        <span>{product.name}</span>
      </nav>
      <article className="product-page">
        <div className="product-image">
          <img src={imageUrl} alt={product.name} />
        </div>
        <div className="product-details">
          {product.category && <p className="product-category">{product.category}</p>}
          <h1>{product.name}</h1>
          <p className="product-price">₹{Number(product.price).toFixed(2)}</p>
          <section aria-labelledby="product-description-heading">
            <h2 id="product-description-heading">Product description</h2>
            <p className="product-description-full">{product.description}</p>
          </section>
          <div className="quantity-container">
            <label htmlFor="quantity">Quantity</label>
            <input
              type="number"
              id="quantity"
              value={quantity}
              onChange={handleQuantityChange}
              min="1"
              step="1"
            />
          </div>
          {cartNotice && <p className="product-cart-notice" role="status">{cartNotice}</p>}
          <button type="button" onClick={handleAddToCart} disabled={isAdding}>
            {isAdding ? "Adding..." : "Add to cart"}
          </button>
        </div>
      </article>
    </main>
  );
}

export default ProductDetails;
