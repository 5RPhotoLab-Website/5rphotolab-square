import { Outlet } from "react-router-dom";
import navTitle from '../assets/navbar/navTitle.svg';
import navTitleVector from '../assets/navbar/navTitleVector.svg';
import cartIcon from '../assets/navbar/cartIcon.svg';
import { useNavigate, useLocation } from "react-router-dom";
import { useCart } from '../context/CartContext';

const NavMobileLayout = ({ products, colorProducts, merchandiseProducts }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === "/";
  const { cart, openCart } = useCart();

  const totalItems = cart.reduce((total, item) => {
    return total + item.quantity;
  }, 0);


  return (
    <div className='md:hidden bg-[#F5F5F5] font-atkinson-regular flex flex-col'>
      {/* Mobile */}
      <div className="p-2">
        <div className='relative flex justify-center p-2'>
          <img
            src={navTitleVector}
            className={isHome ? "pt-2" : ""}
            alt="5R Photo Lab"
          />

          <button
            type="button"
            className={`absolute right-1 ${isHome ? "bottom-2" : "bottom-5.5"}`}
            onClick={openCart}
            aria-label="Open shopping cart"
          >
            <img src={cartIcon} alt="Shopping Cart" className='w-[30px] h-[30px]' />

            {totalItems > 0 && (
              <span className="absolute top-3 right-3.5  flex items-center justify-center text-[var(--color-orange)] text-[12px] font-atkinson-bold">
                {totalItems > 99 ? "99+" : totalItems}
              </span>
            )}
          </button>
        </div>

        <p className='text-[3.6vw] font-atkinson-bold tracking-wider text-center mt-1'>HEAVEN FOR LIGHTS, SHADOWS AND MEMORIES</p>
        <div className='max-w-full px-[6vw] py-1 border-4 rounded-[10px] font-atkinson-bold text-[3.6vw] mt-3 tracking-wider bg-[var(--color-yellow)]' style={{ boxShadow: "0px 4px 0px rgba(0, 0, 0, 1)" }}>
              WINTER BREAK: the lab closes December 23rd at 8 PM and reopens January 2nd at 10 AM. <br/>
              Mail-in orders will be held safely at our local post office.
        </div>
        <div className='flex relative justify-between mt-5 p-2'>
          <button className="w-[20vw] py-1 border-3 rounded-[10px] bg-[var(--color-orange)] tracking-wider text-[2.889vw]  flex items-center justify-center" style={{ boxShadow: "0px 4px 0px rgba(0, 0, 0, 1)" }}
            onClick={() => navigate("/")}>HOME</button>
          <button className="w-[20vw] border-3 rounded-[10px] bg-[var(--color-blue)] tracking-wider text-[2.889vw]  flex items-center justify-center" style={{ boxShadow: "0px 4px 0px rgba(0, 0, 0, 1)" }}
            onClick={() => navigate("/mail-in")}>MAIL-IN</button>
          <button className="w-[20vw] border-3 rounded-[10px] bg-[#13C5C8] tracking-wider text-[2.889vw]  flex items-center justify-center" style={{ boxShadow: "0px 4px 0px rgba(0, 0, 0, 1)" }}
            onClick={() => navigate("/drop-off")}>DROP-OFF</button>
          <button className="w-[20vw] border-3 rounded-[10px] bg-[var(--color-pink)] tracking-wider text-[2.889vw]  flex items-center justify-center" style={{ boxShadow: "0px 4px 0px rgba(0, 0, 0, 1)" }}
            onClick={() => navigate("/info")}>INFO</button>
        </div>
      </div>
      <Outlet context={{ colorProducts, merchandiseProducts }} />
    </div>
  );
};

export default NavMobileLayout;