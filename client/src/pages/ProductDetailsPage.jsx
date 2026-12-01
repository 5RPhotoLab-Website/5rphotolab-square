import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import HelpfulInformation from '../components/HelpfulInformation';
import OptionGroup from '../components/OptionGroup';
import ItemCounter from '../components/ItemCounter';
import { useCart } from '../context/CartContext';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const ProductDetailsPage = ({ products, merchandiseProducts }) => {
    const { id } = useParams();
    const { addProduct, openCart, isCartUpdating, cartNeedsSync } = useCart();
    const navigate = useNavigate();
    const [isAdded, setIsAdded] = useState(false);
    const [product, setProduct] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [selected, setSelected] = useState({});
    const [showNegativesError, setShowNegativesError] = useState(false);
    const mobileNegativesRef = useRef(null);


    // -----------------------------------------
    // FETCH PRODUCT
    // -----------------------------------------
    useEffect(() => {
        const fetchProduct = async () => {
            setProduct(null);
            const response = await fetch(
                `${API_BASE_URL}/api/products/get/${id}`
            );
            const data = await response.json();
            setProduct(data);
        };
        fetchProduct();
    }, [id]);

    // -----------------------------------------
    // DETERMINE PRODUCT TYPE FROM NAME
    // -----------------------------------------
    const productType = product?.name?.startsWith("Color ")
        ? "color"
        : product?.name?.startsWith("B&W ")
            ? "bw"
            : null;

    // -----------------------------------------
    // HARD-CODED TYPE GROUP
    // -----------------------------------------
    const typeGroup = {
        listName: "TYPE",
        type: "productType",
        choices: [
            {
                name: "Color (C-41)",
                type: "color",
                priceAdd: "0.00"
            },
            {
                name: "B&W",
                type: "bw",
                priceAdd: "0.00"
            }
        ]
    };

    // -----------------------------------------
    // BASE PRODUCT NAME
    // -----------------------------------------
    const getBaseName = (name) => {
        return name.replace(/^Color\s|^B&W\s/, "").trim();
    };

    // -----------------------------------------
    // SWITCH COLOR / B&W PRODUCT
    // -----------------------------------------
    const switchProductType = (type) => {
        if (!product || !products) return;

        const baseName = getBaseName(product.name);

        const prefix = type === "color"
            ? "Color"
            : "B&W";

        const matchingProduct = products.find(
            p => p.name === `${prefix} ${baseName}`
        );

        if (!matchingProduct) {
            return;
        }

        navigate(`/products/get/${matchingProduct.id}`);
    };


    // -----------------------------------------
    // INITIALIZE SQUARE MODIFIERS
    // -----------------------------------------
    useEffect(() => {
        if (!product) return;

        const initial = {};

        // product.modifiers?.forEach(group => {
        //     initial[group.listName] =
        //         group.choices?.[0]?.name ?? null;
        // });
        product.modifiers?.forEach(group => {
            const isSaveNegatives =
                group.listName?.trim().toLowerCase() ===
                "save my negatives";

            initial[group.listName] = isSaveNegatives
                ? null
                : group.choices?.[0]?.name ?? null;
        });

        // TYPE is based on the product name
        if (productType) {
            initial.TYPE =
                productType === "color"
                    ? "Color (C-41)"
                    : "B&W";
        }

        setSelected(initial);

    }, [product, productType]);

    useEffect(() => {
        const negativesGroup = product?.modifiers?.find(
            group =>
                group.listName?.trim().toLowerCase() ===
                "save my negatives"
        );

        if (
            negativesGroup &&
            selected[negativesGroup.listName]
        ) {
            setShowNegativesError(false);
        }
    }, [selected, product]);


    // -----------------------------------------
    // PRICE
    // -----------------------------------------
    const calculateUnitPriceAfterModifiers = () => {
        if (!product) return 0;

        let total = parseFloat(product.price) || 0;

        product.modifiers?.forEach(group => {
            const selectedName = selected[group.listName];

            const choice = group.choices.find(
                choice => choice.name === selectedName
            );

            if (choice) {
                total += parseFloat(choice.priceAdd) || 0;
            }
        });

        return total;
    };

    const calculateLineTotal = () => {
        return calculateUnitPriceAfterModifiers() * quantity;
    };

    // -----------------------------------------
    // ADD TO CART
    // -----------------------------------------
    const handleAddToCart = async () => {
        if (!product || isCartUpdating || cartNeedsSync) return;

        const saveNegativesGroup = product.modifiers?.find(
            group => group.listName?.trim().toLowerCase() === "save my negatives"
        );

        if (
            saveNegativesGroup &&
            !selected[saveNegativesGroup.listName]
        ) {
            setShowNegativesError(true);

            if (window.innerWidth < 768) {
                requestAnimationFrame(() => {
                    mobileNegativesRef.current?.scrollIntoView({
                        behavior: "smooth",
                        block: "center"
                    });
                });
            }

            return;
        }

        setShowNegativesError(false);

        // Build modifiers from the currently selected options.
        const modifiers = {};

        product.modifiers?.forEach((group, index) => {
            const selectedName = selected[group.listName];

            if (!selectedName) return;

            const selectedChoice = group.choices?.find(
                (choice) => choice.name === selectedName
            );

            if (!selectedChoice) return;

            modifiers[group.listName] = {
                modifierListId: group.modifierListId,
                modifierId: selectedChoice.id,
                name: selectedChoice.name,
                priceAdd: parseFloat(selectedChoice.priceAdd || 0),
                sortOrder: index,
            };
        });

        const unitPrice = calculateUnitPriceAfterModifiers();
        const lineTotal = unitPrice * quantity;
        const metaEventId = crypto.randomUUID();

        const cartProduct = {
            product_id: product.id,
            name: product.name,
            catalogPrice: parseFloat(product.price) || 0,
            unitPrice: unitPrice.toFixed(2),
            imageUrl: product.imageUrl,
            quantity,
            modifiers,
            variation_id: product.variationId,
            metaEventId,
        };

        // Add to your actual cart
        console.time("Add to cart API");

        // Start optimistic update
        const addRequest = addProduct(cartProduct);

        // Open drawer immediately
        openCart();

        // Wait for backend confirmation
        const added = await addRequest;

        if (!added) {
            console.error("Product was not added to cart");
            return;
        }

        setIsAdded(true);

        console.timeEnd("Add to cart API");


        // ==========================================
        // META PIXEL - ADD TO CART
        // ==========================================
        if (typeof window.fbq === "function") {
            window.fbq("track", "AddToCart", {
                content_ids: [
                    String(product.variationId)
                ],
                content_name: product.name,
                content_type: "product",
                value: lineTotal.toFixed(2),
                currency: "USD",
            },
                { eventID: metaEventId }
            );
        }

        // ==========================================
        // GOOGLE - ADD TO CART
        // ==========================================
        if (typeof window.gtag === "function") {
            window.gtag("event", "add_to_cart", {
                currency: "USD",
                value: lineTotal.toFixed(2),
                items: [
                    {
                        item_id: String(product.variationId),
                        item_name: product.name,
                        price: unitPrice,
                        quantity,
                    }
                ]
            });
        }

        setTimeout(() => {
            setIsAdded(false);
        }, 2000);
    };


    if (!product) return <div className="text-center min-h-screen flex items-center justify-center">Loading...</div>;
    const isMerch = merchandiseProducts?.some(m => m.id === product.id);


    return (
        <div className="bg-[#F5F5F5]">
            {/* Desktop */}
            <div className="hidden md:flex justify-center w-full px-6 pb-[25vh]">
                <div className="max-w-[62.5vw] grid grid-cols-2 gap-[12vw] items-start">

                    {/* LEFT COLUMN */}
                    <div className="flex flex-col">
                        <div className="flex relative space-x-5 mt-8">
                            <img src={product.imageUrl} alt="" className="w-[11vw] h-[20vh]" />

                            <div className="flex flex-col">
                                <p className="font-atkinson-bold text-[1vw] tracking-wider">
                                    {product.name}
                                </p>
                                <p className="font-atkinson-regular text-[0.8vw] tracking-wider mt-4">
                                    ${product.price}
                                </p>

                                <ItemCounter
                                    quantity={quantity}
                                    onIncrease={() => setQuantity((prev) => prev + 1)}
                                    onDecrease={() => setQuantity((prev) => (prev > 1 ? prev - 1 : 1))}
                                />
                            </div>
                        </div>

                        <div className="mt-8 flex justify-between">
                            <button
                                className={`w-[13vw] py-[0.5vh] border-4 rounded-[10px] tracking-wider text-[0.8vw] font-atkinson-regular cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed
                                    ${isAdded ? "bg-white" : "bg-[var(--color-blue)]"}`}
                                style={{ boxShadow: "0px 4px 0px rgba(33, 31, 34, 1)" }}
                                disabled={isCartUpdating || cartNeedsSync}
                                onClick={handleAddToCart}
                            >
                                <span className={`font-atkinson-bold ${isAdded ? 'text-[var(--color-blue)]' : 'text-black'}`}>
                                    {isAdded ? "ADDED TO CART " : "ADD TO CART "}
                                </span>
                                <span className={isAdded ? 'text-[var(--color-blue)]' : 'text-black'}>
                                    ${calculateLineTotal().toFixed(2)}
                                </span>
                            </button>

                            <button
                                className="px-[1.5vw] py-[0.5vh] border-4 rounded-[10px] bg-[#CECECE] tracking-wider text-[0.8vw] font-atkinson-regular cursor-pointer"
                                style={{ boxShadow: "0px 4px 0px rgba(33, 31, 34, 1)" }}
                                onClick={() => navigate('/mail-in')}
                            >
                                Continue Shopping
                            </button>
                        </div>
                        {showNegativesError && (
                            <p
                                role="alert"
                                className="text-red-500 font-atkinson-bold text-[0.8vw] mt-3"
                            >
                                * Please select Yes or No for Save My Negatives.
                            </p>
                        )}

                        <div className="w-full mt-8">
                            <HelpfulInformation page="product-details" product={product} />
                        </div>
                    </div>

                    {/* RIGHT COLUMN */}
                    <div className="flex flex-col">
                        {productType && (
                            <OptionGroup
                                key="TYPE"
                                title="TYPE"
                                modifierGroup={typeGroup}
                                selected={selected}
                                setSelected={setSelected}
                                switchProductType={switchProductType}
                                isProductType={true}
                            />
                        )}
                        {product.modifiers?.map((modifierGroup) => (
                            <OptionGroup
                                key={modifierGroup.listName}
                                title={modifierGroup.listName}
                                modifierGroup={modifierGroup}
                                selected={selected}
                                setSelected={setSelected}
                                showError={showNegativesError}
                            />
                        ))}
                    </div>

                </div>
            </div>



            {/* Mobile */}
            <div className="md:hidden p-4">
                <div className='flex relative space-x-5 mt-4'>
                    <img src={product.imageUrl} alt="" className='w-[192px] h-[192px]' />
                    <div className='flex flex-col'>
                        <p className='font-atkinson-bold text-[16px] tracking-wider'>{product.name}</p>
                        <p className='font-atkinson-regular text-[12px] tracking-wider mt-4'>${product.price}</p>
                        <ItemCounter
                            quantity={quantity}
                            onIncrease={() => setQuantity((prev) => prev + 1)}
                            onDecrease={() =>
                                setQuantity((prev) => (prev > 1 ? prev - 1 : 1))
                            }
                        />
                    </div>
                </div>


                {productType && (
                    <OptionGroup
                        key="TYPE"
                        title="TYPE"
                        modifierGroup={typeGroup}
                        selected={selected}
                        setSelected={setSelected}
                        switchProductType={switchProductType}
                        isProductType={true}
                    />
                )}
                {product.modifiers?.map((modifierGroup) => {
                    const isSaveNegatives =
                        modifierGroup.listName?.trim().toLowerCase() ===
                        "save my negatives";

                    return (
                        <div
                            key={modifierGroup.listName}
                            ref={isSaveNegatives ? mobileNegativesRef : null}
                        >
                            <OptionGroup
                                title={modifierGroup.listName}
                                modifierGroup={modifierGroup}
                                selected={selected}
                                setSelected={setSelected}
                                showError={showNegativesError}
                            />
                        </div>
                    );
                })}

                <div className="mb-8">
                    <HelpfulInformation page="product-details" product={product} />
                </div>

                {/* Mobile Fixed Add to Cart Bar */}
                <div className="fixed bottom-0 left-0 right-0 z-50  px-3 py-3 ">
                    <div className="flex items-center gap-2">

                        {/* X / Back */}
                        <button
                            onClick={() => navigate('/mail-in')}
                            className="w-[42px] h-[42px] flex items-center justify-center border-4 rounded-[10px] bg-[#CECECE] text-[20px] font-bold"
                            style={{
                                boxShadow: "0px 4px 0px rgba(33, 31, 34, 1)"
                            }}
                            aria-label="Back to mail-in"
                        >
                            ×
                        </button>

                        {/* Add to Cart */}
                        <button
                            className={`flex-1 h-[42px] border-4 rounded-[10px] tracking-wider text-[13px] font-atkinson-regular disabled:opacity-60 disabled:cursor-not-allowed
                                 ${isAdded ? 'bg-white' : 'bg-[var(--color-blue)]'}`}
                            style={{ boxShadow: "0px 4px 0px rgba(33, 31, 34, 1)" }}
                            disabled={isCartUpdating || cartNeedsSync}
                            onClick={handleAddToCart}
                        >
                            <span
                                className={`font-atkinson-bold ${isAdded
                                    ? 'text-[var(--color-blue)]'
                                    : 'text-black'
                                    }`}
                            >
                                {isAdded ? "ADDED TO CART" : "ADD TO CART"}
                            </span>

                            <span
                                className={
                                    isAdded
                                        ? 'text-[var(--color-blue)]'
                                        : 'text-black'
                                }
                            >
                                {" "}${calculateLineTotal().toFixed(2)}
                            </span>
                        </button>

                    </div>
                </div>
            </div>
        </div>


    )
}

export default ProductDetailsPage;