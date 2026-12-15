import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import ProdutosLiberadosCliente from ".";
import http from "../../http";

jest.mock("../../http", () => ({ __esModule: true, default: { get: jest.fn() } }));

test("shows formatted product details in the client dialog", async () => {
    (http.get as jest.Mock).mockResolvedValue({
        data: [{
            produtoId: 1,
            nome: "Produto",
            descricao: "Descrição",
            detalhes: '<!--proxius-detalhes-formatados:v1--><h2 style="text-align: center">Título 😀</h2><p><strong>Importante</strong> <span style="color: rgb(255, 0, 0); font-size: 24px">Destaque</span></p><ol><li>Primeiro item</li></ol><table><tbody><tr><th><p>Produto</p></th><td><p>Detalhe</p></td></tr></tbody></table>',
            fotoDisponivel: false,
        }],
    });
    render(<ProdutosLiberadosCliente cliforId={1} />);
    fireEvent.click(await screen.findByRole("button", { name: /Produto/ }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Importante").tagName).toBe("STRONG");
    expect(within(dialog).getByRole("heading", { name: "Título 😀" })).toHaveStyle({ textAlign: "center" });
    expect(within(dialog).getByText("Destaque")).toHaveStyle({ color: "rgb(255, 0, 0)", fontSize: "24px" });
    expect(within(dialog).getByRole("listitem")).toHaveTextContent("Primeiro item");
    expect(within(dialog).getByRole("table")).toHaveTextContent("Detalhe");
});
