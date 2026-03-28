// Main application JavaScript
document.addEventListener('DOMContentLoaded', function() {
    // Initialize the application
    loadFeaturedProducts();
    updateCartCount();
    initializeEventListeners();
});

// Load featured products on homepage
async function loadFeaturedProducts() {
    try {
        const response = await fetch('/api/products?limit=6');
        const data = await response.json();

        const container = document.getElementById('featured-products');
        if (data.products && data.products.length > 0) {
            container.innerHTML = data.products.map(product => createProductCard(product)).join('');
        } else {
            container.innerHTML = '<div class="col-12 text-center"><p>No products available</p></div>';
        }
    } catch (error) {
        console.error('Error loading featured products:', error);
        document.getElementById('featured-products').innerHTML =
            '<div class="col-12 text-center"><p>Error loading products</p></div>';
    }
}

// Create product card HTML
function createProductCard(product) {
    const stars = createStarRating(product.rating);
    return `
        <div class="col-md-4 mb-4">
            <div class="card product-card h-100">
                <div class="position-relative">
                    <img src="${product.image}" class="card-img-top" alt="${product.name}">
                    <span class="badge bg-success">In Stock</span>
                </div>
                <div class="card-body d-flex flex-column">
                    <h5 class="card-title">${product.name}</h5>
                    <p class="card-text text-muted">${product.description.substring(0, 100)}...</p>
                    <div class="mt-auto">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <span class="product-price">$${product.price}</span>
                            <div class="product-rating">${stars} (${product.rating})</div>
                        </div>
                        <button class="btn btn-primary w-100 add-to-cart-btn"
                                data-product-id="${product._id}"
                                data-product-name="${product.name}">
                            <i class="fas fa-cart-plus me-2"></i>Add to Cart
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Create star rating display
function createStarRating(rating) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

    let stars = '';
    for (let i = 0; i < fullStars; i++) {
        stars += '<i class="fas fa-star"></i>';
    }
    if (hasHalfStar) {
        stars += '<i class="fas fa-star-half-alt"></i>';
    }
    for (let i = 0; i < emptyStars; i++) {
        stars += '<i class="far fa-star"></i>';
    }
    return stars;
}

// Update cart count in navigation
async function updateCartCount() {
    try {
        const response = await fetch('/api/cart');
        const data = await response.json();

        const cartCount = data.cart ? data.cart.reduce((sum, item) => sum + item.quantity, 0) : 0;
        const cartCountElements = document.querySelectorAll('#cart-count');

        cartCountElements.forEach(element => {
            element.textContent = cartCount;
        });
    } catch (error) {
        console.error('Error updating cart count:', error);
    }
}

// Initialize event listeners
function initializeEventListeners() {
    // Add to cart functionality
    document.addEventListener('click', async function(e) {
        if (e.target.classList.contains('add-to-cart-btn') || e.target.closest('.add-to-cart-btn')) {
            e.preventDefault();
            const button = e.target.classList.contains('add-to-cart-btn') ? e.target : e.target.closest('.add-to-cart-btn');
            const productId = button.dataset.productId;
            const productName = button.dataset.productName;

            await addToCart(productId, productName);
        }
    });

    // View product functionality
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('view-product-btn') || e.target.closest('.view-product-btn')) {
            e.preventDefault();
            const button = e.target.classList.contains('view-product-btn') ? e.target : e.target.closest('.view-product-btn');
            const productId = button.dataset.productId;

            viewProductDetails(productId);
        }
    });
}

// Add product to cart
async function addToCart(productId, productName) {
    try {
        const response = await fetch('/api/cart/add', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ productId })
        });

        if (response.ok) {
            showToast('Success', `${productName} added to cart!`);
            updateCartCount();

            // Track add to cart event
            if (window.analyticsTracker) {
                window.analyticsTracker.trackCustom('Add to Cart', {
                    productId: productId,
                    productName: productName
                });
            }
        } else {
            const error = await response.json();
            showToast('Error', error.error || 'Failed to add item to cart');
        }
    } catch (error) {
        console.error('Error adding to cart:', error);
        showToast('Error', 'Failed to add item to cart');
    }
}

// Show toast notification
function showToast(title, message) {
    const toastElement = document.getElementById('liveToast');
    const toastTitle = toastElement.querySelector('.me-auto');
    const toastMessage = document.getElementById('toast-message');

    toastTitle.textContent = title;
    toastMessage.textContent = message;

    const toast = new bootstrap.Toast(toastElement);
    toast.show();
}

// View product details (placeholder for modal functionality)
function viewProductDetails(productId) {
    // This would open a modal with product details
    // Implementation depends on the specific modal setup
    console.log('View product:', productId);
}

// Utility function to format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
}

// Utility function to format date
function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Export functions for use in other scripts
window.AppUtils = {
    formatCurrency,
    formatDate,
    showToast,
    updateCartCount
};
