import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from "@mui/material";
import { Extension } from "@tiptap/core";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Color from "@tiptap/extension-color";
import FontFamily from "@tiptap/extension-font-family";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import Table from "@tiptap/extension-table";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import TableRow from "@tiptap/extension-table-row";
import TextAlign from "@tiptap/extension-text-align";
import TextStyle from "@tiptap/extension-text-style";
import Underline from "@tiptap/extension-underline";
import styled, { css } from "styled-components";
import { fontes, htmlParaEditor, linkSeguro, prefixoFormatado, sanitizar, tamanhos } from "./formatacao";

const SeletorEmoji = lazy(() => import("./SeletorEmoji"));

class ErroSeletorEmoji extends React.Component<{ children: React.ReactNode }, { erro: boolean }> {
    state = { erro: false };

    static getDerivedStateFromError() {
        return { erro: true };
    }

    render() {
        return this.state.erro
            ? <Alert severity="error">Não foi possível carregar os emojis. Recarregue a página para tentar novamente.</Alert>
            : this.props.children;
    }
}

const estilosConteudo = css`
    overflow-wrap: anywhere;
    white-space: pre-wrap;
    p { margin: 0; }
    ul, ol { margin: 4px 0; padding-left: 24px; }
    blockquote { border-left: 3px solid #aaa; margin: 8px 0; padding-left: 12px; }
    pre { background: #e4e4e4; padding: 8px; overflow-x: auto; }
    table { border-collapse: collapse; margin: 8px 0; }
    th, td { border: 1px solid #999; min-width: 60px; padding: 4px 8px; vertical-align: top; }
    th { background: #e4e4e4; }
`;

const EditorContainer = styled.div`
    margin: 3px 0 4px;
    border-radius: 12px;
    background: #f0f0f0;

    .tiptap {
        ${estilosConteudo}
        min-height: 144px;
        padding: 10px;
        outline: none;
        overflow-x: auto;
    }

    .tiptap:focus-visible {
        outline: 2px solid #141414;
        outline-offset: -2px;
        border-radius: 0 0 12px 12px;
    }

    .selectedCell { background: #d3e2f2; }
`;

