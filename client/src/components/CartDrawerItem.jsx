import { useState } from "react";
import { useCart } from "../context/CartContext";
import ItemCounter from "./ItemCounter";

const CartDrawerItem = ({ product, disabled = false }) => {
    const { addProduct, removeProduct } = useCart();
    const [updating, setUpdating] = useState(false);
    const [removing, setRemoving] = useState(false);
    const isBusy = updating || removing || disabled;

    const lineTotal = Number(product.unitPrice) * Number(product.quantity);
    const modifierEntries = Object.entries(product.modifiers || {})
        .filter(
            ([key, value]) =>
                value !== undefined &&
                value !== null &&
                value !== "" &&
                value !== "merch"
        )
        .sort(
            ([, a], [, b]) =>
                (a?.sortOrder ?? Infinity) -
                (b?.sortOrder ?? Infinity)
        );

    const handleIncrease = async () => {
        if (isBusy) return;
        setUpdating(true);
        try {
            await addProduct({ ...product, quantity: 1 });
        } finally {
            setUpdating(false);
        }
    };

    const handleDecrease = async () => {
        if (isBusy || Number(product.quantity) <= 1) return;
        setUpdating(true);
        try {
            await addProduct({ ...product, quantity: -1 });
        } finally {
            setUpdating(false);
        }
    };

    const handleRemove = async () => {
        if (isBusy) return;
        setRemoving(true);
        try {
            await removeProduct(product.product_id, product.modifiers);
        } finally {
            setRemoving(false);
        }
    };

    return (
        <div className="flex gap-4 py-5 border-b border-[#CECECE]">
            <div className="relative shrink-0 self-start">
                <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-[100px] h-[100px] md:w-[115px] md:h-[115px] object-cover"
                />
                <ItemCounter
                    quantity={product.quantity}
                    onIncrease={handleIncrease}
                    onDecrease={handleDecrease}
                    disabled={isBusy}
                    className="mt-3 justify-center"
                />
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start gap-3">
                    <p className="font-atkinson-bold text-[14px] tracking-wider">
                        {product.name}
                    </p>
                    <p className="text-[var(--color-pink)] font-atkinson-bold text-[14px] whitespace-nowrap">
                        ${lineTotal.toFixed(2)}
                    </p>
                </div>
                <div className="mt-3 space-y-2">
                    {modifierEntries.map(([key, modifier]) => {
                        const value = modifier?.name ?? modifier;
                        const priceAdd = Number(modifier?.priceAdd || 0);
                        return (
                            <div key={key}>
                                <p className="font-atkinson-bold text-[11px] uppercase tracking-wider text-[var(--color-pink)]">
                                    {key}
                                </p>
                                <p className="font-atkinson-regular text-[12px] tracking-wider">
                                    {value}
                                    {priceAdd > 0 && ` (+$${priceAdd.toFixed(2)})`}
                                </p>
                            </div>
                        );
                    })}
                </div>
                <button
                    type="button"
                    onClick={handleRemove}
                    disabled={isBusy}
                    className="mt-3 text-[12px] underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {removing ? "Removing..." : "Remove"}
                </button>
            </div>
        </div>
    );
};

export default CartDrawerItem;
