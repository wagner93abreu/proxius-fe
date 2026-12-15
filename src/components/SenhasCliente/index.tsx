import React, { useEffect, useId, useMemo, useState } from "react";
import styled from "styled-components";
import {
    Alert,
    Box,
    Button,
    Card,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    Stack,
    TextField,
    Typography,
} from "@mui/material";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import OpenInNewOutlinedIcon from "@mui/icons-material/OpenInNewOutlined";
import { ThemeProvider } from "@mui/material/styles";
import lightTheme from "../../styles/lightTheme";
import http from "../../http";
import { libraryAuthHeaders } from "../../http/bibliotecas";
import { mostrarMensagem } from "../../stores/mensagem.store";

interface ISenhaCliente {
    id: number;
    nomeSite: string;
    linkSite: string | null;
    usuario: string;
    senhaMascara: string;
    atualizadoEm: string | null;
}

interface IAuditoriaSenha {
    id: number;
    usuarioId: number | null;
    usuarioLogin: string | null;
    visualizadoEm: string;
}

interface IRevelacaoSenha {
    id: number;
    senha: string;
}

interface SenhasClienteProps {
    cliforId?: string | number | null;
}

const Container = styled.section`
    width: 100%;
    min-width: 0;
    height: 100%;
    background-color: rgba(255,255,255,0.6);
    border: 1px solid rgba(20, 20, 20, 0.16);
    border-radius: 12px;
    padding: 16px;
    box-sizing: border-box;
`;

const ListaSenhas = styled.div`
    display: flex;
    flex-direction: column;
    gap: 12px;
    max-height: 580px;
    overflow-y: auto;
    padding-right: 4px;
`;

function dataFormatada(value: string | null) {
    if (!value) return "-";
    const data = new Date(value);
    if (Number.isNaN(data.getTime())) return value;
    return data.toLocaleString("pt-BR");
}

export default function SenhasCliente({ cliforId }: SenhasClienteProps) {
    const [modalAberto, setModalAberto] = useState(false);
    const tituloId = useId();
    if (!cliforId) return null;

    return (
        <Container>
            <Typography variant="h6" sx={{ color: "#141414", marginBottom: "10px" }}>Senhas</Typography>
            <Button variant="outlined" aria-haspopup="dialog"
                sx={{ borderColor: "#141414", color: "#141414", fontWeight: 700 }}
                onClick={() => setModalAberto(true)}>
                Gerenciar senhas salvas
            </Button>
            <ThemeProvider theme={lightTheme}>
                <Dialog open={modalAberto} onClose={() => setModalAberto(false)} fullWidth maxWidth="md" aria-labelledby={tituloId}>
                    <DialogTitle id={tituloId}>Senhas do cliente</DialogTitle>
                    <DialogContent>
                        {modalAberto && <ConteudoSenhasCliente key={cliforId} cliforId={cliforId} />}
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={() => setModalAberto(false)}>Fechar</Button>
                    </DialogActions>
                </Dialog>
            </ThemeProvider>
        </Container>
    );
}

