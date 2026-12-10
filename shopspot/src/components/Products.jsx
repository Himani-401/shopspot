import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './Products.css';
import { apiUrl, productImageUrl } from '../config/api';

const Products = () => {
  const [products, setProducts] = useState([]);
  const [visibleProducts, setVisibleProducts] = useState(4);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    setLoading(true);
    setError(null);

    fetch(apiUrl('/api/products'))
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Failed to load products (${response.status})`);
        }
        return response.json();
      })
      .then((data) => {
        if (isMounted) {
          setProducts(data);
          setLoading(false);
        }
      })
      .catch((error) => {
        if (isMounted) {
          console.error("Error fetching products:", error);
          setError("Failed to load products. Please try again later.");
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleLoadMore = () => {
    setVisibleProducts((prev) => prev + 4);
  };

  const handleShowLess = () => {
    setVisibleProducts((prev) => Math.max(prev - 4, 4));
  };

  if (loading) {
    return <p>Loading products...</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  return (
    <div className="product-display1">
      <h2>OUR PRODUCTS</h2>
      <div className="product-grid1">
        {products.slice(0, visibleProducts).map((product) => (
          <div className="product-card1" key={product._id}>
            <Link to={`/product/${product._id}`} className="product-card-link">
              <img
                src={productImageUrl(product.imageUrl)}
                alt={product.name || 'Product'}
                className="product-image1"
              />
              <h3 className="product-name1">{product.name}</h3>
            </Link>
            <p className="product-price1">₹{product.price}</p>
          </div>
        ))}
      </div>

      {visibleProducts < products.length && (
        <button className="product-button" onClick={handleLoadMore}>
          Load more...
        </button>
      )}

      {visibleProducts > 4 && (
        <button className="product-button" onClick={handleShowLess}>
          Show less
        </button>
      )}
    </div>
  );
};

export default Products;
