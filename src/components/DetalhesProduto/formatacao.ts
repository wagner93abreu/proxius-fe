import DOMPurify from "dompurify";

export const prefixoFormatado = "<!--proxius-detalhes-formatados:v1-->";
export const fontes = ["Arial", "Georgia", "Tahoma", "Times New Roman", "Verdana", "Courier New"];
export const tamanhos = [12, 14, 16, 18, 24, 32, 48];

export function linkSeguro(valor: string): string | null {
    try {
        const url = new URL(valor.trim());
        return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password
            ? url.href : null;
    } catch {
        return null;
    }
}

function corSegura(valor: string): boolean {
    return /^#[\da-f]{6}$/i.test(valor) || /^rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)$/i.test(valor);
}

export function sanitizar(html: string): string {
    const fragmento = DOMPurify.sanitize(html, {
        ALLOWED_TAGS: ["p", "br", "strong", "em", "u", "s", "span", "mark", "ul", "ol", "li",
            "h1", "h2", "h3", "blockquote", "pre", "code", "hr", "a", "table", "tbody", "thead", "tr", "th", "td"],
        ALLOWED_ATTR: ["style", "href", "colspan", "rowspan", "start", "data-color"],
        ALLOW_DATA_ATTR: false,
        RETURN_DOM_FRAGMENT: true,
    });
    if (!fragmento) throw new Error("Não foi possível sanitizar os detalhes do produto.");

    fragmento.querySelectorAll("*").forEach((no) => {
        if (!(no instanceof HTMLElement)) return;
        const { color, backgroundColor, fontFamily, fontSize, textAlign, marginLeft } = no.style;
        const href = no.tagName === "A" ? linkSeguro(no.getAttribute("href") || "") : null;
        const dataColor = no.tagName === "MARK" ? no.getAttribute("data-color") : null;
        const colspan = no.tagName === "TD" || no.tagName === "TH" ? no.getAttribute("colspan") : null;
        const rowspan = no.tagName === "TD" || no.tagName === "TH" ? no.getAttribute("rowspan") : null;
        const inicio = no.tagName === "OL" ? no.getAttribute("start") : null;
        Array.from(no.attributes).forEach(({ name }) => no.removeAttribute(name));

        if (corSegura(color)) no.style.color = color;
        if (corSegura(backgroundColor)) no.style.backgroundColor = backgroundColor;
        const fonte = fontes.find((item) => item.toLowerCase() === fontFamily.replace(/^["']|["']$/g, "").toLowerCase());
        if (fonte) no.style.fontFamily = fonte;
        if (tamanhos.some((item) => fontSize === `${item}px`)) no.style.fontSize = fontSize;
        if (/^(P|H1|H2|H3)$/.test(no.tagName) && ["left", "center", "right", "justify"].includes(textAlign)) {
            no.style.textAlign = textAlign;
        }
        if (/^(P|H1|H2|H3)$/.test(no.tagName) && ["24px", "48px", "72px", "96px"].includes(marginLeft)) {
            no.style.marginLeft = marginLeft;
        }
        if (href) {
            no.setAttribute("href", href);
            no.setAttribute("target", "_blank");
            no.setAttribute("rel", "noopener noreferrer");
        }
        if (dataColor && corSegura(dataColor)) no.setAttribute("data-color", dataColor);
        if (colspan && /^(?:[1-9]\d{0,2}|1000)$/.test(colspan)) no.setAttribute("colspan", colspan);
        if (rowspan && /^(?:[1-9]\d{0,2}|1000)$/.test(rowspan)) no.setAttribute("rowspan", rowspan);
        if (inicio && /^[1-9]\d{0,5}$/.test(inicio)) no.setAttribute("start", inicio);
    });

    const container = document.createElement("div");
    container.appendChild(fragmento);
    return container.innerHTML;
}

export function htmlParaEditor(valor: string): string {
    if (valor.startsWith(prefixoFormatado)) {
        return sanitizar(valor.slice(prefixoFormatado.length));
    }
    const texto = valor.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return `<p>${texto.replace(/\r\n?|\n/g, "<br>")}</p>`;
}
