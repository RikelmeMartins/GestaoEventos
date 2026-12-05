import { Link, Route, Routes } from "react-router-dom";
import Topo from "./components/Topo";
import Cadastro from "./pages/Cadastro";
import EventoDetalhe from "./pages/EventoDetalhe";
import Eventos from "./pages/Eventos";
import Login from "./pages/Login";
import RotaProtegida from "./components/RotaProtegida";
import Painel from "./pages/Painel";
import NovoEvento from "./pages/NovoEvento";
import NovaAtividade from "./pages/NovaAtividade";
import Inscritos from "./pages/Inscritos";
import EsqueciSenha from "./pages/EsqueciSenha";
import RedefinirSenha from "./pages/RedefinirSenha";
import MinhaConta from "./pages/MinhaConta";
import Validar from "./pages/Validar";
import MinhasInscricoes from "./pages/MinhasInscricoes";
import Dashboard from "./pages/Dashboard";
import Admin from "./pages/Admin";

function NaoEncontrada() {
  return (
    <div className="titulo">
      <div>
        <h1>Página não encontrada</h1>
        <p>O endereço não existe. <Link to="/" className="botao-texto">Ver os eventos</Link></p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <>
      <Topo />
      <main className="canvas">
        <Routes>
          <Route path="/" element={<Eventos />} />
          <Route path="/eventos/:id" element={<EventoDetalhe />} />
          <Route path="/login" element={<Login />} />
          <Route path="/cadastro" element={<Cadastro />} />
          <Route path="/esqueci-senha" element={<EsqueciSenha />} />
          <Route path="/redefinir-senha" element={<RedefinirSenha />} />
          <Route path="/painel" element={<RotaProtegida><Painel /></RotaProtegida>} />
          <Route path="/painel/novo" element={<RotaProtegida><NovoEvento /></RotaProtegida>} />
          <Route path="/painel/eventos/:id/atividades/nova" element={<RotaProtegida><NovaAtividade /></RotaProtegida>} />
          <Route path="/painel/eventos/:id/editar" element={<RotaProtegida><NovoEvento /></RotaProtegida>} />
          <Route path="/painel/eventos/:id/atividades/:atividadeId/editar" element={<RotaProtegida><NovaAtividade /></RotaProtegida>} />
          <Route path="/painel/eventos/:id/inscritos" element={<RotaProtegida><Inscritos /></RotaProtegida>} />
          <Route path="/conta" element={<RotaProtegida todos><MinhaConta /></RotaProtegida>} />
          <Route path="/inscricoes" element={<RotaProtegida todos><MinhasInscricoes /></RotaProtegida>} />
          <Route path="/painel/dashboard" element={<RotaProtegida><Dashboard /></RotaProtegida>} />
          <Route path="/admin" element={<RotaProtegida admin><Admin /></RotaProtegida>} />
          <Route path="/validar/:codigo?" element={<Validar />} />
          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </main>
    </>
  );
}