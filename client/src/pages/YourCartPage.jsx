import { useState, useRef } from "react";
import ItemCart from "../components/ItemCart.jsx";
import HelpfulInformation from "../components/HelpfulInformation.jsx";
import { useNavigate } from "react-router-dom";
import { useCart } from '../context/CartContext';
import { getReturnShippingFee } from "../hooks/shipping.js";

const YourCartPage = ({ merchandiseProducts }) => {
    const navigate = useNavigate();
    const { cart, removeProduct, addProduct, sessionId, isCartUpdating, cartNeedsSync, cartError, refreshCart } = useCart();
    const [notes, setNotes] = useState("");
    const [loading, setLoading] = useState(false);
    const [updating, setUpdating] = useState(false);
    const updatingRef = useRef(false);
    const [error, setError] = useState(null);

    const totalItems = cart.reduce((total, product) => total + product.quantity, 0);
    const orderTotal = cart.reduce((sum, product) => sum + product.unitPrice * product.quantity, 0);
    const shippingFee = getReturnShippingFee(cart, merchandiseProducts);
    const estimatedTotal = orderTotal + shippingFee;

    const handleUpdateProduct = async (product) => {
        if (updatingRef.current || loading || isCartUpdating || cartNeedsSync) return false;

        updatingRef.current = true;
        setUpdating(true);

        try {
            return await addProduct(product);
        } finally {
            updatingRef.current = false;
            setUpdating(false);
        }
    };

    const handleCheckout = async () => {
        if (loading || updatingRef.current || isCartUpdating || cartNeedsSync || cart.length === 0) return;

        setLoading(true);
        setError(null);
        navigate("/checkout");
    };

    const shouldScroll = cart.length > 2;

    return (
        <div className="bg-[#F5F5F5]">
            {cartError && <p role="alert" className="text-center text-red-600 py-2">{cartError}</p>}
            {cartNeedsSync && !isCartUpdating && <button onClick={refreshCart} className="block mx-auto underline py-2">Refresh cart</button>}
            {/* Desktop */}
            <div className="hidden md:flex flex-col items-center justify-center max-w-[72vw] mx-auto pb-[35vh]">
                {/* Header */}
                <div className="flex w-full items-center justify-center font-atkinson-bold tracking-wider mt-5">
                    {cart.length === 0 ? (
                        ""
                    ) : (
                        <h1 className="text-[1.641vw] text-[#211F22] ml-auto">Your Cart</h1>
                    )}
                    {totalItems > 0 && (
                        <p className="ml-auto text-[0.8vw] text-[var(--color-pink)]">
                            {totalItems} {totalItems === 1 ? "ITEM" : "ITEMS"}
                        </p>
                    )}
                </div>

                <div className="flex w-full">
                    <div className="w-[29.167vw] ml-30 pt-5">
                        <div className={`pr-5 ${shouldScroll ? "max-h-[50vh] overflow-y-auto" : ""}`}>
                            {cart.length === 0 ? (
                                <p className="mt-10 text-center font-atkinson-bold text-[1vw]">
                                    Your cart is empty
                                </p>
                            ) : (
                                cart.map((product) => (
                                    <ItemCart
                                        key={product.product_id + JSON.stringify(product.modifiers)}
                                        product={product}
                                        removeProduct={removeProduct}
                                        addProduct={handleUpdateProduct}
                                        disabled={isCartUpdating || cartNeedsSync}
                                    />
                                ))
                            )}
                        </div>

                        <HelpfulInformation />
                    </div>

                    <div className="ml-auto max-w-[26.042vw]">
                        <div className="mt-10 tracking-wider font-atkinson-bold text-[0.8vw]">
                            <div className="flex justify-between">
                                <p>Subtotal</p>
                                <p>${orderTotal.toFixed(2)}</p>
                            </div>

                            {shippingFee > 0 && (
                                <div>
                                    <div className="flex justify-between mt-3">
                                        <p>Shipping to You</p>
                                        <p>${shippingFee.toFixed(2)}</p>
                                    </div>
                                    <div>
                                        <p className="font-atkinson-regular text-[0.6vw] tracking-wider">
                                            Flat-rate shipping for mailing your negatives, <br /> prints, or merchandise to your address.
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="flex justify-between mt-4">
                                <h1 className="text-[var(--color-pink)]">
                                    Estimated order total
                                </h1>
                                <p>${estimatedTotal.toFixed(2)}</p>
                            </div>
                        </div>
                        <p className="text-[var(--color-pink)] text-[0.6vw] tracking-wider">
                            Additional taxes and fees will be calculated at checkout
                        </p>

                        {/* Checkout Actions */}
                        <div className="mt-14 flex justify-between mb-8 gap-5">
                            <button
                                className='w-[13vw] py-[0.5vh] border-4 rounded-[10px] bg-[var(--color-blue)] tracking-wider text-[0.8vw] font-atkinson-regular disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer'
                                style={{ boxShadow: "0px 4px 0px rgba(33, 31, 34, 1)" }}
                                onClick={handleCheckout}
                                disabled={loading || updating || isCartUpdating || cartNeedsSync || cart.length === 0}
                            >
                                <span className='font-atkinson-bold text-white'>
                                    {loading ? "Redirecting..." : updating ? "Updating cart..." : "Continue to payment"}
                                </span>
                            </button>
                            <button
                                className='w-[9.844vw] py-[0.5vh] border-4 rounded-[10px] bg-[var(--color-green)] border-[var(--color-green)] tracking-wider text-[0.8vw] font-atkinson-regular cursor-pointer'
                                style={{ boxShadow: "0px 4px 0px rgba(33, 31, 34, 1)" }}
                                onClick={() => navigate('/mail-in')}
                            >
                                Add more items
                            </button>
                        </div>
                    </div>
                </div>
            </div>








            {/* Mobile */}
            <div className="md:hidden p-4">
                {/* Header */}
                <div className="flex justify-between font-atkinson-bold items-center tracking-wider mt-5">
                    <h1 className="text-[31.5px] text-[#211F22]">Your Cart</h1>
                    {totalItems > 0 && (
                        <p className="text-[12px] text-[var(--color-pink)]">
                            {totalItems} {totalItems === 1 ? "ITEM" : "ITEMS"}
                        </p>
                    )}
                </div>

                {/* Cart Items */}
                {cart.length === 0 ? (
                    <p className="mt-10 text-center">Your cart is empty</p>
                ) : (
                    cart.map((product) => (
                        <ItemCart
                            key={product.product_id + JSON.stringify(product.modifiers)}
                            product={product}
                            removeProduct={removeProduct}
                            addProduct={handleUpdateProduct}
                            disabled={isCartUpdating || cartNeedsSync}
                        />
                    ))
                )}

                {/* Quick Actions */}
                <div className="mt-10 flex justify-between mb-8">
                    <button
                        className='w-[55vw] h-[35px] border-4 rounded-[10px] bg-[var(--color-blue)] tracking-wider text-[12px] font-atkinson-regular disabled:opacity-50 disabled:cursor-not-allowed'
                        style={{ boxShadow: "0px 4px 0px rgba(33, 31, 34, 1)" }}
                        onClick={handleCheckout}
                        disabled={loading || updating || isCartUpdating || cartNeedsSync || cart.length === 0}
                    >
                        <span className='font-atkinson-bold text-white'>
                            {loading ? "Redirecting..." : updating ? "Updating cart..." : "Continue to payment"}
                        </span>
                    </button>
                    <button
                        className='w-[33vw] h-[35px] border-4 rounded-[10px] bg-[var(--color-green)] border-[var(--color-green)] tracking-wider text-[12px] font-atkinson-regular'
                        style={{ boxShadow: "0px 4px 0px rgba(33, 31, 34, 1)" }}
                        onClick={() => navigate('/mail-in')}
                    >
                        Add more items
                    </button>
                </div>

                <div className="mt-10 tracking-wider font-atkinson-bold text-[14px]">
                    <div className="flex justify-between">
                        <p>Subtotal</p>
                        <p>${orderTotal.toFixed(2)}</p>
                    </div>

                    {shippingFee > 0 && (
                        <div>
                            <div className="flex justify-between mt-3">
                                <p>Shipping to You</p>
                                <p>${shippingFee.toFixed(2)}</p>
                            </div>
                            <div>
                                <p className="font-atkinson-regular text-[10px] tracking-wider">
                                    Flat-rate shipping for mailing your negatives, <br /> prints, or merchandise to your address.
                                </p>
                            </div>
                        </div>
                    )}

                    <div className="flex justify-between mt-4">
                        <h1 className="text-[var(--color-pink)]">
                            Estimated order total
                        </h1>
                        <p>${estimatedTotal.toFixed(2)}</p>
                    </div>
                </div>
                <p className="text-[var(--color-pink)] text-[10px] tracking-wider">
                    Additional taxes and fees will be calculated at checkout
                </p>

                <HelpfulInformation />

            </div>
        </div>
    );
};

export default YourCartPage;