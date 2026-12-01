
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import useSquare from "../hooks/useSquare";
import {
    getReturnShippingFee,
    requiresReturnShipping
} from "../hooks/shipping";

import applePayIcon from "../assets/checkout/applePayIcon.svg";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const appId = import.meta.env.VITE_SQUARE_PROD_APP_ID;
const locationId = import.meta.env.VITE_SQUARE_PROD_LOCATION_ID;

const CartDrawerApplePay = ({
    merchandiseProducts,
    onProcessingChange,
    disabled = false
}) => {
    const { cart, sessionId, closeCart, isCartUpdating, cartNeedsSync } = useCart();
    const navigate = useNavigate();
    const loaded = useSquare();

    const paymentsRef = useRef(null);
    const applePayInstance = useRef(null);
    const paymentLock = useRef(false);
    const authorizedTotalRef = useRef(null);

    const [applePayReady, setApplePayReady] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const subtotal = cart.reduce(
        (sum, item) =>
            sum + Number(item.unitPrice) * Number(item.quantity),
        0
    );

    const shippingFee = getReturnShippingFee(
        cart,
        merchandiseProducts
    );

    const shippingRequired = requiresReturnShipping(
        cart,
        merchandiseProducts
    );

    const estimatedTotal = subtotal + shippingFee;

    const calculateTax = (contact) => {
        const isNY =
            contact?.countryCode?.toUpperCase() === "US" &&
            contact?.state?.trim().toUpperCase() === "NY";

        return isNY
            ? Math.round(subtotal * 0.08875 * 100) / 100
            : 0;
    };

    // Initialize Apple Pay whenever the cart total changes.
    useEffect(() => {
        if (!loaded || estimatedTotal <= 0 || isCartUpdating || cartNeedsSync) return;

        let cancelled = false;
        let instance = null;

        setApplePayReady(false);

        const initializeApplePay = async () => {
            try {
                const payments = window.Square.payments(
                    appId,
                    locationId
                );

                const paymentRequest = payments.paymentRequest({
                    countryCode: "US",
                    currencyCode: "USD",
                    requestBillingContact: true,
                    requestShippingContact: true,

                    total: {
                        amount: estimatedTotal.toFixed(2),
                        label: "5R Photo Lab"
                    }
                });

                paymentRequest.addEventListener(
                    "shippingcontactchanged",
                    (contact) => {
                        const tax = calculateTax(contact);

                        const newTotal =
                            subtotal + shippingFee + tax;

                        authorizedTotalRef.current =
                            newTotal.toFixed(2);

                        return {
                            taxLineItems: tax > 0
                                ? [{
                                    label: "Sales Tax",
                                    amount: tax.toFixed(2)
                                }]
                                : [],

                            total: {
                                amount: newTotal.toFixed(2),
                                label: "5R Photo Lab"
                            }
                        };
                    }
                );

                instance = await payments.applePay(
                    paymentRequest
                );

                if (cancelled) {
                    await instance.destroy?.();
                    return;
                }

                paymentsRef.current = payments;
                applePayInstance.current = instance;
                setApplePayReady(true);

            } catch (err) {
                if (!cancelled) {
                    console.log("Apple Pay unavailable:", err);
                    setApplePayReady(false);
                }
            }
        };

        initializeApplePay();

        return () => {
            cancelled = true;
            applePayInstance.current = null;
            instance?.destroy?.();
        };

    }, [loaded, subtotal, shippingFee, shippingRequired, isCartUpdating, cartNeedsSync]);

    const getCookie = (name) => {
        const match = document.cookie
            .split("; ")
            .find((cookie) => cookie.startsWith(`${name}=`));

        return match
            ? decodeURIComponent(match.substring(name.length + 1))
            : undefined;
    };

    const formatAddress = (contact) => ({
        address_line1: contact?.addressLines?.[0] || "",
        address_line2: contact?.addressLines?.[1] || "",
        city: contact?.city || "",
        state: contact?.state || "",
        zip: contact?.postalCode || "",
        country: contact?.countryCode || ""
    });

    const isCompleteAddress = (address) =>
        address.address_line1.trim() &&
        address.city.trim() &&
        address.state.trim() &&
        address.zip.trim() &&
        address.country.trim();

    const handleApplePay = async () => {
        if (
            paymentLock.current ||
            disabled ||
            !sessionId ||
            !applePayInstance.current ||
            cart.length === 0
        ) return;

        paymentLock.current = true;

        setLoading(true);
        setError("");
        onProcessingChange?.(true);

        authorizedTotalRef.current =
            estimatedTotal.toFixed(2);

        let paymentSubmitted = false;

        try {
            // Must be called directly from the click handler.
            const result =
                await applePayInstance.current.tokenize();

            if (result.status !== "OK") {
                throw new Error(
                    result.errors?.[0]?.message ||
                    "Apple Pay was not completed."
                );
            }

            const billingContact = result.details?.billing;
            const shippingContact =
                result.details?.shipping?.contact;

            if (!billingContact) {
                throw new Error(
                    "Apple Pay did not return billing information."
                );
            }

            const givenName =
                billingContact.givenName ||
                shippingContact?.givenName ||
                "";

            const familyName =
                billingContact.familyName ||
                shippingContact?.familyName ||
                "";

            const fullName = [
                givenName,
                familyName
            ].filter(Boolean).join(" ");

            const email =
                billingContact.email ||
                shippingContact?.email ||
                "";

            const phoneNumber =
                billingContact.phone ||
                shippingContact?.phone ||
                "";

            if (!fullName || !email || !phoneNumber) {
                throw new Error(
                    "Please complete your contact information in Apple Pay."
                );
            }

            const billing = formatAddress(billingContact);

            if (!isCompleteAddress(billing)) {
                throw new Error(
                    "Please provide a complete billing address."
                );
            }

            let appleShipping = null;

            if (shippingRequired) {
                if (!shippingContact) {
                    throw new Error(
                        "Please provide a shipping address."
                    );
                }

                appleShipping = {
                    full_name: [
                        shippingContact.givenName,
                        shippingContact.familyName
                    ].filter(Boolean).join(" "),

                    ...formatAddress(shippingContact)
                };

                if (!isCompleteAddress(appleShipping)) {
                    throw new Error(
                        "Please provide a complete shipping address."
                    );
                }
            }

            // Calculate tax using the correct final address.
            const taxContact = shippingRequired
                ? shippingContact
                : billingContact;

            const tax = calculateTax(taxContact);

            const finalTotal =
                subtotal + shippingFee + tax;

            // Never charge an amount different from the
            // amount presented in the Apple Pay sheet.
            if (
                finalTotal.toFixed(2) !==
                authorizedTotalRef.current
            ) {
                throw new Error(
                    "Your billing or shipping address changed the order total. Please use Continue to payment to complete your order."
                );
            }

            const verificationDetails = {
                amount: finalTotal.toFixed(2),
                currencyCode: "USD",
                intent: "CHARGE",

                billingContact: {
                    givenName,
                    familyName,
                    email,
                    phone: phoneNumber,

                    addressLines: [
                        billing.address_line1,
                        billing.address_line2
                    ].filter(Boolean),

                    city: billing.city,
                    state: billing.state,
                    countryCode: billing.country,
                    postalCode: billing.zip
                }
            };

            const verificationResult =
                await paymentsRef.current.verifyBuyer(
                    result.token,
                    verificationDetails
                );

            if (!verificationResult?.token) {
                throw new Error(
                    "We couldn't verify your payment."
                );
            }

            // Existing backend payment endpoint.
            paymentSubmitted = true;

            const response = await fetch(
                `${API_BASE_URL}/api/orders/pay`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                        "x-session-id": sessionId
                    },

                    body: JSON.stringify({
                        sourceId: result.token,
                        verificationToken:
                            verificationResult.token,

                        full_name: fullName,
                        phone_number: phoneNumber,
                        email,

                        billing,

                        shipping: {
                            requested: shippingRequired,
                            ...(shippingRequired
                                ? appleShipping
                                : {})
                        },

                        notes: "",
                        discountCode: null,

                        fbp: getCookie("_fbp"),
                        fbc: getCookie("_fbc")
                    })
                }
            );

            const json = await response.json();

            if (!response.ok || !json.success) {
                throw new Error(
                    json.error ||
                    "Unable to complete your payment."
                );
            }

            closeCart();

            navigate(
                `/order/confirmation?orderId=${json.orderId}`
            );

        } catch (err) {
            console.error("Express Apple Pay error:", err);

            setError(
                paymentSubmitted
                    ? "We couldn't confirm your payment. Please check your email or contact us before trying again."
                    : err.message || "Apple Pay was not completed."
            );

        } finally {
            paymentLock.current = false;
            setLoading(false);
            onProcessingChange?.(false);
        }
    };

    if (!applePayReady) return null;

    return (
        <div className="w-full">

            {/* Express checkout divider */}
            <div className="flex items-center my-3">
                <div className="flex-1 border-t border-[#CECECE]" />

                <span className="mx-4 text-[11px] text-[#9C9C9C] tracking-wider">
                    OR
                </span>

                <div className="flex-1 border-t border-[#CECECE]" />
            </div>

            {/* Apple Pay button */}
            <button
                type="button"
                onClick={handleApplePay}
                disabled={
                    loading ||
                    disabled ||
                    !sessionId ||
                    cart.length === 0
                }
                className="w-full rounded-[10px] bg-[#211F22] text-white text-[16px] font-atkinson-bold tracking-wider py-3 flex items-center justify-center cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
                {loading ? (
                    "Finalizing your order..."
                ) : (
                    <>
                        Pay with

                        <img
                            src={applePayIcon}
                            alt="Apple Pay"
                            className="ml-3 h-[22px]"
                        />
                    </>
                )}
            </button>

            {error && (
                <p
                    role="alert"
                    className="mt-2 text-[12px] text-red-500"
                >
                    {error}
                </p>
            )}

        </div>
    );
};

export default CartDrawerApplePay;
