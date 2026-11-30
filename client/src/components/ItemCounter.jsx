// const ItemCounter = ({ quantity, onIncrease, onDecrease, disabled = false }) => {
//   return (
//     <>
//       {/* Desktop */}
//       <div className="hidden md:flex items-center space-x-3 mt-10">
//         <button
//           onClick={onDecrease}
//           className="w-[1.5vw] h-[2.5vh] border-2 rounded-[6px] bg-[#EEEDED] flex items-center justify-center cursor-pointer"
//           style={{ boxShadow: "0px 2px 0px rgba(0, 0, 0, 1)" }}
//         >
//           <span className="font-atkinson-regular text-[0.8vw]">-</span>
//         </button>

//         <span className="font-atkinson-regular text-[0.8vw]">
//           {quantity}
//         </span>

//         <button
//           onClick={onIncrease}
//           // disabled={disabled}
//           className="w-[1.5vw] h-[2.5vh] border-2 rounded-[6px] bg-[#CECECE] flex items-center justify-center cursor-pointer"
//           style={{ boxShadow: "0px 2px 0px rgba(0, 0, 0, 1)" }}
//         >
//           <span className="font-atkinson-regular text-[0.8vw]">+</span>
//         </button>
//       </div>

//       {/* Mobile */}
//       <div className="md:hidden flex items-center space-x-3 mt-10">
//         <button
//           onClick={onDecrease}
//           className="w-[23px] h-[22px] border-2 rounded-[6px] bg-[#EEEDED] flex items-center justify-center cursor-pointer"
//           style={{ boxShadow: "0px 2px 0px rgba(0, 0, 0, 1)" }}
//         >
//           <span className="font-atkinson-regular text-[12px]">-</span>
//         </button>

//         <span className="font-atkinson-regular text-[12px]">
//           {quantity}
//         </span>

//         <button
//           onClick={onIncrease}
//           // disabled={disabled}
//           className="w-[23px] h-[22px] border-2 rounded-[6px] bg-[#CECECE] flex items-center justify-center cursor-pointer"
//           style={{ boxShadow: "0px 2px 0px rgba(0, 0, 0, 1)" }}
//         >
//           <span className="font-atkinson-regular text-[12px]">+</span>
//         </button>
//       </div>
//     </>
//   );
// };

// export default ItemCounter;


const ItemCounter = ({
    quantity,
    onIncrease,
    onDecrease,
    disabled = false,
    className = "mt-10"
}) => {
    return (
        <div className={`flex items-center space-x-3 ${className}`}>

            {/* Decrease */}
            <button
                type="button"
                onClick={onDecrease}
                disabled={disabled}
                aria-label="Decrease quantity"
                className="w-[23px] h-[22px] md:w-[1.5vw] md:h-[2.5vh] border-2 rounded-[6px] bg-[#EEEDED] flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                    boxShadow: "0px 2px 0px rgba(0, 0, 0, 1)"
                }}
            >
                <span className="font-atkinson-regular text-[12px] md:text-[0.8vw]">
                    -
                </span>
            </button>

            {/* Quantity */}
            <span className="font-atkinson-regular text-[12px] md:text-[0.8vw]">
                {quantity}
            </span>

            {/* Increase */}
            <button
                type="button"
                onClick={onIncrease}
                disabled={disabled}
                aria-label="Increase quantity"
                className="w-[23px] h-[22px] md:w-[1.5vw] md:h-[2.5vh] border-2 rounded-[6px] bg-[#CECECE] flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                    boxShadow: "0px 2px 0px rgba(0, 0, 0, 1)"
                }}
            >
                <span className="font-atkinson-regular text-[12px] md:text-[0.8vw]">
                    +
                </span>
            </button>

        </div>
    );
};

export default ItemCounter;
