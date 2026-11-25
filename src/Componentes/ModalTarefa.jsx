import { useState, useEffect } from 'react';
import styles from "../css's/ModalTarefa.module.css";
//import axios from 'axios';
import { mensagensDeErro } from '../api';
import { useAuth } from "../contexts/AuthContext"

function paraNumero(valor) {
  return valor ? Number(valor) : null;
}

function ModalTarefa({ aberto, onFechar, onSalvar, tarefa=null, coluna='afazer', projetos=[], prioridades=[], usuarios=[] }) {
    
    const { usuario } = useAuth();
    const [salvando, setSalvando] = useState(false);
    const [texto, setTexto] = useState('');
    const [idPrioridade, setIdPrioridade] = useState(2);
    const [idUsuario, setIdUsuario] = useState("");
    const [idProjeto, setIdProjeto] = useState("");
    //const [prioridade,setPrioridade]= useState('media');
    const [erros, setErros] = useState([]);

   useEffect(() => {
        setErros([]);
        if (tarefa) {
            setTexto(tarefa.texto);
            setIdPrioridade(tarefa.prioridade_id);
            setIdUsuario(tarefa.usuario_id);
            setIdProjeto(tarefa.projeto_id);
        } else {
            setTexto('');
            setIdPrioridade(2);
            setIdUsuario(usuario?.id || usuarios[0]?.id || "");
            setIdProjeto(projetos[0]?.id || "");
        }
    }, [tarefa, aberto]);

    useEffect(() => {
        if (!aberto)  return;
        function handleEsc(e) {
            if (e.key === "Escape") onFechar(); 
        }
        document.addEventListener("keydown", handleEsc);
        return () => {
            document.removeEventListener("keydown", handleEsc);
        };
    }, [onFechar, aberto]);

    async function handleSalvar() {
        setErros([]);
        setSalvando(true);
        try { await onSalvar({ 
            ...tarefa, 
            id: tarefa?.id, 
            texto, 
            coluna: tarefa?.coluna || coluna,
            prioridade_id: paraNumero(idPrioridade),
            usuario_id: paraNumero(idUsuario),
            projeto_id: paraNumero(idProjeto)
         });
        onFechar();
        }
        catch (erro) {
            setErros(mensagensDeErro(erro));
        } finally {
            setSalvando(false);
        }
    }

    if (!aberto) return null;

    return (
        <div className={styles.overlay} onClick={onFechar}>
            <div className={styles.card} onClick={e => e.stopPropagation()}>
                <h2>{tarefa ? 'Editar tarefa' : 'Nova tarefa'}</h2>
                <label htmlFor="tarefa-texto">Tarefa</label>
                <input 
                    id = 'tarefa-texto'
                    placeholder='Texto da tarefa' 
                    value={texto}
                    onChange={e => setTexto(e.target.value)} 
                />

                    {/* Select de Prioridade */}
                    <label htmlFor="prioridade">Prioridade</label>
                    <select id="prioridade" value={idPrioridade} onChange={e => setIdPrioridade(e.target.value)}>
                      {prioridades.map(p => (
                        <option key={p.id} value={p.id}>{p.descricao}</option>
                      ))}
                    </select>


                    {/*select de projeto*/}
                    <label htmlFor="projeto">Projeto</label>
                     <select id="projeto" value={idProjeto} onChange={(e) => setIdProjeto(e.target.value)}>
                        {projetos.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.nome}
                            </option>
                        ))}
                    </select>
                    
                    {/*select de usuario*/}
                    <label htmlFor="usuario">Responsável</label>
                    <select id="usuario" value={idUsuario} onChange={(e) => setIdUsuario(e.target.value)}>
                        {usuarios.map((u) => (
                            <option key={u.id} value={u.id}>
                                {u.nome}
                            </option>
                        ))}
                    </select>

                    {erros.length > 0 && (
                        <ul className={styles.erros}>
                            {erros.map((mensagem, i) => (
                            <li key={i}>{mensagem}</li>
                            ))}
                        </ul>
                    )}

                <div className={styles.botoes}>
                    <button onClick={onFechar}>Cancelar</button>
                    <button onClick={handleSalvar}disabled={salvando}>{salvando ? "Salvando..." : "Salvar"}</button>
                </div>
            </div>
        </div>
    );
}

export default ModalTarefa;
