import React, { useState } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { EditorDetalhesProduto, ExibirDetalhesProduto } from ".";

const prefixo = "<!--proxius-detalhes-formatados:v1-->";

beforeAll(() => {
    Object.defineProperty(Range.prototype, "getClientRects", { configurable: true, value: () => [] });
    Object.defineProperty(Range.prototype, "getBoundingClientRect", { configurable: true, value: () => document.body.getBoundingClientRect() });
});

afterAll(() => {
    Reflect.deleteProperty(Range.prototype, "getClientRects");
    Reflect.deleteProperty(Range.prototype, "getBoundingClientRect");
});

function EditorTeste({ inicial = "" }: { inicial?: string }) {
    const [value, setValue] = useState(inicial);
    return (
        <>
            <span id="produto-detalhes-rotulo">Detalhes</span>
            <EditorDetalhesProduto value={value} onChange={setValue} onBlur={() => undefined}
                inputRef={() => undefined} disabled={false} invalid={false} />
            <output data-testid="valor">{value}</output>
        </>
    );
}

function selecionarTexto(editor: HTMLElement) {
    editor.focus();
    const range = document.createRange();
    range.selectNodeContents(editor.querySelector("p")!);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
    fireEvent(document, new Event("selectionchange"));
}

test("formats text and lists and keeps the serialized value when reloaded", async () => {
    const { unmount } = render(<EditorTeste />);
    const editor = screen.getByRole("textbox", { name: "Detalhes" });
    editor.focus();
    fireEvent.paste(editor, {
        clipboardData: {
            types: ["text/plain"],
            getData: (type: string) => type === "text/plain" ? "Produto" : "",
        },
    });
    await waitFor(() => expect(editor).toHaveTextContent("Produto"));
    selecionarTexto(editor);
    fireEvent.click(screen.getByRole("button", { name: "Negrito" }));
    fireEvent.click(screen.getByRole("button", { name: "Lista com tópicos" }));
    await waitFor(() => expect(screen.getByTestId("valor")).toHaveTextContent("Produto"));
    const valor = screen.getByTestId("valor").textContent!;
    expect(valor).toContain(prefixo);
    expect(valor).toContain("<strong>Produto</strong>");
    expect(valor).toContain("<ul>");

    unmount();
    render(<EditorTeste inicial={valor} />);
    const reaberto = screen.getByRole("textbox", { name: "Detalhes" });
    expect(reaberto.querySelector("ul li strong")).toHaveTextContent("Produto");
    expect(screen.getByTestId("valor")).toHaveTextContent(valor);
});

test("keeps font, color, alignment and emoji in the editor and client view", async () => {
    const { unmount } = render(<EditorTeste inicial="Texto 😀" />);
    const editor = screen.getByRole("textbox", { name: "Detalhes" });
    selecionarTexto(editor);
    fireEvent.change(screen.getByRole("combobox", { name: "Fonte" }), { target: { value: "Arial" } });
    fireEvent.change(screen.getByRole("combobox", { name: "Tamanho da fonte" }), { target: { value: "24px" } });
    fireEvent.click(screen.getByText("Mais formatações"));
    fireEvent.change(screen.getByLabelText("Cor do texto"), { target: { value: "#ff0000" } });
    fireEvent.click(screen.getByRole("button", { name: "Aplicar cor" }));
    fireEvent.change(screen.getByLabelText("Cor do realce"), { target: { value: "#00ff00" } });
    fireEvent.click(screen.getByRole("button", { name: "Aplicar realce" }));
    fireEvent.click(screen.getByRole("button", { name: "Sublinhado" }));
    fireEvent.click(screen.getByRole("button", { name: "Centralizar" }));

    await waitFor(() => expect(screen.getByTestId("valor").textContent).toContain("font-size: 24px"));
    const valor = screen.getByTestId("valor").textContent!;
    expect(valor).toContain("font-family: Arial");
    expect(valor).toContain("color: rgb(255, 0, 0)");
    expect(valor).toContain("text-align: center");
    expect(valor).toContain("<u>");
    expect(valor).toContain('data-color="#00ff00"');
    expect(valor).toContain("😀");
    unmount();
    const reaberto = render(<EditorTeste inicial={valor} />);
    const editorReaberto = screen.getByRole("textbox", { name: "Detalhes" });
    expect(editorReaberto.querySelector("mark")).toHaveStyle({ backgroundColor: "rgb(0, 255, 0)" });
    expect(editorReaberto.querySelector("span")).toHaveStyle({ fontFamily: "Arial", fontSize: "24px" });
    reaberto.unmount();
    const { container } = render(<ExibirDetalhesProduto value={valor} />);
    expect(container.querySelector("p")).toHaveStyle({ textAlign: "center" });
    expect(container.querySelector("span")).toHaveStyle({ fontFamily: "Arial", fontSize: "24px", color: "rgb(255, 0, 0)" });
    expect(container.querySelector("mark")).toHaveStyle({ backgroundColor: "rgb(0, 255, 0)" });
    expect(container.querySelector("u")).toHaveTextContent("Texto 😀");
});