const BarraFerramentas = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    padding: 8px 10px;
    border-bottom: 1px solid #d0d0d0;

    button, select, summary {
        border: 1px solid #a0a0a0;
        border-radius: 4px;
        padding: 4px 8px;
        background: #fff;
        color: #242424;
        cursor: pointer;
    }
    button[aria-pressed="true"] { background: #d3d3d3; }
    button:disabled, select:disabled { cursor: default; opacity: 0.5; }
    details { width: 100%; }
    summary { width: fit-content; }
    details > div { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; padding-top: 4px; }
    label { display: inline-flex; align-items: center; gap: 4px; }
`;

const ConteudoFormatado = styled.div`
    ${estilosConteudo}
    overflow-x: auto;
`;

const TamanhoFonte = Extension.create({
    name: "tamanhoFonte",
    addGlobalAttributes() {
        return [{
            types: ["textStyle"],
            attributes: {
                fontSize: {
                    default: null,
                    parseHTML: (element: HTMLElement) => element.style.fontSize,
                    renderHTML: (attributes: { fontSize?: string }) => attributes.fontSize
                        ? { style: `font-size: ${attributes.fontSize}` } : {},
                },
            },
        }];
    },
});

const Recuo = Extension.create({
    name: "recuo",
    addGlobalAttributes() {
        return [{
            types: ["paragraph", "heading"],
            attributes: {
                recuo: {
                    default: null,
                    parseHTML: (element: HTMLElement) => element.style.marginLeft || null,
                    renderHTML: (attributes: { recuo?: string }) => attributes.recuo
                        ? { style: `margin-left: ${attributes.recuo}` } : {},
                },
            },
        }];
    },
});

interface EditorDetalhesProdutoProps {
    value: string;
    onChange: (value: string) => void;
    onBlur: () => void;
    inputRef: (element: HTMLElement | null) => void;
    disabled: boolean;
    invalid: boolean;
}

interface BotaoFormatoProps {
    nome: string;
    children: React.ReactNode;
    onClick: () => void;
    disabled: boolean;
    ativo?: boolean;
}

function BotaoFormato({ nome, children, onClick, disabled, ativo }: BotaoFormatoProps) {
    return <button type="button" aria-label={nome} title={nome} aria-pressed={ativo}
        disabled={disabled} onMouseDown={(event) => event.preventDefault()} onClick={onClick}>{children}</button>;
}

export function EditorDetalhesProduto({ value, onChange, onBlur, inputRef, disabled, invalid }: EditorDetalhesProdutoProps) {
    const ultimoValor = useRef(value);
    const [cor, setCor] = useState("#141414");
    const [realce, setRealce] = useState("#ffff00");
    const [emojiAberto, setEmojiAberto] = useState(false);
    const [linkAberto, setLinkAberto] = useState(false);
    const [endereco, setEndereco] = useState("");
    const [erroLink, setErroLink] = useState("");
    const editor = useEditor({
        extensions: [
            StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
            TextStyle,
            Color,
            FontFamily,
            TamanhoFonte,
            Recuo,
            Underline,
            Highlight.configure({ multicolor: true }),
            Link.configure({
                openOnClick: false,
                validate: (url) => Boolean(linkSeguro(url)),
                HTMLAttributes: { target: "_blank", rel: "noopener noreferrer" },
            }),
            TextAlign.configure({ types: ["heading", "paragraph"] }),
            Table.configure({ resizable: false }),
            TableRow,
            TableHeader,
            TableCell,
        ],
        content: htmlParaEditor(value),
        editable: !disabled,
        editorProps: {
            attributes: {
                id: "produto-detalhes",
                role: "textbox",
                "aria-labelledby": "produto-detalhes-rotulo",
                "aria-describedby": "produto-detalhes-ajuda",
                "aria-multiline": "true",
            },
        },
        onUpdate: ({ editor: atual }) => {
            const html = atual.getHTML();
            const novoValor = html === "<p></p>" ? "" : prefixoFormatado + sanitizar(html);
            ultimoValor.current = novoValor;
            onChange(novoValor);
        },
        onBlur,
    });

    useEffect(() => {
        if (!editor) return;
        if (value !== ultimoValor.current) {
            editor.commands.setContent(htmlParaEditor(value), false);
            ultimoValor.current = value;
        }
    }, [editor, value]);

    useEffect(() => {
        if (!editor) return;
        editor.setEditable(!disabled, false);
        editor.view.dom.setAttribute("aria-invalid", String(invalid));
        editor.view.dom.setAttribute("aria-disabled", String(disabled));
        editor.view.dom.setAttribute("aria-describedby", invalid
            ? "produto-detalhes-ajuda produto-detalhes-erro"
            : "produto-detalhes-ajuda");
        inputRef(editor.view.dom);
        return () => inputRef(null);
    }, [editor, disabled, invalid, inputRef]);

    function alterarRecuo(direcao: number) {
        if (!editor) return;
        if (editor.isActive("listItem")) {
            if (direcao > 0) editor.chain().focus().sinkListItem("listItem").run();
            else editor.chain().focus().liftListItem("listItem").run();
            return;
        }
        const tipo = editor.isActive("heading") ? "heading" : "paragraph";
        const atual = parseInt(editor.getAttributes(tipo).recuo || "0", 10) || 0;
        const proximo = Math.max(0, Math.min(96, atual + direcao * 24));
        editor.chain().focus().updateAttributes(tipo, { recuo: proximo ? `${proximo}px` : null }).run();
    }

    function salvarLink() {
        const url = linkSeguro(endereco);
        if (!url) {
            setErroLink("Informe um link HTTP ou HTTPS válido.");
            return;
        }
        if (!editor) return;
        if (editor.state.selection.empty && !editor.isActive("link")) {
            editor.chain().focus().insertContent({ type: "text", text: url, marks: [{ type: "link", attrs: { href: url } }] }).run();
        } else {
            editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
        }
        setLinkAberto(false);
    }

    const indisponivel = disabled || !editor;
    const naTabela = editor?.isActive("table") ?? false;
    return (
        <EditorContainer>
            <BarraFerramentas role="toolbar" aria-label="Formatação dos detalhes">
                <select aria-label="Estilo do parágrafo" disabled={indisponivel}
                    value={editor?.isActive("heading", { level: 1 }) ? "1" : editor?.isActive("heading", { level: 2 }) ? "2" : editor?.isActive("heading", { level: 3 }) ? "3" : "p"}
                    onChange={(event) => {
                        if (!editor) return;
                        if (event.target.value === "1") editor.chain().focus().setHeading({ level: 1 }).run();
                        else if (event.target.value === "2") editor.chain().focus().setHeading({ level: 2 }).run();
                        else if (event.target.value === "3") editor.chain().focus().setHeading({ level: 3 }).run();
                        else editor.chain().focus().setParagraph().run();
                    }}>
                    <option value="p">Parágrafo</option><option value="1">Título 1</option><option value="2">Título 2</option><option value="3">Título 3</option>
                </select>
                <select aria-label="Fonte" disabled={indisponivel} value={editor?.getAttributes("textStyle").fontFamily || ""}
                    onChange={(event) => event.target.value ? editor?.chain().focus().setFontFamily(event.target.value).run() : editor?.chain().focus().unsetFontFamily().run()}>
                    <option value="">Fonte padrão</option>{fontes.map((fonte) => <option key={fonte} value={fonte}>{fonte}</option>)}
                </select>
                <select aria-label="Tamanho da fonte" disabled={indisponivel} value={editor?.getAttributes("textStyle").fontSize || ""}
                    onChange={(event) => {
                        if (!editor) return;
                        if (event.target.value) editor.chain().focus().setMark("textStyle", { fontSize: event.target.value }).run();
                        else editor.chain().focus().setMark("textStyle", { fontSize: null }).removeEmptyTextStyle().run();
                    }}>
                    <option value="">Tamanho padrão</option>{tamanhos.map((tamanho) => <option key={tamanho} value={`${tamanho}px`}>{tamanho}</option>)}
                </select>
                <BotaoFormato nome="Negrito" disabled={indisponivel} ativo={editor?.isActive("bold")} onClick={() => editor?.chain().focus().toggleBold().run()}><strong>N</strong></BotaoFormato>
                <BotaoFormato nome="Itálico" disabled={indisponivel} ativo={editor?.isActive("italic")} onClick={() => editor?.chain().focus().toggleItalic().run()}><em>I</em></BotaoFormato>
                <BotaoFormato nome="Sublinhado" disabled={indisponivel} ativo={editor?.isActive("underline")} onClick={() => editor?.chain().focus().toggleUnderline().run()}><u>S</u></BotaoFormato>
                <BotaoFormato nome="Tachado" disabled={indisponivel} ativo={editor?.isActive("strike")} onClick={() => editor?.chain().focus().toggleStrike().run()}><s>T</s></BotaoFormato>
                <BotaoFormato nome="Lista com tópicos" disabled={indisponivel} ativo={editor?.isActive("bulletList")} onClick={() => editor?.chain().focus().toggleBulletList().run()}>• Lista</BotaoFormato>
                <BotaoFormato nome="Lista numerada" disabled={indisponivel} ativo={editor?.isActive("orderedList")} onClick={() => editor?.chain().focus().toggleOrderedList().run()}>1. Lista</BotaoFormato>
                <BotaoFormato nome="Inserir link" disabled={indisponivel} ativo={editor?.isActive("link")} onClick={() => {
                    setEndereco(editor?.getAttributes("link").href || "");
                    setErroLink("");
                    setLinkAberto(true);
                }}>Link</BotaoFormato>
                <BotaoFormato nome="Inserir emoji" disabled={indisponivel} onClick={() => setEmojiAberto(true)}>😀 Emoji</BotaoFormato>
                <BotaoFormato nome="Desfazer" disabled={indisponivel || !editor?.can().undo()} onClick={() => editor?.chain().focus().undo().run()}>Desfazer</BotaoFormato>
                <BotaoFormato nome="Refazer" disabled={indisponivel || !editor?.can().redo()} onClick={() => editor?.chain().focus().redo().run()}>Refazer</BotaoFormato>
                <details>
                    <summary>Mais formatações</summary>
                    <div>
                        <label>Cor do texto <input type="color" aria-label="Cor do texto" value={cor} disabled={indisponivel} onChange={(event) => setCor(event.target.value)} /></label>
                        <BotaoFormato nome="Aplicar cor" disabled={indisponivel} onClick={() => editor?.chain().focus().setColor(cor).run()}>Aplicar cor</BotaoFormato>
                        <BotaoFormato nome="Remover cor" disabled={indisponivel} onClick={() => editor?.chain().focus().unsetColor().run()}>Remover cor</BotaoFormato>
                        <label>Realce <input type="color" aria-label="Cor do realce" value={realce} disabled={indisponivel} onChange={(event) => setRealce(event.target.value)} /></label>
                        <BotaoFormato nome="Aplicar realce" disabled={indisponivel} onClick={() => editor?.chain().focus().setHighlight({ color: realce }).run()}>Aplicar realce</BotaoFormato>
                        <BotaoFormato nome="Remover realce" disabled={indisponivel} onClick={() => editor?.chain().focus().unsetHighlight().run()}>Remover realce</BotaoFormato>
                        {(["left", "center", "right", "justify"] as const).map((alinhamento, index) => {
                            const nome = ["Alinhar à esquerda", "Centralizar", "Alinhar à direita", "Justificar"][index];
                            return <BotaoFormato key={alinhamento} nome={nome} disabled={indisponivel} ativo={editor?.isActive({ textAlign: alinhamento })}
                                onClick={() => editor?.chain().focus().setTextAlign(alinhamento).run()}>{nome}</BotaoFormato>;
                        })}
                        <BotaoFormato nome="Diminuir recuo" disabled={indisponivel} onClick={() => alterarRecuo(-1)}>Diminuir recuo</BotaoFormato>
                        <BotaoFormato nome="Aumentar recuo" disabled={indisponivel} onClick={() => alterarRecuo(1)}>Aumentar recuo</BotaoFormato>
                        <BotaoFormato nome="Remover link" disabled={indisponivel || !editor?.isActive("link")} onClick={() => editor?.chain().focus().extendMarkRange("link").unsetLink().run()}>Remover link</BotaoFormato>
                        <BotaoFormato nome="Citação" disabled={indisponivel} ativo={editor?.isActive("blockquote")} onClick={() => editor?.chain().focus().toggleBlockquote().run()}>Citação</BotaoFormato>
                        <BotaoFormato nome="Código" disabled={indisponivel} ativo={editor?.isActive("code")} onClick={() => editor?.chain().focus().toggleCode().run()}>Código</BotaoFormato>
                        <BotaoFormato nome="Bloco de código" disabled={indisponivel} ativo={editor?.isActive("codeBlock")} onClick={() => editor?.chain().focus().toggleCodeBlock().run()}>Bloco de código</BotaoFormato>
                        <BotaoFormato nome="Separador" disabled={indisponivel} onClick={() => editor?.chain().focus().setHorizontalRule().run()}>Separador</BotaoFormato>
                    </div>
                </details>
                <details>
                    <summary>Tabela</summary>
                    <div>
                        <BotaoFormato nome="Inserir tabela" disabled={indisponivel || naTabela} onClick={() => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>Inserir tabela</BotaoFormato>
                        <BotaoFormato nome="Adicionar linha" disabled={indisponivel || !naTabela} onClick={() => editor?.chain().focus().addRowAfter().run()}>Adicionar linha</BotaoFormato>
                        <BotaoFormato nome="Remover linha" disabled={indisponivel || !naTabela} onClick={() => editor?.chain().focus().deleteRow().run()}>Remover linha</BotaoFormato>
                        <BotaoFormato nome="Adicionar coluna" disabled={indisponivel || !naTabela} onClick={() => editor?.chain().focus().addColumnAfter().run()}>Adicionar coluna</BotaoFormato>
                        <BotaoFormato nome="Remover coluna" disabled={indisponivel || !naTabela} onClick={() => editor?.chain().focus().deleteColumn().run()}>Remover coluna</BotaoFormato>
                        <BotaoFormato nome="Mesclar células" disabled={indisponivel || !naTabela} onClick={() => editor?.chain().focus().mergeCells().run()}>Mesclar células</BotaoFormato>
                        <BotaoFormato nome="Dividir célula" disabled={indisponivel || !naTabela} onClick={() => editor?.chain().focus().splitCell().run()}>Dividir célula</BotaoFormato>
                        <BotaoFormato nome="Alternar cabeçalho" disabled={indisponivel || !naTabela} onClick={() => editor?.chain().focus().toggleHeaderRow().run()}>Cabeçalho</BotaoFormato>
                        <BotaoFormato nome="Remover tabela" disabled={indisponivel || !naTabela} onClick={() => editor?.chain().focus().deleteTable().run()}>Remover tabela</BotaoFormato>
                    </div>
                </details>
            </BarraFerramentas>
            <EditorContent editor={editor} />
            <Dialog open={linkAberto} onClose={() => setLinkAberto(false)} fullWidth maxWidth="xs">
                <DialogTitle>Inserir link</DialogTitle>
                <DialogContent>
                    <TextField autoFocus fullWidth label="Endereço HTTP ou HTTPS" value={endereco} margin="dense"
                        onChange={(event) => { setEndereco(event.target.value); setErroLink(""); }}
                        error={Boolean(erroLink)} helperText={erroLink} />
                </DialogContent>
                <DialogActions><Button onClick={() => setLinkAberto(false)}>Cancelar</Button><Button onClick={salvarLink}>Aplicar</Button></DialogActions>
            </Dialog>
            <Dialog open={emojiAberto} onClose={() => setEmojiAberto(false)} fullWidth maxWidth="xs">
                <DialogTitle>Inserir emoji</DialogTitle>
                <DialogContent>
                    <ErroSeletorEmoji>
                        <Suspense fallback={<div role="status">Carregando emojis...</div>}>
                            {emojiAberto && <SeletorEmoji onSelect={(emoji) => {
                                editor?.chain().focus().insertContent(emoji).run();
                                setEmojiAberto(false);
                            }} />}
                        </Suspense>
                    </ErroSeletorEmoji>
                </DialogContent>
                <DialogActions><Button onClick={() => setEmojiAberto(false)}>Fechar</Button></DialogActions>
            </Dialog>
        </EditorContainer>
    );
}

export function ExibirDetalhesProduto({ value }: { value: string }) {
    if (!value.startsWith(prefixoFormatado)) {
        return <ConteudoFormatado>{value}</ConteudoFormatado>;
    }
    return <ConteudoFormatado dangerouslySetInnerHTML={{ __html: sanitizar(value.slice(prefixoFormatado.length)) }} />;
}