function ConteudoSenhasCliente({ cliforId }: SenhasClienteProps) {
    const headers = useMemo(() => libraryAuthHeaders(), []);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [senhas, setSenhas] = useState<ISenhaCliente[]>([]);
    const [aberta, setAberta] = useState(false);
    const [edicao, setEdicao] = useState<ISenhaCliente | null>(null);
    const [nomeSite, setNomeSite] = useState("");
    const [linkSite, setLinkSite] = useState("");
    const [usuarioLogin, setUsuarioLogin] = useState("");
    const [senha, setSenha] = useState("");
    const [auditoriaAberta, setAuditoriaAberta] = useState(false);
    const [auditoria, setAuditoria] = useState<IAuditoriaSenha[]>([]);
    const [auditandoId, setAuditandoId] = useState<number | null>(null);
    const [senhaVisivel, setSenhaVisivel] = useState<Record<number, string>>({});

    useEffect(() => {
        if (!cliforId) {
            setSenhas([]);
            setError("");
            return;
        }
        setLoading(true);
        setError("");
        http.get<ISenhaCliente[]>(`clifor/${cliforId}/senhas`, { headers })
            .then(({ data }) => setSenhas(Array.isArray(data) ? data : []))
            .catch(() => {
                setError("Não foi possível carregar as senhas deste cliente.");
                setSenhas([]);
            })
            .finally(() => setLoading(false));
    }, [cliforId, headers]);

    function abrirCadastro() {
        setEdicao(null);
        setNomeSite("");
        setLinkSite("");
        setUsuarioLogin("");
        setSenha("");
        setAberta(true);
    }

    function abrirEdicao(item: ISenhaCliente) {
        setEdicao(item);
        setNomeSite(item.nomeSite);
        setLinkSite(item.linkSite ?? "");
        setUsuarioLogin(item.usuario);
        setSenha("");
        setAberta(true);
    }

    function salvar() {
        if (!cliforId) return;
        if (!nomeSite.trim() || !usuarioLogin.trim() || (!edicao && !senha.trim())) {
            void mostrarMensagem("Preencha nome do site, usuário e senha.", "warning");
            return;
        }
        setSaving(true);
        const payload = {
            nomeSite: nomeSite.trim(),
            linkSite: linkSite.trim() || null,
            usuario: usuarioLogin.trim(),
            ...(senha.trim() ? { senha: senha.trim() } : {}),
        };
        const request = edicao
            ? http.put<ISenhaCliente>(`clifor/${cliforId}/senhas/${edicao.id}`, payload, { headers })
            : http.post<ISenhaCliente>(`clifor/${cliforId}/senhas`, payload, { headers });
        request.then(() => http.get<ISenhaCliente[]>(`clifor/${cliforId}/senhas`, { headers }))
            .then(({ data }) => {
                setSenhas(Array.isArray(data) ? data : []);
                setAberta(false);
                void mostrarMensagem(edicao ? "Senha atualizada com sucesso." : "Senha cadastrada com sucesso.", "success");
            })
            .catch((erro) => {
                void mostrarMensagem(erro, "error");
            })
            .finally(() => setSaving(false));
    }

    function excluir(item: ISenhaCliente) {
        if (!cliforId) return;
        if (!window.confirm(`Excluir o cadastro de senha para "${item.nomeSite}"?`)) return;
        http.delete(`clifor/${cliforId}/senhas/${item.id}`, { headers })
            .then(() => {
                setSenhas((atual) => atual.filter((senhaItem) => senhaItem.id !== item.id));
                setSenhaVisivel((atual) => {
                    const copia = { ...atual };
                    delete copia[item.id];
                    return copia;
                });
                void mostrarMensagem("Senha excluída com sucesso.", "success");
            })
            .catch((erro) => void mostrarMensagem(erro, "error"));
    }

    function alternarVisualizacao(item: ISenhaCliente) {
        if (!cliforId) return;
        if (senhaVisivel[item.id]) {
            setSenhaVisivel((atual) => {
                const copia = { ...atual };
                delete copia[item.id];
                return copia;
            });
            return;
        }
        http.get<IRevelacaoSenha>(`clifor/${cliforId}/senhas/${item.id}/revelar`, { headers })
            .then(({ data }) => setSenhaVisivel((atual) => ({ ...atual, [item.id]: data.senha })))
            .catch((erro) => void mostrarMensagem(erro, "error"));
    }

    function abrirAuditoria(item: ISenhaCliente) {
        if (!cliforId) return;
        setAuditandoId(item.id);
        setAuditoria([]);
        setAuditoriaAberta(true);
        http.get<IAuditoriaSenha[]>(`clifor/${cliforId}/senhas/${item.id}/auditoria`, { headers })
            .then(({ data }) => setAuditoria(Array.isArray(data) ? data : []))
            .catch((erro) => void mostrarMensagem(erro, "error"));
    }

    if (!cliforId) return null;

    return (
        <>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ marginBottom: 1 }}>
                <Typography variant="h6" sx={{ color: "#141414" }}>Senhas</Typography>
                <Button
                    variant="outlined"
                    startIcon={<AddOutlinedIcon />}
                    sx={{ borderColor: "#141414", color: "#141414", fontWeight: 700 }}
                    onClick={abrirCadastro}
                >
                    Cadastrar
                </Button>
            </Stack>
            {loading && <Typography sx={{ color: "#4a4a4a" }}>Carregando senhas...</Typography>}
            {!loading && error && <Alert severity="warning">{error}</Alert>}
            {!loading && !error && senhas.length === 0 && (
                <Typography sx={{ color: "#4a4a4a" }}>Nenhuma senha cadastrada para este cliente.</Typography>
            )}
            <ListaSenhas>
                {senhas.map((item) => {
                    const senhaAtual = senhaVisivel[item.id] ?? item.senhaMascara;
                    const isVisivel = Boolean(senhaVisivel[item.id]);
                    return (
                        <Card key={item.id} sx={{ border: "1px solid rgba(20,20,20,0.12)", boxShadow: "none", backgroundColor: "#fff" }}>
                            <Box sx={{ padding: 1.5 }}>
                                <Typography sx={{ fontWeight: 700, color: "#141414" }}>{item.nomeSite}</Typography>
                                {item.linkSite && (
                                    <Stack direction="row" alignItems="center" spacing={1} sx={{ marginTop: 0.5 }}>
                                        <a href={item.linkSite} target="_blank" rel="noopener noreferrer" style={{ color: "#1d4ed8", minWidth: 0, overflowWrap: "anywhere" }}>
                                            {item.linkSite}
                                        </a>
                                        <Button
                                            href={item.linkSite}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            size="small"
                                            variant="outlined"
                                            endIcon={<OpenInNewOutlinedIcon />}
                                            sx={{ flexShrink: 0, borderColor: "#141414", color: "#141414" }}
                                        >
                                            Abrir site
                                        </Button>
                                    </Stack>
                                )}
                                <Typography sx={{ color: "#242424", marginTop: 0.5 }}><strong>Usuário:</strong> {item.usuario}</Typography>
                                <Stack direction="row" alignItems="center" spacing={1} sx={{ marginTop: 0.5 }}>
                                    <Typography sx={{ color: "#242424" }}><strong>Senha:</strong> {senhaAtual}</Typography>
                                    <IconButton
                                        aria-label={isVisivel ? "Ocultar senha" : "Visualizar senha"}
                                        onClick={() => alternarVisualizacao(item)}
                                        sx={{ color: "#141414" }}
                                    >
                                        {isVisivel ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
                                    </IconButton>
                                </Stack>
                                <Typography sx={{ color: "#5f5f5f", fontSize: 12, marginTop: 0.5 }}>
                                    Atualizado em: {dataFormatada(item.atualizadoEm)}
                                </Typography>
                                <Stack direction="row" useFlexGap flexWrap="wrap" spacing={1} sx={{ marginTop: 1 }}>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        startIcon={<EditOutlinedIcon />}
                                        onClick={() => abrirEdicao(item)}
                                        sx={{ borderColor: "#141414", color: "#141414" }}
                                    >
                                        Editar
                                    </Button>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        startIcon={<DeleteOutlineOutlinedIcon />}
                                        onClick={() => excluir(item)}
                                        sx={{ borderColor: "#8b0000", color: "#8b0000" }}
                                    >
                                        Excluir
                                    </Button>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        startIcon={<HistoryOutlinedIcon />}
                                        onClick={() => abrirAuditoria(item)}
                                        sx={{ borderColor: "#141414", color: "#141414" }}
                                    >
                                        Auditoria
                                    </Button>
                                </Stack>
                            </Box>
                        </Card>
                    );
                })}
            </ListaSenhas>

            <Dialog open={aberta} onClose={() => !saving && setAberta(false)} fullWidth maxWidth="sm">
                <DialogTitle>{edicao ? "Editar senha" : "Cadastrar senha"}</DialogTitle>
                <DialogContent>
                    <Stack spacing={2} sx={{ marginTop: 1 }}>
                        <TextField label="Nome do site" value={nomeSite} onChange={(e) => setNomeSite(e.target.value)} />
                        <TextField label="Link do site" value={linkSite} onChange={(e) => setLinkSite(e.target.value)} />
                        <TextField label="Usuário" value={usuarioLogin} onChange={(e) => setUsuarioLogin(e.target.value)} />
                        <TextField
                            label={edicao ? "Nova senha (opcional)" : "Senha"}
                            type="password"
                            value={senha}
                            onChange={(e) => setSenha(e.target.value)}
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setAberta(false)} disabled={saving}>Cancelar</Button>
                    <Button onClick={salvar} disabled={saving} variant="contained">
                        {saving ? "Salvando..." : "Salvar"}
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog open={auditoriaAberta} onClose={() => setAuditoriaAberta(false)} fullWidth maxWidth="sm">
                <DialogTitle>Auditoria de visualização</DialogTitle>
                <DialogContent>
                    {auditandoId == null ? null : auditoria.length === 0 ? (
                        <Typography>Nenhum acesso registrado para esta senha.</Typography>
                    ) : (
                        <Stack spacing={1}>
                            {auditoria.map((evento) => (
                                <Card key={evento.id} sx={{ padding: 1, boxShadow: "none", border: "1px solid rgba(20,20,20,0.12)" }}>
                                    <Typography sx={{ fontSize: 14 }}>
                                        <strong>Usuário:</strong> {evento.usuarioLogin || `ID ${evento.usuarioId ?? "-"}`}
                                    </Typography>
                                    <Typography sx={{ fontSize: 13, color: "#4a4a4a" }}>
                                        <strong>Data:</strong> {dataFormatada(evento.visualizadoEm)}
                                    </Typography>
                                </Card>
                            ))}
                        </Stack>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setAuditoriaAberta(false)}>Fechar</Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
