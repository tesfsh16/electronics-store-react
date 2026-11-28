import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/*
  ScrollToTop: every time the user navigates to a new page,
  scroll the window back to the top automatically.

  Why: React is a Single Page App (SPA). The page never fully
  reloads. Without this, clicking a link leaves the scroll
  position wherever it was on the previous page.
*/
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  // This component renders nothing — it only runs the scroll effect
  return null;
}

export default ScrollToTop;