test("validates links and safely renders them", async () => {
    const { unmount } = render(<EditorTeste inicial="Saiba mais" />);
    selecionarTexto(screen.getByRole("textbox", { name: "Detalhes" }));
    fireEvent.click(screen.getByRole("button", { name: "Inserir link" }));
    const dialog = screen.getByRole("dialog");
    const campo = within(dialog).getByLabelText("Endereço HTTP ou HTTPS");
    fireEvent.change(campo, { target: { value: "javascript:alert(1)" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Aplicar" }));
    expect(await within(dialog).findByText("Informe um link HTTP ou HTTPS válido.")).toBeInTheDocument();
    fireEvent.change(campo, { target: { value: "https://example.com/pagina" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Aplicar" }));
    const valor = screen.getByTestId("valor").textContent!;
    expect(valor).toContain('href="https://example.com/pagina"');
    unmount();
    render(<ExibirDetalhesProduto value={valor} />);
    expect(screen.getByRole("link", { name: "Saiba mais" })).toHaveAttribute("rel", "noopener noreferrer");
});

test("saves even an empty table and renders its structure", () => {
    const { unmount } = render(<EditorTeste />);
    fireEvent.click(screen.getByText("Tabela"));
    fireEvent.click(screen.getByRole("button", { name: "Inserir tabela" }));
    const valor = screen.getByTestId("valor").textContent!;
    expect(valor).toContain("<table>");
    unmount();
    render(<ExibirDetalhesProduto value={valor} />);
    expect(screen.getByRole("table").querySelectorAll("tr")).toHaveLength(3);
    expect(screen.getAllByRole("columnheader")).toHaveLength(3);
});

test("renders legacy text literally and sanitizes formatted content", () => {
    const { rerender } = render(<ExibirDetalhesProduto value={"<b>Texto antigo</b>\nOutra linha"} />);
    expect(screen.getByText("<b>Texto antigo</b> Outra linha")).toBeInTheDocument();
    expect(document.querySelector("b")).not.toBeInTheDocument();

    rerender(<ExibirDetalhesProduto value={`${prefixo}<p style="background-image:url(https://evil.example/x);color:red"><strong>Seguro</strong><img src=x onerror=alert(1)></p><script>alert(1)</script><a href="javascript:alert(1)" onclick="alert(1)">Link inseguro</a><ul><li>Item</li></ul>`} />);
    expect(screen.getByText("Seguro").tagName).toBe("STRONG");
    expect(screen.getByRole("listitem")).toHaveTextContent("Item");
    expect(document.querySelector("script, img")).not.toBeInTheDocument();
    expect(screen.queryByText("alert(1)")).not.toBeInTheDocument();
    expect(screen.getByText("Link inseguro")).not.toHaveAttribute("href");
    expect(screen.getByText("Seguro").parentElement?.getAttribute("style") || "").not.toContain("url");
});

test("loads changed legacy values without converting them until edited and disables the editor", () => {
    const onChange = jest.fn();
    const inputRef = jest.fn();
    const props = { onChange, onBlur: jest.fn(), inputRef, invalid: false };
    const { rerender } = render(<EditorDetalhesProduto {...props} value="Primeiro" disabled={false} />);
    rerender(<EditorDetalhesProduto {...props} value={"<b>Texto antigo</b>\nOutra linha"} disabled />);
    const editor = screen.getByRole("textbox");
    expect(editor).toHaveTextContent("<b>Texto antigo</b>Outra linha");
    expect(editor.querySelector("b")).not.toBeInTheDocument();
    expect(editor.querySelector("br")).toBeInTheDocument();
    expect(editor).toHaveAttribute("contenteditable", "false");
    expect(screen.getByRole("button", { name: "Negrito" })).toBeDisabled();
    expect(onChange).not.toHaveBeenCalled();
});
