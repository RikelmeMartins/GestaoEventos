import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function RotaProtegida({ children, todos = false, admin = false }) {
    const { usuario, ehOrganizador, ehAdmin } = useAuth();
    const location = useLocation();

    if (!usuario) return <Navigate to="/login" replace state={{ de: location.pathname }} />;
    if (admin && !ehAdmin) return <Navigate to="/" replace />;
    if (!todos && !ehOrganizador) return <Navigate to="/" replace />;
    return children;
}