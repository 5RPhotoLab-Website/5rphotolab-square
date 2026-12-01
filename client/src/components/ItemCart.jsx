
import ItemCounter from "./ItemCounter";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

const ItemCart = ({
    product,
    addProduct,
    removeProduct,
    disabled = false
}) => {
    const navigate = useNavigate();
    const [updating, setUpdating] = useState(false);

    const isBusy = updating || disabled;

    const lineTotal = (
        Number(product.unitPrice) * Number(product.quantity)
    ).toFixed(2);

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
            await addProduct({
                ...product,
                quantity: 1
            });
        } finally {
            setUpdating(false);
        }
    };

    const handleDecrease = async () => {
        if (isBusy) return;

        setUpdating(true);

        try {
            await addProduct({
                ...product,
                quantity: -1
            });
        } finally {
            setUpdating(false);
        }
    };

    return (
        <div className="mt-8">
            <div className="flex justify-between">
                <div
                    className="tracking-wider cursor-pointer"
                    onClick={() =>
                        navigate(`/products/get/${product.product_id}`)
                    }
                >
                    <p className="font-atkinson-bold text-[12px] md:text-[0.8vw]">
                        {product.name}
                    </p>

                    <p className="font-atkinson-regular text-[12px] md:text-[0.8vw]">
                        {product.quantity > 1
                            ? `$${product.catalogPrice} × ${product.quantity}`
                            : `$${product.catalogPrice}`}
                    </p>
                </div>

                <p className="text-[var(--color-pink)] font-atkinson-bold text-[12px] md:text-[0.8vw] tracking-wider">
                    ${lineTotal}
                </p>
            </div>

            <div className="flex mt-3 space-x-7">
                <div className="flex flex-col items-center -space-y-6">
                    <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-[110px] h-[110px] cursor-pointer"
                        onClick={() =>
                            navigate(`/products/get/${product.product_id}`)
                        }
                    />

                    <ItemCounter
                        quantity={product.quantity}
                        onIncrease={handleIncrease}
                        onDecrease={handleDecrease}
                        disabled={isBusy}
                    />
                </div>

                <div className="flex flex-col">
                    {modifierEntries.map(([key, modifier]) => {
                        const value = modifier?.name ?? modifier;
                        const priceAdd = parseFloat(
                            modifier?.priceAdd || 0
                        );

                        let title = key;

                        return (
                            <div key={key} className="mt-1">
                                <h1 className="font-atkinson-bold text-[12px] md:text-[0.8vw] tracking-wider text-[var(--color-pink)] uppercase">
                                    {title}
                                </h1>

                                <p className="font-atkinson-regular text-[12px] md:text-[0.8vw] tracking-wider">
                                    {value}

                                    {priceAdd > 0 &&
                                        ` (+$${priceAdd.toFixed(2)})`}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default ItemCart;
