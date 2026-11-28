import { useCallback } from "react";
import { createContext, useReducer, useEffect, useRef } from "react";
import { useAuth } from "./AuthContext";

// eslint-disable-next-line react-refresh/only-export-components
export const CartContext = createContext();

const initialState = [];

function cartReducer(state, action) {
  switch (action.type) {
    case "ADD_TO_CART": {
      const existingItem = state.find(
        (item) => item.productId === action.payload.productId
      );
      if (existingItem) {
        return state.map((item) =>
          item.productId === action.payload.productId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...state, { ...action.payload, quantity: 1 }];
    }

    case "INCREASE_QTY":
      return state.map((item) =>
        item.productId === action.payload
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );

    case "DECREASE_QTY":
      return state
        .map((item) =>
          item.productId === action.payload
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0);

    case "REMOVE_FROM_CART":
      return state.filter((item) => item.productId !== action.payload);

    case "SET_CART":
      return action.payload;

    case "CLEAR_CART":
      return [];

    default:
      return state;
  }
}

/*
  mergeCarts: combines guest cart items into the user cart.
  If the same product exists in both, add the quantities together.
  Example:
    userCart:  [{ productId: "A", quantity: 1 }]
    guestCart: [{ productId: "A", quantity: 2 }, { productId: "B", quantity: 1 }]
    result:    [{ productId: "A", quantity: 3 }, { productId: "B", quantity: 1 }]
*/
function mergeCarts(userCart, guestCart) {
  if (guestCart.length === 0) return userCart;

  const merged = [...userCart];

  for (const guestItem of guestCart) {
    const existing = merged.find((i) => i.productId === guestItem.productId);
    if (existing) {
      existing.quantity += guestItem.quantity;
    } else {
      merged.push(guestItem);
    }
  }

  return merged;
}

export function CartProvider({ children }) {
  const { currentUser } = useAuth();
  const [cartItem, dispatch] = useReducer(cartReducer, initialState);

  // Track the previous user so we know when login/logout happens
  const prevUserRef = useRef(null);

  const cartKey = currentUser?._id ? `cart_${currentUser._id}` : "cart_guest";

  useEffect(() => {
    const prevUser = prevUserRef.current;
    const currentUserId = currentUser?._id || null;

    // --- User just logged in (prevUser was null, now we have a user) ---
    if (!prevUser && currentUserId) {
      const guestCart = JSON.parse(localStorage.getItem("cart_guest")) || [];
      const userCart = JSON.parse(localStorage.getItem(`cart_${currentUserId}`)) || [];

      // Merge guest cart into user cart
      const merged = mergeCarts(userCart, guestCart);

      // Clear the guest cart — it has been merged
      localStorage.removeItem("cart_guest");

      dispatch({ type: "SET_CART", payload: merged });
      prevUserRef.current = currentUserId;
      return;
    }

    // --- User logged out (prevUser existed, now null) ---
    if (prevUser && !currentUserId) {
      dispatch({ type: "SET_CART", payload: [] });
      prevUserRef.current = null;
      return;
    }

    // --- Normal load: read from localStorage for this key ---
    const storedCart = JSON.parse(localStorage.getItem(cartKey)) || [];
    dispatch({ type: "SET_CART", payload: storedCart });
    prevUserRef.current = currentUserId;
  }, [cartKey, currentUser]);

  // Save cart to localStorage every time it changes
  useEffect(() => {
    localStorage.setItem(cartKey, JSON.stringify(cartItem));
  }, [cartItem, cartKey]);

  const addToCart = useCallback((product) => {
    dispatch({
      type: "ADD_TO_CART",
      payload: {
        productId: product._id,
        name: product.name,
        price: product.price,
        image: product.image,
        stock: product.stock,
      },
    });
  }, []);

  const increaseQty = useCallback((productId) => {
    dispatch({ type: "INCREASE_QTY", payload: productId });
  }, []);

  const decreaseQty = useCallback((productId) => {
    dispatch({ type: "DECREASE_QTY", payload: productId });
  }, []);

  const removeFromCart = useCallback((productId) => {
    dispatch({ type: "REMOVE_FROM_CART", payload: productId });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: "CLEAR_CART" });
  }, []);

  return (
    <CartContext.Provider
      value={{ cartItem, addToCart, removeFromCart, increaseQty, decreaseQty, clearCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export default CartProvider;
