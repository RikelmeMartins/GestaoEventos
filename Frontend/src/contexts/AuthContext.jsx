import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

function lerUsuariosSalvo() {
    try{
        return JSON.parse(localStorage.getItem("usuario"));
    } catch {
        return null;
    }
}

export function AuthProvider ({children}) {
    const [usuario, setUsuario] = useState(lerUsuariosSalvo);

    function salvarSessao(data) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("usuario", JSON.stringify(data.usuario));
        setUsuario(data.usuario);
    }

    async function login(email, senha) {
        const { data } = await api.post("/usuarios/login", { email, senha });
        if (data.requer_2fa) return { requer2fa: true, tokenTemporario: data.token_temporario };
        salvarSessao(data);
        return { usuario: data.usuario };
    }

    async function confirmarLogin(tokenTemporario, codigo) {
        const { data } = await api.post("/usuarios/login/2fa", { codigo }, {
            headers: { Authorization: `Bearer ${tokenTemporario}` },
        });
        salvarSessao(data);
    }

    function atualizarUsuario(mudancas) {
        setUsuario((atual) => {
            const novo = { ...atual, ...mudancas };
            localStorage.setItem("usuario", JSON.stringify(novo));
            return novo;
        });
    }

    function logout() {
        localStorage.removeItem("token");
        localStorage.removeItem("usuario");
        setUsuario(null);
    }

    async function cadastrar(dados) {
        await api.post("/usuarios/", dados);
        return login(dados.email, dados.senha);
    }

    useEffect(() => {
        const id = api.interceptors.response.use(
            (resposta) => resposta,
            (erro) => {
                if (erro.response?.status === 401 && localStorage.getItem("token")) logout();
                return Promise.reject(erro);
            }
        );
        return () => api.interceptors.response.eject(id);
    }, []);

    useEffect(() => {
        if (!localStorage.getItem("token")) return;
        api.get("/usuarios/me")
            .then(({ data }) => {
                localStorage.setItem("usuario", JSON.stringify(data));
                setUsuario(data);
            })
            .catch(() => {});
    }, []);
    
    const perfil = usuario?.perfil;
    const valor = {
        usuario,
        login,
        confirmarLogin,
        atualizarUsuario,
        logout,
        cadastrar,
        ehAdmin: perfil === "administrador",
        ehOrganizador: perfil === "organizador" || perfil === "administrador",
    };

    return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    return useContext(AuthContext);
}