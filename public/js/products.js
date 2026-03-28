// Products page JavaScript
class ProductsPage {
    constructor() {
        this.currentPage = 1;
        this.filters = {
            category: 'all',
            search: '',
            sort: 'createdAt-desc'
        };
        this.init();
    }

    init() {
        this.loadProducts();
        this.setupEventListeners();
        this.updateCartCount();
    }

    setupEventListeners() {
        // Search functionality
        const searchInput = document.getElementById('search-input');
        const searchBtn = document.getElementById('search-btn');

        searchBtn.addEventListener('click', () => {
            this.filters.search = searchInput.value.trim();
            this.currentPage = 1;
            this.loadProducts();
        });

        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.filters.search = searchInput.value.trim();
                this.currentPage = 1;
                this.loadProducts();
            }
        });

        // Category filter
        const categoryFilter = document.getElementById('category-filter');
        categoryFilter.addEventListener('change', () => {
            this.filters.category = categoryFilter.value;
            this.currentPage = 1;
            this.loadProducts();
        });

        // Sort filter
        const sortFilter = document.getElementById('sort-filter');
        sortFilter.addEventListener('change', () => {
            this.filters.sort = sortFilter.value;
            this.currentPage = 1;
            this.loadProducts();
        });

        // Add to cart buttons
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('add-to-cart-btn') || e.target.closest('.add-to-cart-btn')) {
                e.preventDefault();
                const button = e.target.classList.contains('add-to-cart-btn') ? e.target : e.target.closest('.add-to-cart-btn');
                const productId = button.dataset.productId;
                const productName = button.dataset.productName;
                this.addToCart(productId, productName);
            }
        });

        // View product modal
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('view-product-btn') || e.target.closest('.view-product-btn')) {
                e.preventDefault();
                const button = e.target.classList.contains('view-product-btn') ? e.target : e.target.closest('.view-product-btn');
                const productId = button.dataset.productId;
                this.viewProduct(productId);
            }
        });
    }

    async loadProducts() {
        try {
            const params = new URLSearchParams({
                page: this.currentPage,
                limit: 12,
                category: this.filters.category,
                search: this.filters.search,
                sort: this.filters.sort.split('-')[0],
                order: this.filters.sort.split('-')[1]
            });

            const response = await fetch(`/api/products?${params}`);
            const data = await response.json();

            this.displayProducts(data.products || []);
            this.updatePagination(data.totalPages || 0, data.currentPage || 1);
            this.updateResultsCount(data.total || 0);

        } catch (error) {
            console.error('Error loading products:', error);
            this.showError('Failed to load products');
        }
    }

    displayProducts(products) {
        const container = document.getElementById('products-grid');

        if (products.length === 0) {
            container.innerHTML = `
                <div class="col-12 text-center py-5">
                    <i class="fas fa-search fa-4x text-muted mb-3"></i>
                    <h4>No products found</h4>
                    <p class="text-muted">Try adjusting your search or filters</p>
                </div>
            `;
            return;
        }

        const productsHtml = products.map(product => this.createProductCard(product)).join('');
        container.innerHTML = productsHtml;
    }

    resolveProductImage(imageUrl, name) {
        if (!imageUrl) {
            return `https://via.placeholder.com/300x200?text=${encodeURIComponent(name || 'No+Image')}`;
        }

        // Ensure the URL is absolute
        if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
            return imageUrl;
        }
        if (imageUrl.startsWith('//')) {
            return `https:${imageUrl}`;
        }

        // If the image URL is relative or missing scheme, fallback to placeholder via full path
        return `https://via.placeholder.com/${imageUrl}`;
    },

    createProductCard(product) {
        const stars = this.createStarRating(product.rating);
        const imageUrl = this.resolveProductImage(product.image, product.name);
        return `
            <div class="col-lg-4 col-md-6 mb-4">
                <div class="card product-card h-100">
                    <div class="position-relative">
                        <img src="${imageUrl}" class="card-img-top" alt="${product.name}" style="height: 200px; object-fit: cover;" onerror="this.onerror=null;this.src='https://via.placeholder.com/300x200?text=No+Image';">
                        <span class="badge bg-success position-absolute top-0 end-0 m-2">In Stock</span>
                    </div>
                    <div class="card-body d-flex flex-column">
                        <h5 class="card-title">${product.name}</h5>
                        <p class="card-text text-muted flex-grow-1">${product.description.substring(0, 80)}...</p>
                        <div class="mt-auto">
                            <div class="d-flex justify-content-between align-items-center mb-2">
                                <span class="product-price fw-bold text-primary">$${product.price}</span>
                                <div class="product-rating">${stars} <small class="text-muted">(${product.rating})</small></div>
                            </div>
                            <div class="d-flex gap-2">
                                <button class="btn btn-outline-primary flex-fill view-product-btn"
                                        data-product-id="${product._id}">
                                    <i class="fas fa-eye me-1"></i>View
                                </button>
                                <button class="btn btn-primary flex-fill add-to-cart-btn"
                                        data-product-id="${product._id}"
                                        data-product-name="${product.name}">
                                    <i class="fas fa-cart-plus me-1"></i>Add to Cart
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    createStarRating(rating) {
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 >= 0.5;
        const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

        let stars = '';
        for (let i = 0; i < fullStars; i++) {
            stars += '<i class="fas fa-star text-warning"></i>';
        }
        if (hasHalfStar) {
            stars += '<i class="fas fa-star-half-alt text-warning"></i>';
        }
        for (let i = 0; i < emptyStars; i++) {
            stars += '<i class="far fa-star text-warning"></i>';
        }
        return stars;
    }

    updatePagination(totalPages, currentPage) {
        const pagination = document.getElementById('pagination');

        if (totalPages <= 1) {
            pagination.innerHTML = '';
            return;
        }

        let paginationHtml = '';

        // Previous button
        if (currentPage > 1) {
            paginationHtml += `<li class="page-item"><a class="page-link" href="#" data-page="${currentPage - 1}">Previous</a></li>`;
        }

        // Page numbers
        for (let i = Math.max(1, currentPage - 2); i <= Math.min(totalPages, currentPage + 2); i++) {
            paginationHtml += `<li class="page-item ${i === currentPage ? 'active' : ''}"><a class="page-link" href="#" data-page="${i}">${i}</a></li>`;
        }

        // Next button
        if (currentPage < totalPages) {
            paginationHtml += `<li class="page-item"><a class="page-link" href="#" data-page="${currentPage + 1}">Next</a></li>`;
        }

        pagination.innerHTML = paginationHtml;

        // Add click handlers
        pagination.querySelectorAll('.page-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = parseInt(link.dataset.page);
                this.currentPage = page;
                this.loadProducts();
                // Scroll to top of products
                document.getElementById('products-grid').scrollIntoView({ behavior: 'smooth' });
            });
        });
    }

    updateResultsCount(total) {
        const resultsCount = document.getElementById('results-count');
        resultsCount.textContent = `Showing ${total} products`;
    }

    async addToCart(productId, productName) {
        try {
            const response = await fetch('/api/cart/add', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ productId })
            });

            if (response.ok) {
                this.showToast('Success', `${productName} added to cart!`);
                this.updateCartCount();

                // Track add to cart event
                if (window.analyticsTracker) {
                    window.analyticsTracker.trackCustom('Add to Cart', {
                        productId: productId,
                        productName: productName
                    });
                }
            } else {
                const error = await response.json();
                this.showToast('Error', error.error || 'Failed to add item to cart');
            }
        } catch (error) {
            console.error('Error adding to cart:', error);
            this.showToast('Error', 'Failed to add item to cart');
        }
    }

    async viewProduct(productId) {
        try {
            const response = await fetch(`/api/products/${productId}`);
            const product = await response.json();

            this.showProductModal(product);
        } catch (error) {
            console.error('Error loading product:', error);
            this.showToast('Error', 'Failed to load product details');
        }
    }

    showProductModal(product) {
        const modal = document.getElementById('productModal');
        const title = document.getElementById('productModalTitle');
        const body = document.getElementById('productModalBody');

        title.textContent = product.name;

        const stars = this.createStarRating(product.rating);
        body.innerHTML = `
            <div class="row">
                <div class="col-md-6">
                    <img src="${product.image}" class="img-fluid rounded" alt="${product.name}">
                </div>
                <div class="col-md-6">
                    <h4>${product.name}</h4>
                    <p class="text-muted">${product.description}</p>
                    <div class="mb-3">
                        <h5 class="text-primary">$${product.price}</h5>
                        <div class="product-rating mb-2">${stars} <span class="ms-1">(${product.rating})</span></div>
                        <small class="text-muted">Category: ${product.category}</small>
                    </div>
                    <div class="mb-3">
                        <span class="badge bg-success">In Stock (${product.stock} available)</span>
                    </div>
                    <div class="mb-3">
                        <small class="text-muted">Viewed ${product.views} times</small>
                    </div>
                </div>
            </div>
        `;

        // Update add to cart button in modal
        const addToCartBtn = document.getElementById('add-to-cart-modal');
        addToCartBtn.dataset.productId = product._id;
        addToCartBtn.dataset.productName = product.name;

        const modalInstance = new bootstrap.Modal(modal);
        modalInstance.show();
    }

    async updateCartCount() {
        try {
            const response = await fetch('/api/cart');
            const data = await response.json();
            const cartCount = data.cart ? data.cart.reduce((sum, item) => sum + item.quantity, 0) : 0;
            document.getElementById('cart-count').textContent = cartCount;
        } catch (error) {
            console.error('Error updating cart count:', error);
        }
    }

    showToast(title, message) {
        const toastElement = document.getElementById('liveToast');
        const toastTitle = toastElement.querySelector('.me-auto');
        const toastMessage = document.getElementById('toast-message');

        toastTitle.textContent = title;
        toastMessage.textContent = message;

        const toast = new bootstrap.Toast(toastElement);
        toast.show();
    }

    showError(message) {
        this.showToast('Error', message);
    }
}

// Initialize products page when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.productsPage = new ProductsPage();
});
