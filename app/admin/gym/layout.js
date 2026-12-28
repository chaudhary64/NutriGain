import "./gym.css";

// Keep the library and both loading states inside the same theme boundary.
export default function GymLayout({ children }) {
  return <div className="admin-gym">{children}</div>;
}
