import "./meals.css";

// Keep the library and both loading states inside the same theme boundary.
export default function MealsLayout({ children }) {
  return <div className="admin-meals">{children}</div>;
}
