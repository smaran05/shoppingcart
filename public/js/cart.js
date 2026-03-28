// Cart page JavaScript
class CartPage {
    constructor() {
        this.init();
    }

    init() {
        this.loadCart();
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Quantity update buttons
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('quantity-minus') || e.target.closest('.quantity-minus')) {
                e.preventDefault();
                const button = e.target.classList.contains('quantity-minus') ? e.target : e.target.closest('.quantity-minus');
                const productId = button.dataset.productId;
                this.updateQuantity(productId, -1);
            }
        });

        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('quantity-plus') || e.target.closest('.quantity-plus')) {
                e.preventDefault();
                const button = e.target.classList.contains('quantity-plus') ? e.target : e.target.closest('.quantity-plus');
                const productId = button.dataset.productId;
                this.updateQuantity(productId, 1);
            }
        });

        // Remove item buttons
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('remove-item') || e.target.closest('.remove-item')) {
                e.preventDefault();
                const button = e.target.classList.contains('remove-item') ? e.target : e.target.closest('.remove-item');
                const productId = button.dataset.productId;
                this.removeItem(productId);
            }
        });

        // Checkout button
        const checkoutBtn = document.getElementById('checkout-btn');
        checkoutBtn.addEventListener('click', () => {
            this.showCheckoutModal();
        });

        // Continue shopping button
        const continueShoppingBtn = document.getElementById('continue-shopping');
        continueShoppingBtn.addEventListener('click', () => {
            window.location.href = '/products';
        });

        // Place order button
        const placeOrderBtn = document.getElementById('place-order');
        placeOrderBtn.addEventListener('click', (e) => {
            e.preventDefault();
            this.placeOrder();
        });
    }

    async loadCart() {
        try {
            const response = await fetch('/api/cart');
            const data = await response.json();

            this.displayCart(data.cart || [], data.total || 0);
        } catch (error) {
            console.error('Error loading cart:', error);
            this.showToast('Error', 'Failed to load cart');
        }
    }

    displayCart(cart, total) {
        const cartItems = document.getElementById('cart-items');
        const emptyCart = document.getElementById('empty-cart');
        const checkoutBtn = document.getElementById('checkout-btn');

        if (!cart || cart.length === 0) {
            cartItems.innerHTML = '';
            emptyCart.style.display = 'block';
            checkoutBtn.disabled = true;
            this.updateOrderSummary(0);
            return;
        }

        emptyCart.style.display = 'none';
        checkoutBtn.disabled = false;

        const cartHtml = cart.map(item => this.createCartItem(item)).join('');
        cartItems.innerHTML = cartHtml;

        this.updateOrderSummary(total);
    }

    createCartItem(item) {
        const itemTotal = item.product.price * item.quantity;
        return `
            <div class="cart-item row align-items-center py-3 border-bottom">
                <div class="col-md-2">
                    <img src="${item.product.image}" alt="${item.product.name}" class="img-fluid rounded">
                </div>
                <div class="col-md-4">
                    <h6 class="mb-1">${item.product.name}</h6>
                    <small class="text-muted">${item.product.category}</small>
                </div>
                <div class="col-md-2">
                    <div class="d-flex align-items-center quantity-control">
                        <button class="btn btn-sm btn-outline-secondary quantity-minus" data-product-id="${item.product._id}">
                            <i class="fas fa-minus"></i>
                        </button>
                        <input type="number" class="form-control form-control-sm text-center mx-2"
                               value="${item.quantity}" min="1" max="${item.product.stock}"
                               style="width: 60px;" readonly>
                        <button class="btn btn-sm btn-outline-secondary quantity-plus" data-product-id="${item.product._id}">
                            <i class="fas fa-plus"></i>
                        </button>
                    </div>
                </div>
                <div class="col-md-2 text-center">
                    <span class="fw-bold">$${itemTotal.toFixed(2)}</span>
                    <br><small class="text-muted">$${item.product.price} each</small>
                </div>
                <div class="col-md-2 text-end">
                    <button class="btn btn-sm btn-outline-danger remove-item" data-product-id="${item.product._id}">
                        <i class="fas fa-trash me-1"></i>Remove
                    </button>
                </div>
            </div>
        `;
    }

    updateOrderSummary(total) {
        const subtotalEl = document.getElementById('subtotal');
        const shippingEl = document.getElementById('shipping');
        const taxEl = document.getElementById('tax');
        const totalEl = document.getElementById('total');

        // Calculate shipping (free over $50)
        const shipping = total > 50 ? 0 : 9.99;

        // Calculate tax (8%)
        const tax = total * 0.08;

        const finalTotal = total + shipping + tax;

        subtotalEl.textContent = `$${total.toFixed(2)}`;
        shippingEl.textContent = shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`;
        taxEl.textContent = `$${tax.toFixed(2)}`;
        totalEl.textContent = `$${finalTotal.toFixed(2)}`;
    }

    async updateQuantity(productId, change) {
        try {
            const cartItems = document.querySelectorAll('.cart-item');
            const item = Array.from(cartItems).find(item =>
                item.querySelector('.quantity-minus').dataset.productId === productId
            );

            if (!item) return;

            const quantityInput = item.querySelector('input[type="number"]');
            const currentQuantity = parseInt(quantityInput.value);
            const newQuantity = currentQuantity + change;

            if (newQuantity < 1) return;

            const maxStock = parseInt(quantityInput.max);
            if (newQuantity > maxStock) {
                this.showToast('Warning', `Only ${maxStock} items available in stock`);
                return;
            }

            // Update quantity on server
            const response = await fetch('/api/cart/update', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ productId, quantity: newQuantity })
            });

            if (response.ok) {
                quantityInput.value = newQuantity;
                this.loadCart(); // Reload cart to update totals

                // Track cart update
                if (window.analyticsTracker) {
                    window.analyticsTracker.trackCustom('Cart Update', {
                        productId: productId,
                        newQuantity: newQuantity,
                        change: change > 0 ? 'increase' : 'decrease'
                    });
                }
            } else {
                const error = await response.json();
                this.showToast('Error', error.error || 'Failed to update quantity');
            }
        } catch (error) {
            console.error('Error updating quantity:', error);
            this.showToast('Error', 'Failed to update quantity');
        }
    }

    async removeItem(productId) {
        try {
            const response = await fetch(`/api/cart/remove/${productId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.loadCart(); // Reload cart

                // Track item removal
                if (window.analyticsTracker) {
                    window.analyticsTracker.trackCustom('Remove from Cart', {
                        productId: productId
                    });
                }

                this.showToast('Success', 'Item removed from cart');
            } else {
                const error = await response.json();
                this.showToast('Error', error.error || 'Failed to remove item');
            }
        } catch (error) {
            console.error('Error removing item:', error);
            this.showToast('Error', 'Failed to remove item');
        }
    }

    showCheckoutModal() {
        const modal = new bootstrap.Modal(document.getElementById('checkoutModal'));
        modal.show();
    }

    async placeOrder() {
        try {
            // Get form data
            const formData = {
                fullName: document.getElementById('fullName').value,
                email: document.getElementById('email').value,
                phone: document.getElementById('phone').value,
                street: document.getElementById('street').value,
                city: document.getElementById('city').value,
                state: document.getElementById('state').value,
                zipCode: document.getElementById('zipCode').value,
                paymentMethod: document.getElementById('paymentMethod').value
            };

            // Validate form
            if (!formData.fullName || !formData.email || !formData.street || !formData.city || !formData.state || !formData.zipCode) {
                this.showToast('Error', 'Please fill in all required fields');
                return;
            }

            // Get current cart
            const cartResponse = await fetch('/api/cart');
            const cartData = await cartResponse.json();

            if (!cartData.cart || cartData.cart.length === 0) {
                this.showToast('Error', 'Your cart is empty');
                return;
            }

            // Prepare order data
            const orderData = {
                items: cartData.cart.map(item => ({
                    product: item.product._id,
                    quantity: item.quantity
                })),
                shippingAddress: {
                    street: formData.street,
                    city: formData.city,
                    state: formData.state,
                    zipCode: formData.zipCode,
                    country: 'USA'
                },
                paymentMethod: formData.paymentMethod
            };

            // Place order
            const orderResponse = await fetch('/api/orders', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(orderData)
            });

            if (orderResponse.ok) {
                const result = await orderResponse.json();

                // Close modal
                const modal = bootstrap.Modal.getInstance(document.getElementById('checkoutModal'));
                modal.hide();

                // Show success message
                this.showToast('Success', 'Order placed successfully!');

                // Track purchase
                if (window.analyticsTracker) {
                    window.analyticsTracker.trackCustom('Purchase Complete', {
                        orderId: result.order.id,
                        totalAmount: result.order.totalAmount,
                        itemCount: result.order.items.length
                    });
                }

                // Redirect to order confirmation (for now, reload cart)
                setTimeout(() => {
                    window.location.reload();
                }, 2000);

            } else {
                const error = await orderResponse.json();
                this.showToast('Error', error.error || 'Failed to place order');
            }

        } catch (error) {
            console.error('Error placing order:', error);
            this.showToast('Error', 'Failed to place order');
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
}

// Initialize cart page when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.cartPage = new CartPage();
});
