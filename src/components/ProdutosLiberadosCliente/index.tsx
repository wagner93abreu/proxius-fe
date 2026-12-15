import React, { useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import { Alert, Box, Button, Card, CardActionArea, Dialog, DialogContent, DialogTitle, Typography } from "@mui/material";
import http from "../../http";
import { formatDuracaoAcesso, UnidadeDuracaoAcesso } from "../../types/IProduto";
import { libraryAuthHeaders } from "../../http/bibliotecas";
import { ExibirDetalhesProduto } from "../DetalhesProduto";

interface IProdutoLiberado {
    produtoId: number;
    nome: string;
    descricao: string;
    regras: string | null;
    videoUrl: string | null;
    linkprodutoexterno: string | null;
    detalhes: string | null;
    duracaoAcessoQuantidade: number | null;
    duracaoAcessoUnidade: UnidadeDuracaoAcesso | null;
    status: string;
    fotoDisponivel: boolean;
}

interface ProdutosLiberadosClienteProps {
    cliforId?: string | number | null;
}

const Container = styled.section`
    width: 100%;
    background-color: rgba(255,255,255,0.6);
    border: 1px solid rgba(20, 20, 20, 0.16);
    border-radius: 12px;
    padding: 16px;
    box-sizing: border-box;
`;

const ListaProdutos = styled.div`
    display: flex;
    flex-direction: column;
    gap: 12px;
    max-height: 324px;
    overflow-y: auto;
    padding-right: 4px;
`;

const CardPreview = styled.div`
    display: flex;
    width: 100%;
    height: 100%;
`;

const FotoPreview = styled.div`
    width: 21%;
    max-width: 132px;
    height: 100%;
    min-width: 0;
    flex-shrink: 0;
    background: #e9e9e9;
    border-right: 1px solid rgba(20, 20, 20, 0.12);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;

    img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }
`;

function linkExternoValido(valor?: string | null): string | null {
    if (!valor) return null;
    const url = valor.trim();
    if (!url) return null;
    try {
        const parsed = new URL(url);
        if ((parsed.protocol === "https:" || parsed.protocol === "http:") && !parsed.username && !parsed.password) {
            return parsed.toString();
        }
    } catch {
        return null;
    }
    return null;
}

export default function ProdutosLiberadosCliente({ cliforId }: ProdutosLiberadosClienteProps) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [produtos, setProdutos] = useState<IProdutoLiberado[]>([]);
    const [produtoSelecionado, setProdutoSelecionado] = useState<IProdutoLiberado | null>(null);
    const [fotos, setFotos] = useState<Record<number, string>>({});

    const headers = useMemo(() => libraryAuthHeaders(), []);

    useEffect(() => {
        setFotos({});
    }, [cliforId]);

    useEffect(() => {
        if (!cliforId) {
            setProdutos([]);
            setError("");
            return;
        }
        let active = true;
        setLoading(true);
        setError("");
        http.get<IProdutoLiberado[]>(`venda/clientes/${cliforId}/produtos-liberados`, { headers })
            .then(({ data }) => {
                if (!active) return;
                setProdutos(Array.isArray(data) ? data : []);
            })
            .catch(() => {
                if (!active) return;
                setError("Não foi possível carregar os produtos liberados.");
                setProdutos([]);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, [cliforId, headers]);

    useEffect(() => {
        if (produtos.length === 0) return;
        const controllers: AbortController[] = [];
        const objectUrls: string[] = [];
        produtos.forEach((produto) => {
            if (!produto.fotoDisponivel) return;
            const controller = new AbortController();
            controllers.push(controller);
            http.get<Blob>(`produtos/${produto.produtoId}/foto`, {
                headers,
                responseType: "blob",
                signal: controller.signal,
            }).then(({ data }) => {
                const url = URL.createObjectURL(data);
                objectUrls.push(url);
                setFotos((atual) => ({ ...atual, [produto.produtoId]: url }));
            }).catch(() => undefined);
        });
        return () => {
            controllers.forEach((controller) => controller.abort());
            objectUrls.forEach((url) => URL.revokeObjectURL(url));
        };
    }, [produtos, headers]);

    if (!cliforId) return null;

    return (
        <Container>
            <Typography variant="h6" sx={{ color: "#141414", marginBottom: 1 }}>Produtos liberados</Typography>
            {loading && <Typography sx={{ color: "#4a4a4a" }}>Carregando produtos...</Typography>}
            {!loading && error && <Alert severity="warning">{error}</Alert>}
            {!loading && !error && produtos.length === 0 && (
                <Typography sx={{ color: "#4a4a4a" }}>Nenhum produto liberado para este cliente.</Typography>
            )}
            <ListaProdutos>
                {produtos.map((produto) => {
                    const linkExterno = linkExternoValido(produto.linkprodutoexterno);
                    return (
                        <Card key={produto.produtoId} sx={{ flex: "0 0 120px", boxSizing: "border-box", border: "1px solid rgba(20,20,20,0.12)", boxShadow: "none", backgroundColor: "#fff" }}>
                            <CardActionArea sx={{ height: "100%" }} onClick={() => setProdutoSelecionado(produto)}>
                                <CardPreview>
                                    <FotoPreview>
                                        {fotos[produto.produtoId]
                                            ? <img src={fotos[produto.produtoId]} alt={`Imagem do produto ${produto.nome}`} />
                                            : <Typography sx={{ color: "#5f5f5f", fontSize: 13 }}>Sem imagem</Typography>}
                                    </FotoPreview>
                                    <Box sx={{ padding: "8px 12px", flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "flex-start", overflow: "hidden", overflowWrap: "anywhere" }}>
                                        <Typography sx={{ minHeight: 0, marginBottom: "2px", fontSize: 14, lineHeight: 1.2, fontWeight: 700, color: "#141414", display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2, overflow: "hidden" }}>{produto.nome}</Typography>
                                        <Typography sx={{ minHeight: 0, color: "#4a4a4a", fontSize: 12, lineHeight: 1.2, display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 1, overflow: "hidden" }}>
                                            {produto.descricao || "Sem descrição"}
                                        </Typography>
                                        <Typography sx={{ maxWidth: "100%", flexShrink: 0, color: "#4a4a4a", fontSize: 11, lineHeight: 1.2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                            {formatDuracaoAcesso(produto.duracaoAcessoQuantidade, produto.duracaoAcessoUnidade)}
                                        </Typography>
                                        {linkExterno && (
                                            <Button
                                                variant="outlined"
                                                sx={{ marginTop: 0.5, padding: "2px 8px", maxWidth: "100%", flexShrink: 0, borderColor: "#141414", color: "#141414", fontSize: 11, lineHeight: 1.4, fontWeight: 700, whiteSpace: "nowrap" }}
                                                onClick={(event) => {
                                                    event.stopPropagation();
                                                    window.open(linkExterno, "_blank", "noopener,noreferrer");
                                                }}
                                            >
                                                Ir para Lovable
                                            </Button>
                                        )}
                                    </Box>
                                </CardPreview>
                            </CardActionArea>
                        </Card>
                    );
                })}
            </ListaProdutos>
            <Dialog open={Boolean(produtoSelecionado)} onClose={() => setProdutoSelecionado(null)} fullWidth maxWidth="md">
                <DialogTitle>Detalhes do produto</DialogTitle>
                <DialogContent>
                    {produtoSelecionado && (
                        <Box>
                            <Typography sx={{ fontSize: 22, fontWeight: 700, color: "#141414", marginBottom: 1 }}>
                                {produtoSelecionado.nome}
                            </Typography>
                            {fotos[produtoSelecionado.produtoId] && (
                                <Box sx={{ marginBottom: 2 }}>
                                    <img
                                        src={fotos[produtoSelecionado.produtoId]}
                                        alt={`Imagem do produto ${produtoSelecionado.nome}`}
                                        style={{ width: "100%", maxHeight: 280, objectFit: "cover", borderRadius: 8 }}
                                    />
                                </Box>
                            )}
                            <Typography sx={{ color: "#242424", marginBottom: 1 }}>
                                <strong>Descrição:</strong> {produtoSelecionado.descricao || "Sem descrição"}
                            </Typography>
                            <Typography sx={{ color: "#242424", marginBottom: 1 }}>
                                <strong>Duração do acesso:</strong> {formatDuracaoAcesso(produtoSelecionado.duracaoAcessoQuantidade, produtoSelecionado.duracaoAcessoUnidade)}
                            </Typography>
                            {produtoSelecionado.regras && (
                                <Typography sx={{ color: "#242424", marginBottom: 1 }}>
                                    <strong>Regras:</strong> {produtoSelecionado.regras}
                                </Typography>
                            )}
                            {produtoSelecionado.detalhes && (
                                <Box sx={{ color: "#242424" }}>
                                    <strong>Detalhes:</strong>
                                    <ExibirDetalhesProduto value={produtoSelecionado.detalhes} />
                                </Box>
                            )}
                        </Box>
                    )}
                </DialogContent>
            </Dialog>
        </Container>
    );
}
