import React from "react";
import EmojiPicker, { EmojiStyle } from "emoji-picker-react";
import emojisPt from "emoji-picker-react/dist/data/emojis-pt";

export default function SeletorEmoji({ onSelect }: { onSelect: (emoji: string) => void }) {
    return <EmojiPicker
        emojiData={emojisPt}
        emojiStyle={EmojiStyle.NATIVE}
        width="100%"
        height={380}
        labels={{
            searchPlaceholder: "Buscar emoji",
            searchLabel: "Buscar emoji",
            searchClear: "Limpar busca",
            searchResultsNone: "Nenhum emoji encontrado",
            searchResultsOne: "Um emoji encontrado",
            searchResultsMany: "%n emojis encontrados",
            categoryNavigation: "Categorias de emojis",
            reactions: "Reações",
            expandReactions: "Mostrar mais reações",
            loading: "Carregando emojis",
            loadingError: "Não foi possível carregar os emojis",
            retryLoading: "Tentar novamente",
            skinToneNeutral: "Tom de pele neutro",
            skinToneLight: "Tom de pele claro",
            skinToneMediumLight: "Tom de pele médio claro",
            skinToneMedium: "Tom de pele médio",
            skinToneMediumDark: "Tom de pele médio escuro",
            skinToneDark: "Tom de pele escuro",
        }}
        onEmojiClick={(emoji) => onSelect(emoji.emoji)}
    />;
}
