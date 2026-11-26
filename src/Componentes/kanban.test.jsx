import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Kanban from '../fragmentos/Kanban';
import { AuthProvider } from '../contexts/AuthContext';
import api from '../api';


vi.mock('../api', () => ({
    default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
    mensagensDeErro: vi.fn(() => ['erro']),
}));

const respostas = {
    '/prioridades': [
        { id: 1, descricao: 'Alto' },
        { id: 2, descricao: 'Médio' },
    ],

    '/tarefas': [
        { id: 1, texto: 'Modelar o banco', coluna: 'afazer', prioridade: 'Alto', prioridade_cor: '#EF4444' },
        { id: 2, texto: 'Criar a API', coluna: 'andamento', prioridade: 'Médio', prioridade_cor: '#F59E0B' },
    ],

    '/usuarios': [{ id: 1, nome: 'Ana Lima' }],
    '/projetos': [{ id: 10, nome: 'TaskFlow' }],
};

function desenharKanban() {
    render(<AuthProvider><Kanban /></AuthProvider>);
}

beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockImplementation((url) =>
    Promise.resolve({ data: respostas[url] })
    );
});

describe('Kanban', () => {
    test('mostra Carregando enquanto a API não responde', () => {
        desenharKanban();
        expect(screen.getByText('Carregando tarefas...'))
        .toBeInTheDocument();
    });

    test('depois da resposta, as tarefas aparecem', async () => {
        desenharKanban();
        expect(await screen.findByText('Modelar o banco')).toBeInTheDocument();
        expect(screen.getByText('Criar a API')).toBeInTheDocument();
        expect(screen.queryByText('Carregando tarefas...'))
        .not.toBeInTheDocument();
        expect(api.get).toHaveBeenCalledWith('/tarefas');
    });

    test('se a API falha, mostra a mensagem de erro', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        api.get.mockRejectedValue(new Error('Network Error'));
        desenharKanban();
        expect(await screen.findByText('Erro ao carregar tarefas. Verifique a conexão.')).toBeInTheDocument();
    });

    test('criar: o + abre o modal e a tarefa aparece', async () => {
        const user = userEvent.setup();
        api.post.mockResolvedValue({
        data: { 
            id: 3,
            texto: 'Testar o Kanban',
            coluna: 'afazer',
            prioridade: 'Médio', prioridade_cor: '#F59E0B' 
        },
        });

        desenharKanban();
        await user.click(await screen.findByTitle('Nova tarefa em A Fazer'));
        await user.type(screen.getByLabelText('Tarefa'), 'Testar o Kanban');
        await user.click(screen.getByRole('button', { name: 'Salvar' }));
        expect(api.post).toHaveBeenCalledWith('/tarefas', expect.objectContaining({
        texto: 'Testar o Kanban',
        coluna: 'afazer',
        }));
        expect(await screen.findByText('Testar o Kanban')).toBeInTheDocument();
    });

    test('excluir: clicar no X da primeira tarefa chama api.delete e a tarefa some', async () => {
        const user = userEvent.setup();
        vi.spyOn(window, 'confirm').mockReturnValue(true);
        api.delete.mockResolvedValue({ data: {} });
        desenharKanban();
        expect(await screen.findByText('Modelar o banco')).toBeInTheDocument();
        const botoesExcluir = screen.getAllByTitle('Excluir tarefa');
        await user.click(botoesExcluir[0]);
        expect(api.delete).toHaveBeenCalledWith('/tarefas/1');
        expect(screen.queryByText('Modelar o banco')).not.toBeInTheDocument();
    });

    test('mover: clicar na → de Modelar o banco chama api.put com a coluna andamento', async () => {
        const user = userEvent.setup();
        api.put.mockResolvedValue({
            data: {
                id: 1,
                texto: 'Modelar o banco',
                coluna: 'andamento',
                prioridade: 'Alto',
                prioridade_cor: '#EF4444',
            },
        });
        desenharKanban();
        const tarefa = await screen.findByText('Modelar o banco');
        const item = tarefa.closest('li');
        await user.click(
            within(item).getByTitle('Mover para próxima coluna')
        );
        expect(api.put).toHaveBeenCalledWith(
            '/tarefas/1',
            expect.objectContaining({
                coluna: 'andamento',
            })
        );
    });
});