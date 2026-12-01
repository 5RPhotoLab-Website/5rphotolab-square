import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useLocation } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { getReturnShippingFee } from "../hooks/shipping";
import CartDrawerItem from "./CartDrawerItem";
import CartDrawerApplePay from "./CartDrawerApplePay";

const CartDrawer = ({ merchandiseProducts }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const drawerRef = useRef(null);
    const closeButtonRef = useRef(null);
    const { cart, isCartOpen, closeCart, isCartUpdating, cartNeedsSync, cartError, refreshCart } = useCart();
    const [applePayProcessing, setApplePayProcessing] = useState(false);
    const processingRef = useRef(false);
    const cartBusy = isCartUpdating || cartNeedsSync || applePayProcessing;

    const totalItems = cart.reduce((sum, product) => sum + Number(product.quantity), 0);
    const subtotal = cart.reduce((sum, product) => sum + Number(product.unitPrice) * Number(product.quantity), 0);
    const shippingFee = getReturnShippingFee(cart, merchandiseProducts);
    const estimatedTotal = subtotal + shippingFee;

    const handleProcessingChange = (processing) => {
        processingRef.current = processing;
        setApplePayProcessing(processing);
    };

    const handleClose = () => {
        if (!processingRef.current) navigate("/mail-in"); closeCart();
    };

    useEffect(() => {
        if (!processingRef.current) closeCart();
    }, [location.pathname]);

    useEffect(() => {
        if (!isCartOpen) return;
        const previousOverflow = document.body.style.overflow;
        const previousFocus = document.activeElement;
        document.body.style.overflow = "hidden";
        closeButtonRef.current?.focus();

        const handleKeyDown = (event) => {
            if (event.key === "Escape" && !processingRef.current) closeCart();
            if (event.key !== "Tab") return;
            const focusable = drawerRef.current?.querySelectorAll(
                'button:not([disabled]), a[href], input:not([disabled]), [tabindex="0"]'
            );
            if (!focusable?.length) {
                event.preventDefault();
                drawerRef.current?.focus();
                return;
            }
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (!drawerRef.current.contains(document.activeElement)) {
                event.preventDefault();
                (event.shiftKey ? last : first).focus();
            } else if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", handleKeyDown);
            previousFocus?.focus();
        };
    }, [isCartOpen]);

    const handleCheckout = () => {
        if (cartBusy || processingRef.current || !cart.length) return;
        closeCart();
        navigate("/checkout");
    };

    const handleViewCart = () => {
        if (cartBusy || processingRef.current) return;
        closeCart();
        navigate("/cart");
    };

    return createPortal(
        <div aria-hidden={!isCartOpen} className={`fixed inset-0 z-[1000] ${isCartOpen ? "pointer-events-auto" : "pointer-events-none"}`}>
            <div onClick={handleClose} className={`absolute inset-0 bg-black/40 transition-opacity duration-200 ${isCartOpen ? "opacity-100" : "opacity-0"}`} />
            <aside
                ref={drawerRef}
                tabIndex={-1}
                role="dialog"
                aria-modal={isCartOpen ? true : undefined}
                aria-labelledby="cart-drawer-title"
                className={`absolute top-0 right-0 w-full md:w-[460px] h-[100dvh] bg-[#F5F5F5] flex flex-col font-atkinson-regular transition-transform duration-200 ease-in-out ${isCartOpen ? "translate-x-0 shadow-2xl" : "translate-x-full invisible"}`}
            >
                <div className="flex items-center justify-between px-5 py-5 border-b border-[#CECECE] shrink-0">
                    <h2 id="cart-drawer-title" className="font-atkinson-bold text-[22px] tracking-wider">Your Cart ({totalItems})</h2>
                    <button ref={closeButtonRef} type="button" aria-label="Close cart" onClick={handleClose} disabled={applePayProcessing} className="text-3xl cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">×</button>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5">
                    {cart.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center gap-4">
                            <p>Your cart is empty.</p>
                            <button type="button" onClick={handleClose} className="underline cursor-pointer">Continue shopping</button>
                        </div>
                    ) : cart.map(product => (
                        <CartDrawerItem
                            key={product.product_id + JSON.stringify(product.modifiers)}
                            product={product}
                            disabled={cartBusy}
                        />
                    ))}
                </div>

                {isCartUpdating && <p role="status" className="px-5 py-2 text-sm">Updating your cart...</p>}
                {cartError && <p role="alert" className="px-5 py-2 text-sm text-red-600">{cartError}</p>}
                {cartNeedsSync && !isCartUpdating && <button onClick={refreshCart} className="underline py-2">Refresh cart</button>}
                {cart.length > 0 && (
                    <div className="shrink-0 max-h-[65dvh] overflow-y-auto overscroll-contain border-t border-[#CECECE] bg-[#F5F5F5] px-5 pt-5" style={{ paddingBottom: "max(24px, env(safe-area-inset-bottom))" }}>
                        <div className="space-y-2 text-[14px] tracking-wider">
                            <div className="flex justify-between"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
                            {shippingFee > 0 && <>
                                <div className="flex justify-between"><span>Shipping to You</span><span>${shippingFee.toFixed(2)}</span></div>
                                <p className="text-[12px] text-[#777]">Flat-rate shipping for mailing your negatives, prints or merchandise to you.</p>
                            </>}
                            <div className="flex justify-between border-t border-[#CECECE] pt-2 font-atkinson-bold"><span>Estimated total</span><span>${estimatedTotal.toFixed(2)}</span></div>
                            <p className="text-[12px] text-[#777]">Taxes calculated at payment. Discount codes can be applied at regular checkout.</p>
                        </div>
                        <button type="button" onClick={handleCheckout} disabled={cartBusy} className="mt-4 w-full rounded-xl bg-[var(--color-blue)] border-4 border-black text-white py-3 font-atkinson-bold tracking-wider cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed" style={{ boxShadow: "0px 4px 0px rgba(0, 0, 0, 1)" }}>{isCartUpdating ? "UPDATING CART..." : "CONTINUE TO PAYMENT"}</button>
                        {isCartOpen && (
                            <CartDrawerApplePay merchandiseProducts={merchandiseProducts} onProcessingChange={handleProcessingChange} disabled={cartBusy} />
                        )}
                        <div className="flex flex-col items-center gap-2 mt-4 text-[13px]">
                            <button type="button" onClick={handleViewCart} disabled={cartBusy} className="underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">View full cart</button>
                            <button type="button" onClick={handleClose} disabled={applePayProcessing} className="cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">Continue shopping</button>
                        </div>
                    </div>
                )}
            </aside>
        </div>,
        document.body
    );
};

export default CartDrawer;
