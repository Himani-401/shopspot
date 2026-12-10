const configuredApiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';

export const API_BASE_URL = configuredApiUrl.replace(/\/+$/, '');

export const apiUrl = (path) => (
  `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
);

export const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const productImageUrl = (imagePath) => {
  if (!imagePath) {
    return '/default-placeholder.jpg';
  }

  if (/^https?:\/\//i.test(imagePath)) {
    return imagePath;
  }

  const normalizedPath = imagePath.replace(/^\/?images\//, '');
  return apiUrl(`/images/${normalizedPath}`);
};
