
import {
    createContext,
    useContext,
    useState,
    useEffect,
    useRef
} from "react";
import { v4 as uuidv4 } from "uuid";

const CartContext = createContext();
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// Match modifiers the same way as the backend
const normalizeModifiers = (modifiers = {}) => {
    return Object.fromEntries(
        Object.entries(modifiers)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([key, value]) => [
                key,
                typeof value === "object" && value !== null
                    ? {
                        modifierListId: value.modifierListId,
                        modifierId: value.modifierId,
                    }
                    : value
            ])
    );
};

const isSameModifiers = (a = {}, b = {}) => {
    return (
        JSON.stringify(normalizeModifiers(a)) ===
        JSON.stringify(normalizeModifiers(b))
    );
};

export const CartProvider = ({ children }) => {
    const [cart, setCart] = useState([]);
    const [sessionId, setSessionId] = useState(null);
    const [isCartOpen, setIsCartOpen] = useState(false);

    const [isCartUpdating, setIsCartUpdating] = useState(true);
    const [cartError, setCartError] = useState("");
    const [cartNeedsSync, setCartNeedsSync] = useState(true);

    const updatingRef = useRef(true);
    const needsSyncRef = useRef(true);

    const openCart = () => setIsCartOpen(true);
    const closeCart = () => setIsCartOpen(false);

    const setSyncRequired = (required) => {
        needsSyncRef.current = required;
        setCartNeedsSync(required);
    };

    // Initialize session
    useEffect(() => {
        let session = localStorage.getItem("cart_session_id");

        if (!session) {
            session = uuidv4();
            localStorage.setItem("cart_session_id", session);
        }

        setSessionId(session);
    }, []);

    // Fetch authoritative cart from backend
    const fetchServerCart = async () => {
        const res = await fetch(`${API_BASE_URL}/api/cart`, {
            headers: { "x-session-id": sessionId },
            cache: "no-store",
        });

        if (!res.ok) {
            throw new Error("Failed to fetch cart");
        }

        const data = await res.json();
        const products = data.cart?.cart_data?.products;

        if (!Array.isArray(products)) {
            throw new Error("Invalid cart response");
        }

        setCart(products);
        setSyncRequired(false);
    };

    // Initial cart loading
    useEffect(() => {
        if (!sessionId) return;

        const fetchCart = async () => {
            try {
                await fetchServerCart();
            } catch (err) {
                console.error("Failed to fetch cart:", err);
                setCartError("Unable to load your cart. Please try again.");
                setSyncRequired(true);
            } finally {
                updatingRef.current = false;
                setIsCartUpdating(false);
            }
        };

        fetchCart();
    }, [sessionId]);

    // Recover after an unsuccessful cart request
    const recoverCart = async (previousCart) => {
        setCart(previousCart);
        setSyncRequired(true);

        try {
            await fetchServerCart();
            setCartError(
                "We couldn't confirm your update. Please review your cart."
            );
        } catch (err) {
            setCartError(
                "Unable to sync your cart. Please refresh your cart before checkout."
            );
        }
    };

    // Optimistic add or update
    const addProduct = async (product) => {
        if (
            !sessionId ||
            updatingRef.current ||
            needsSyncRef.current
        ) {
            return false;
        }

        updatingRef.current = true;
        setIsCartUpdating(true);
        setCartError("");

        const previousCart = cart;
        const quantity = Number(product.quantity);

        // Immediately update the frontend cart
        setCart((currentCart) => {
            const products = [...currentCart];

            const existingIndex = products.findIndex(
                (p) =>
                    p.product_id === product.product_id &&
                    isSameModifiers(p.modifiers, product.modifiers)
            );

            if (existingIndex > -1) {
                const newQuantity =
                    Number(products[existingIndex].quantity) + quantity;

                if (newQuantity <= 0) {
                    products.splice(existingIndex, 1);
                } else {
                    products[existingIndex] = {
                        ...products[existingIndex],
                        quantity: newQuantity,
                    };
                }
            } else if (quantity > 0) {
                const { metaEventId, ...cartItem } = product;

                products.push({
                    ...cartItem,
                    quantity,
                });
            }

            return products;
        });

        // Save to backend in the background
        try {
            const res = await fetch(`${API_BASE_URL}/api/cart/add`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-session-id": sessionId,
                },
                body: JSON.stringify({
                    ...product,
                    quantity,
                }),
            });

            if (!res.ok) {
                throw new Error(`Failed to add product: ${res.status}`);
            }

            const data = await res.json();
            const products = data.cart?.cart_data?.products;

            if (!Array.isArray(products)) {
                throw new Error("Invalid cart response");
            }

            // Backend remains the source of truth
            setCart(products);

            return true;
        } catch (err) {
            console.error("Failed to add product:", err);

            await recoverCart(previousCart);

            return false;
        } finally {
            updatingRef.current = false;
            setIsCartUpdating(false);
        }
    };

    // Refresh cart
    const refreshCart = async () => {
        if (!sessionId || updatingRef.current) return;

        updatingRef.current = true;
        setIsCartUpdating(true);
        setCartError("");

        try {
            await fetchServerCart();
        } catch (err) {
            console.error("Failed to refresh cart:", err);
            setSyncRequired(true);
            setCartError("Unable to refresh your cart. Please try again.");
        } finally {
            updatingRef.current = false;
            setIsCartUpdating(false);
        }
    };

    // Optimistic remove
    const removeProduct = async (product_id, modifiers) => {
        if (
            !sessionId ||
            updatingRef.current ||
            needsSyncRef.current
        ) {
            return false;
        }

        updatingRef.current = true;
        setIsCartUpdating(true);
        setCartError("");

        const previousCart = cart;

        // Remove immediately from frontend
        setCart((currentCart) =>
            currentCart.filter(
                (p) =>
                    !(
                        p.product_id === product_id &&
                        isSameModifiers(p.modifiers, modifiers)
                    )
            )
        );

        try {
            const res = await fetch(`${API_BASE_URL}/api/cart/remove`, {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                    "x-session-id": sessionId,
                },
                body: JSON.stringify({ product_id, modifiers }),
            });

            if (!res.ok) {
                throw new Error(`Failed to remove product: ${res.status}`);
            }

            const data = await res.json();
            const products = data.cart?.cart_data?.products;

            if (!Array.isArray(products)) {
                throw new Error("Invalid cart response");
            }

            setCart(products);

            return true;
        } catch (err) {
            console.error("Failed to remove product:", err);

            await recoverCart(previousCart);

            return false;
        } finally {
            updatingRef.current = false;
            setIsCartUpdating(false);
        }
    };

    return (
        <CartContext.Provider
            value={{
                cart,
                addProduct,
                removeProduct,
                sessionId,
                refreshCart,
                isCartOpen,
                openCart,
                closeCart,
                isCartUpdating,
                cartError,
                cartNeedsSync,
            }}
        >
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => useContext(CartContext);
