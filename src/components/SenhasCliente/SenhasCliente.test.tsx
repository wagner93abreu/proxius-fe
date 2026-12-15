import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import SenhasCliente from ".";
import http from "../../http";

jest.mock("../../http", () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));
jest.mock("../../stores/mensagem.store", () => ({ mostrarMensagem: jest.fn() }));

const item = {
    id: 1,
    nomeSite: "Site de teste",
    linkSite: null,
    usuario: "usuario-teste",
    senhaMascara: "********",
    atualizadoEm: null,
};

beforeEach(() => {
    jest.clearAllMocks();
    (http.get as jest.Mock).mockImplementation((url: string) => {
        if (url.endsWith("/revelar")) return Promise.resolve({ data: { id: 1, senha: "segredo-ficticio" } });
        if (url.endsWith("/auditoria")) return Promise.resolve({ data: [{ id: 1, usuarioLogin: "auditor-teste", visualizadoEm: "2026-12-15T10:00:00Z" }] });
        return Promise.resolve({ data: [item] });
    });
    (http.post as jest.Mock).mockResolvedValue({});
    (http.put as jest.Mock).mockResolvedValue({});
    (http.delete as jest.Mock).mockResolvedValue({});
});

test("loads passwords only in the modal and discards revealed values when closed", async () => {
    render(<SenhasCliente cliforId={197} />);
    expect(http.get).not.toHaveBeenCalled();
    expect(screen.queryByText(item.nomeSite)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Gerenciar senhas salvas" }));
    const dialog = await screen.findByRole("dialog", { name: "Senhas do cliente" });
    expect(await within(dialog).findByText(item.nomeSite)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Visualizar senha" }));
    expect(await within(dialog).findByText("segredo-ficticio", { exact: false })).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Fechar", exact: true }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Gerenciar senhas salvas" }));
    expect(await screen.findByText(item.nomeSite)).toBeInTheDocument();
    expect(screen.queryByText("segredo-ficticio", { exact: false })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Visualizar senha" })).toBeInTheDocument();
});

test("keeps registration, editing, audit and deletion available inside the modal", async () => {
    const confirm = jest.spyOn(window, "confirm").mockReturnValue(true);
    render(<SenhasCliente cliforId={197} />);
    fireEvent.click(screen.getByRole("button", { name: "Gerenciar senhas salvas" }));
    await screen.findByText(item.nomeSite);
    fireEvent.click(screen.getByRole("button", { name: "Cadastrar" }));
    const cadastro = await screen.findByRole("dialog", { name: "Cadastrar senha" });
    fireEvent.change(within(cadastro).getByLabelText("Nome do site"), { target: { value: "Novo site" } });
    fireEvent.change(within(cadastro).getByLabelText("Usuário"), { target: { value: "novo-usuario" } });
    fireEvent.change(within(cadastro).getByLabelText("Senha"), { target: { value: "teste-ficticio" } });
    fireEvent.click(within(cadastro).getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(http.post).toHaveBeenCalledWith(
        "clifor/197/senhas",
        expect.objectContaining({ nomeSite: "Novo site", usuario: "novo-usuario", senha: "teste-ficticio" }),
        expect.anything(),
    ));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Cadastrar senha" })).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    const edicao = await screen.findByRole("dialog", { name: "Editar senha" });
    expect(within(edicao).getByLabelText("Nome do site")).toHaveValue(item.nomeSite);
    fireEvent.change(within(edicao).getByLabelText("Nome do site"), { target: { value: "Site editado" } });
    fireEvent.click(within(edicao).getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(http.put).toHaveBeenCalledWith(
        "clifor/197/senhas/1", expect.objectContaining({ nomeSite: "Site editado" }), expect.anything(),
    ));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Editar senha" })).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Auditoria" }));
    const auditoria = await screen.findByRole("dialog", { name: "Auditoria de visualização" });
    expect(await within(auditoria).findByText("auditor-teste", { exact: false })).toBeInTheDocument();
    fireEvent.click(within(auditoria).getByRole("button", { name: "Fechar" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Auditoria de visualização" })).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    await waitFor(() => expect(http.delete).toHaveBeenCalledWith("clifor/197/senhas/1", expect.anything()));
    expect(await screen.findByText("Nenhuma senha cadastrada para este cliente.")).toBeInTheDocument();
    confirm.mockRestore();
});

test("shows a loading failure in the modal", async () => {
    (http.get as jest.Mock).mockRejectedValue(new Error("network"));
    render(<SenhasCliente cliforId={197} />);
    fireEvent.click(screen.getByRole("button", { name: "Gerenciar senhas salvas" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar as senhas deste cliente.");
});

test("keeps the site address visible alongside a new-tab action", async () => {
    const url = "https://example.test/login";
    (http.get as jest.Mock).mockResolvedValue({ data: [{ ...item, linkSite: url }] });
    render(<SenhasCliente cliforId={197} />);
    fireEvent.click(screen.getByRole("button", { name: "Gerenciar senhas salvas" }));
    const endereco = await screen.findByRole("link", { name: url });
    expect(endereco).toBeVisible();
    expect(endereco).toHaveTextContent(url);
    const abrir = screen.getByRole("link", { name: "Abrir site" });
    expect(abrir).toHaveAttribute("href", url);
    expect(abrir).toHaveAttribute("target", "_blank");
    expect(abrir).toHaveAttribute("rel", "noopener noreferrer");
});
